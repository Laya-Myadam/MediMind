import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()
_client = None


def get_client() -> Groq:
    global _client
    if _client is None:
        key = os.getenv("GROQ_API_KEY", "")
        _client = Groq(api_key=key)
    return _client


def chat(system_prompt: str, user_prompt: str, model: str = "llama-3.3-70b-versatile", max_tokens: int = 1024) -> str:
    try:
        client = get_client()
        resp = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=max_tokens,
            temperature=0.3,
        )
        return resp.choices[0].message.content
    except Exception as e:
        return f"[Groq API Error: {str(e)}]"
