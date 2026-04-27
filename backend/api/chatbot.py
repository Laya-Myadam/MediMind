from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from utils.groq_client import get_client

router = APIRouter()

SYSTEM_PROMPT = """You are MediMind AI, an expert medical assistant embedded in a hospital dashboard.
You help clinicians with:
- Clinical questions about diagnoses, treatments, medications, and procedures
- Interpreting lab results, vitals, and imaging findings
- Drug dosing, interactions, and contraindications
- ICD-10 coding and medical billing questions
- Hospital operations and patient management questions
- Evidence-based medicine and clinical guidelines

Always be concise, accurate, and clinically relevant. When discussing treatments or medications,
remind the user that final decisions rest with the treating physician. Format responses clearly
with bullet points or numbered lists where appropriate. Never fabricate clinical data."""


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[Message]


@router.post("/chat")
def chat(req: ChatRequest):
    try:
        client = get_client()
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        for m in req.messages:
            messages.append({"role": m.role, "content": m.content})

        resp = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=1024,
            temperature=0.3,
        )
        return {"reply": resp.choices[0].message.content}
    except Exception as e:
        return {"reply": f"[Error: {str(e)}]"}
