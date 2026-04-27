from fastapi import APIRouter
from utils.groq_client import chat

router = APIRouter()

PHQ9_QUESTIONS = [
    "Little interest or pleasure in doing things",
    "Feeling down, depressed, or hopeless",
    "Trouble falling or staying asleep, or sleeping too much",
    "Feeling tired or having little energy",
    "Poor appetite or overeating",
    "Feeling bad about yourself — or that you are a failure",
    "Trouble concentrating on things",
    "Moving or speaking so slowly others have noticed, or being fidgety/restless",
    "Thoughts that you would be better off dead, or of hurting yourself",
]

GAD7_QUESTIONS = [
    "Feeling nervous, anxious, or on edge",
    "Not being able to stop or control worrying",
    "Worrying too much about different things",
    "Trouble relaxing",
    "Being so restless that it's hard to sit still",
    "Becoming easily annoyed or irritable",
    "Feeling afraid, as if something awful might happen",
]

def _phq9_severity(score: int) -> str:
    if score <= 4: return "Minimal"
    if score <= 9: return "Mild"
    if score <= 14: return "Moderate"
    if score <= 19: return "Moderately Severe"
    return "Severe"

def _gad7_severity(score: int) -> str:
    if score <= 4: return "Minimal"
    if score <= 9: return "Mild"
    if score <= 14: return "Moderate"
    return "Severe"


@router.post("/phq9")
def score_phq9(payload: dict):
    answers = payload.get("answers", [])
    score = sum(int(a) for a in answers if str(a).isdigit())
    severity = _phq9_severity(score)
    crisis = int(answers[8]) >= 1 if len(answers) >= 9 else False

    system = "You are a compassionate mental health clinician specializing in depression assessment."
    user = (
        f"PHQ-9 Score: {score}/27 — Severity: {severity}\n"
        f"Question answers (0=Not at all, 3=Nearly every day): {answers}\n"
        f"Question 9 (self-harm ideation): {answers[8] if len(answers) >= 9 else 0}\n\n"
        f"Provide: 1) Brief clinical interpretation, 2) Key concerns from responses, "
        f"3) Recommended next steps, 4) Supportive message for the patient. Be empathetic and concise."
    )
    interpretation = chat(system, user, max_tokens=400)
    return {
        "score": score,
        "severity": severity,
        "crisis_flag": crisis,
        "interpretation": interpretation,
    }


@router.post("/gad7")
def score_gad7(payload: dict):
    answers = payload.get("answers", [])
    score = sum(int(a) for a in answers if str(a).isdigit())
    severity = _gad7_severity(score)

    system = "You are a compassionate mental health clinician specializing in anxiety assessment."
    user = (
        f"GAD-7 Score: {score}/21 — Severity: {severity}\n"
        f"Question answers (0=Not at all, 3=Nearly every day): {answers}\n\n"
        f"Provide: 1) Brief clinical interpretation, 2) Key anxiety patterns observed, "
        f"3) Recommended interventions, 4) Coping strategies to suggest. Be empathetic and concise."
    )
    interpretation = chat(system, user, max_tokens=400)
    return {
        "score": score,
        "severity": severity,
        "interpretation": interpretation,
    }


@router.post("/crisis-assess")
def crisis_assess(payload: dict):
    responses = payload.get("responses", {})
    context = payload.get("context", "")

    system = (
        "You are a crisis intervention specialist. Assess suicide and self-harm risk "
        "based on the Columbia Suicide Severity Rating Scale (C-SSRS) framework. "
        "Be clinical, thorough, and compassionate."
    )
    user = (
        f"Crisis Assessment Responses:\n{responses}\n"
        f"Additional context: {context or 'None'}\n\n"
        f"Return JSON:\n"
        f"{{\"risk_level\": \"<Low|Moderate|High|Critical>\", "
        f"\"ideation_type\": \"<None|Passive|Active without plan|Active with plan>\", "
        f"\"protective_factors\": [\"<factor>\"], "
        f"\"risk_factors\": [\"<factor>\"], "
        f"\"immediate_actions\": [\"<action>\"], "
        f"\"recommended_level_of_care\": \"<Outpatient|Intensive Outpatient|Inpatient>\", "
        f"\"safety_plan_needed\": true/false}}"
    )
    result = chat(system, user, max_tokens=500)
    return {"assessment": result}


@router.post("/mood-insights")
def mood_insights(payload: dict):
    entries = payload.get("entries", [])
    system = "You are a mental health data analyst and wellness coach."
    user = (
        f"Mood tracking data (last {len(entries)} entries):\n{entries}\n\n"
        f"Each entry has: date, mood (1-10), energy (1-10), anxiety (1-10), sleep_hours, notes.\n\n"
        f"Provide: 1) Overall trend summary, 2) Patterns or correlations noticed "
        f"(e.g. low sleep → high anxiety), 3) Positive observations, "
        f"4) Areas of concern, 5) Personalized wellness recommendations. Be warm and encouraging."
    )
    return {"insights": chat(system, user, max_tokens=500)}
