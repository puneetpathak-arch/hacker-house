import time
import logging
from typing import Optional

from backend.app.schemas import QueryResponse, PipelineTiming
from backend.app.languages import get_denial_message, normalize_lang_code
from backend.app.stt.sarvam_provider import SarvamSTTProvider
from backend.app.retrieval.retriever import Retriever
from backend.app.generation.answer_generator import AnswerGenerator
from backend.app.guardrails.topic_filter import is_on_topic
from backend.app.guardrails.safety_filter import is_safe_query
from backend.app.guardrails.groundedness_check import check_groundedness
from backend.app.guardrails.unsupported_language import check_language_supported

logger = logging.getLogger(__name__)


class Orchestrator:
    def __init__(self):
        self.stt_provider = SarvamSTTProvider()
        self.retriever = Retriever()
        self.generator = AnswerGenerator()

    def run_query_pipeline(
        self,
        audio_content: bytes,
        filename: str = "audio.wav",
        generation_backend: Optional[str] = None
    ) -> QueryResponse:
        """
        Runs the full Voice-Enabled RAG pipeline end to end (server-side Sarvam STT).
        """
        timing = PipelineTiming()
        start_pipeline = time.perf_counter()

        # --- STT Stage ---
        start_stt = time.perf_counter()
        lang_code = "hi"
        try:
            query_text, lang_code = self.stt_provider.transcribe(audio_content, filename)
            timing.stt_ms = (time.perf_counter() - start_stt) * 1000.0
        except Exception as e:
            logger.error(f"STT stage failed: {e}")
            timing.stt_ms = (time.perf_counter() - start_stt) * 1000.0
            return QueryResponse(
                query="",
                answer="ऑडियो ट्रांसक्रिप्शन विफल रहा (Speech transcription failed).",
                is_blocked=True,
                block_reason="stt_failed",
                language=lang_code,
                timing=timing
            )

        return self._run_rag_stages(
            query_text=query_text,
            lang_code=lang_code,
            timing=timing,
            start_pipeline=start_pipeline,
            generation_backend=generation_backend,
        )

    def run_text_pipeline(
        self,
        query_text: str,
        language: Optional[str] = "hi",
        generation_backend: Optional[str] = None,
        stt_ms: float = 0.0,
    ) -> QueryResponse:
        """
        Runs guardrails, retrieval, generation, and groundedness for client-transcribed text (e.g. Browser WASM).
        """
        timing = PipelineTiming(stt_ms=max(0.0, float(stt_ms or 0.0)))
        start_pipeline = time.perf_counter()
        lang_code = normalize_lang_code(language)

        return self._run_rag_stages(
            query_text=query_text,
            lang_code=lang_code,
            timing=timing,
            start_pipeline=start_pipeline,
            generation_backend=generation_backend,
        )

    def _run_rag_stages(
        self,
        query_text: str,
        lang_code: str,
        timing: PipelineTiming,
        start_pipeline: float,
        generation_backend: Optional[str] = None,
    ) -> QueryResponse:
        lang_code = normalize_lang_code(lang_code)

        if not query_text or not query_text.strip():
            timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0 + timing.stt_ms
            return QueryResponse(
                query="",
                answer="कोई आवाज नहीं सुनाई दी (No speech detected).",
                is_blocked=True,
                block_reason="empty_query",
                language=lang_code,
                timing=timing
            )

        # --- Unsupported Language Guardrail Stage ---
        is_lang_supported, lang_reason = check_language_supported(lang_code)
        if not is_lang_supported:
            logger.warning(f"Query blocked by Language Guardrail: {lang_reason}")
            timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0
            return QueryResponse(
                query=query_text,
                answer=lang_reason,
                is_blocked=True,
                block_reason="unsupported_language",
                language=lang_code,
                timing=timing
            )

        # --- Topic Guardrail Stage ---
        start_topic = time.perf_counter()
        is_topic_ok, topic_reason = is_on_topic(query_text)
        timing.topic_filter_ms = (time.perf_counter() - start_topic) * 1000.0

        if not is_topic_ok:
            logger.warning(f"Query blocked by Topic Guardrail: {topic_reason}")
            timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0
            return QueryResponse(
                query=query_text,
                answer=f"यह विषय से बाहर है। {topic_reason}",
                is_blocked=True,
                block_reason="off_topic",
                language=lang_code,
                timing=timing
            )

        # --- Safety Guardrail Stage ---
        start_safety = time.perf_counter()
        is_safety_ok, safety_reason = is_safe_query(query_text)
        timing.safety_filter_ms = (time.perf_counter() - start_safety) * 1000.0

        if not is_safety_ok:
            logger.warning(f"Query blocked by Safety Guardrail: {safety_reason}")
            timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0
            return QueryResponse(
                query=query_text,
                answer=safety_reason,
                is_blocked=True,
                block_reason="safety_violation",
                language=lang_code,
                timing=timing
            )

        # --- Retrieval Stage ---
        start_retrieval = time.perf_counter()
        citations = []
        try:
            citations = self.retriever.retrieve_context(query_text, language=lang_code, limit=3)
            timing.retrieval_ms = (time.perf_counter() - start_retrieval) * 1000.0
        except Exception as e:
            logger.error(f"Retrieval stage failed: {e}")
            timing.retrieval_ms = (time.perf_counter() - start_retrieval) * 1000.0

        context_texts = [c.text for c in citations]

        # --- Generation Stage ---
        start_gen = time.perf_counter()
        try:
            answer = self.generator.generate(
                query=query_text,
                context_chunks=context_texts,
                backend_override=generation_backend,
                language=lang_code
            )
            timing.generation_ms = (time.perf_counter() - start_gen) * 1000.0
        except Exception as e:
            logger.error(f"Generation stage failed: {e}")
            timing.generation_ms = (time.perf_counter() - start_gen) * 1000.0
            timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0
            return QueryResponse(
                query=query_text,
                answer="उत्तर तैयार करने में त्रुटि हुई (Error generating answer).",
                is_blocked=True,
                block_reason="generation_failed",
                language=lang_code,
                citations=citations,
                timing=timing
            )

        # --- Groundedness Guardrail Stage ---
        start_groundedness = time.perf_counter()
        is_grounded, groundedness_reason = check_groundedness(query_text, answer, context_texts)
        timing.groundedness_check_ms = (time.perf_counter() - start_groundedness) * 1000.0

        timing.total_ms = (time.perf_counter() - start_pipeline) * 1000.0

        if not is_grounded:
            logger.warning(f"Response blocked by Groundedness Guardrail: {groundedness_reason}")
            return QueryResponse(
                query=query_text,
                answer=get_denial_message(lang_code),
                is_blocked=True,
                block_reason="ungrounded",
                language=lang_code,
                citations=citations,
                timing=timing
            )

        # --- Return Successful Pipeline Response ---
        return QueryResponse(
            query=query_text,
            answer=answer,
            is_blocked=False,
            language=lang_code,
            citations=citations,
            timing=timing
        )
