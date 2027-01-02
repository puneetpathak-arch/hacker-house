from pydantic import BaseModel, Field
from typing import List, Optional


class Citation(BaseModel):
    text: str = Field(..., description="The matching chunk of text.")
    passage_idx: Optional[int] = Field(None, description="Index of the passage in the original document.")
    query_id: Optional[str] = Field(None, description="The original dataset query ID it relates to.")
    score: float = Field(..., description="Similarity score of the match.")
    source: Optional[str] = Field(None, description="Origin document metadata.")
    is_selected: Optional[bool] = Field(None, description="Whether this passage was marked as selected in the original dataset.")


class PipelineTiming(BaseModel):
    stt_ms: float = Field(0.0, description="Speech-to-text stage duration in milliseconds.")
    topic_filter_ms: float = Field(0.0, description="Topic verification stage duration in milliseconds.")
    safety_filter_ms: float = Field(0.0, description="Safety check stage duration in milliseconds.")
    retrieval_ms: float = Field(0.0, description="Embedding + Vector DB retrieval duration in milliseconds.")
    generation_ms: float = Field(0.0, description="Answer generation stage duration in milliseconds.")
    groundedness_check_ms: float = Field(0.0, description="Groundedness and hallucination check duration in milliseconds.")
    total_ms: float = Field(0.0, description="Total pipeline execution duration in milliseconds.")


class TextQueryRequest(BaseModel):
    query: str = Field(..., description="Transcribed query text from client-side STT (e.g. Browser WASM).")
    language: Optional[str] = Field("hi", description="TinyASR or BCP-47 language code (e.g. 'hi', 'hi-Deva', 'en-US').")
    backend: Optional[str] = Field(None, description="Generation backend override ('sarvam' or 'groq').")
    stt_ms: Optional[float] = Field(0.0, description="Client-side STT latency in milliseconds.")


class QueryResponse(BaseModel):
    query: str = Field(..., description="The transcribed query from the audio file or client STT.")
    answer: str = Field(..., description="The generated response or denial statement.")
    is_blocked: bool = Field(False, description="True if any guardrail blocked the query or output.")
    block_reason: Optional[str] = Field(None, description="The reason for block (e.g. off_topic, safety, ungrounded, unsupported_language).")
    language: Optional[str] = Field("hi", description="Detected or selected language code.")
    citations: List[Citation] = Field(default_factory=list, description="A list of retrieved source text citations.")
    timing: PipelineTiming = Field(default_factory=PipelineTiming, description="Stage-by-stage timing instrumentation.")
