from fastapi import APIRouter
from utils.groq_client import chat

router = APIRouter()


@router.post("/journal-analyze")
def journal_analyze(payload: dict):
    entry = payload.get("entry", "")
    history = payload.get("history_summary", "")
    system = (
        "You are a compassionate mental health AI. Analyze journal entries for emotional tone, "
        "themes, and wellbeing patterns. Be empathetic, non-judgmental, and supportive. "
        "Never be alarming unless there is genuine crisis language."
    )
    user = (
        f"Journal Entry:\n{entry}\n\n"
        f"Previous entries summary: {history or 'None'}\n\n"
        f"Return JSON:\n"
        f"{{\"sentiment\": \"<Positive|Neutral|Negative|Mixed>\", "
        f"\"sentiment_score\": <-1.0 to 1.0>, "
        f"\"emotions\": [\"<emotion>\"], "
        f"\"themes\": [\"<theme>\"], "
        f"\"concerns\": [\"<concern if any>\"], "
        f"\"strengths\": [\"<positive element>\"], "
        f"\"reflection\": \"<1-2 warm encouraging sentences>\", "
        f"\"crisis_flag\": false}}"
    )
    result = chat(system, user, max_tokens=400)
    try:
        import json, re
        match = re.search(r'\{[\s\S]+\}', result)
        return {"analysis": json.loads(match.group(0)) if match else {"sentiment": "Neutral", "reflection": result, "crisis_flag": False}}
    except Exception:
        return {"analysis": {"sentiment": "Neutral", "reflection": result, "crisis_flag": False}}


@router.post("/mindfulness-plan")
def mindfulness_plan(payload: dict):
    mood_avg = payload.get("mood_avg", 5)
    anxiety_avg = payload.get("anxiety_avg", 5)
    sleep_avg = payload.get("sleep_avg", 7)
    goals = payload.get("goals", [])
    conditions = payload.get("conditions", [])
    system = "You are a certified mindfulness coach and wellness expert specializing in mental health."
    user = (
        f"Create a personalized 7-day mindfulness and wellness program for a person with:\n"
        f"- Average mood: {mood_avg}/10\n"
        f"- Average anxiety: {anxiety_avg}/10\n"
        f"- Average sleep: {sleep_avg} hours\n"
        f"- Wellness goals: {', '.join(goals) or 'General wellbeing'}\n"
        f"- Health considerations: {', '.join(conditions) or 'None specified'}\n\n"
        f"Include: 1) Daily morning routine (5 min), 2) Breathing exercises, "
        f"3) Mindfulness practices, 4) Evening wind-down ritual, "
        f"5) Weekly focus theme, 6) Progress check-in prompts. "
        f"Be practical, warm, and realistic for a busy person."
    )
    return {"plan": chat(system, user, max_tokens=700)}


@router.post("/caregiver-assess")
def caregiver_assess(payload: dict):
    responses = payload.get("responses", {})
    role = payload.get("role", "caregiver")
    care_recipient = payload.get("care_recipient", "family member")
    system = "You are a caregiver support specialist and mental health counselor."
    user = (
        f"Caregiver Role: {role}, caring for: {care_recipient}\n"
        f"Burnout assessment responses: {responses}\n\n"
        f"Return JSON:\n"
        f"{{\"burnout_level\": \"<Low|Moderate|High|Severe>\", "
        f"\"burnout_score\": <0-100>, "
        f"\"key_stressors\": [\"<stressor>\"], "
        f"\"strengths\": [\"<strength>\"], "
        f"\"immediate_recommendations\": [\"<action>\"], "
        f"\"resources\": [{{\"name\": \"<resource>\", \"description\": \"<brief>\"}}], "
        f"\"message\": \"<warm supportive message 2-3 sentences>\"}}"
    )
    result = chat(system, user, max_tokens=500)
    try:
        import json, re
        match = re.search(r'\{[\s\S]+\}', result)
        return {"assessment": json.loads(match.group(0)) if match else {"burnout_level": "Unknown", "message": result}}
    except Exception:
        return {"assessment": {"burnout_level": "Unknown", "message": result}}


@router.post("/caregiver-resources")
def caregiver_resources(payload: dict):
    situation = payload.get("situation", "")
    system = "You are a social worker and caregiver support specialist."
    user = (
        f"Caregiver situation: {situation}\n\n"
        f"Provide personalized support resources and practical tips covering: "
        f"1) Immediate self-care strategies, 2) Community support options, "
        f"3) Respite care options, 4) Financial assistance programs, "
        f"5) Online support communities, 6) Coping techniques. "
        f"Be practical, compassionate, and specific."
    )
    return {"resources": chat(system, user, max_tokens=500)}
