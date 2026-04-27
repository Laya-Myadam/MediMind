import random
import json
import re
from fastapi import APIRouter, HTTPException
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()

DEPT_RISK_BASE = {
    "Emergency": 20, "ICU": 15, "Oncology": 10, "Psychiatry": 10,
    "General Medicine": 5, "Cardiology": 5, "Neurology": 5,
    "Pediatrics": 5, "Orthopedics": 3, "Radiology": 3,
}


def _compute_burnout(staff_id: str, department: str, utilization: float):
    rng = random.Random(sum(ord(c) for c in staff_id))

    hours_7d = rng.randint(32, 76)
    hours_30d = hours_7d * 4 + rng.randint(-15, 25)
    overtime_shifts = rng.randint(0, 12)
    pto_days = rng.randint(0, 9)
    checkin_score = rng.randint(1, 10)
    hrv = rng.randint(22, 82)
    resting_hr = rng.randint(56, 102)
    sleep_hours = round(rng.uniform(4.0, 8.5), 1)

    score = DEPT_RISK_BASE.get(department, 5)

    if hours_7d > 70: score += 25
    elif hours_7d > 56: score += 15

    if hours_30d > 240: score += 20
    elif hours_30d > 200: score += 12

    if overtime_shifts > 8: score += 20
    elif overtime_shifts > 4: score += 10

    if pto_days == 0: score += 22
    elif pto_days <= 2: score += 10

    if checkin_score <= 3: score += 20
    elif checkin_score <= 5: score += 10
    elif checkin_score <= 7: score += 5

    if hrv < 30: score += 20
    elif hrv < 40: score += 12

    if resting_hr > 90: score += 15
    elif resting_hr > 80: score += 8

    if sleep_hours < 5: score += 15
    elif sleep_hours < 6: score += 10
    elif sleep_hours < 7: score += 5

    if utilization > 0.9: score += 10
    elif utilization > 0.8: score += 5

    score = min(score, 100)

    # Over-performer: high hours + no PTO + positive self-report (masking true state)
    over_performer = hours_7d > 56 and pto_days == 0 and checkin_score >= 6

    if score >= 75: retention_risk = "Critical"
    elif score >= 55: retention_risk = "High"
    elif score >= 35: retention_risk = "Medium"
    else: retention_risk = "Low"

    trends = ["Deteriorating", "Stable", "Improving"]
    trend = rng.choices(trends, weights=[0.45, 0.35, 0.20] if score > 50 else [0.20, 0.50, 0.30])[0]

    history_30d = []
    val = score
    for _ in range(30):
        val = max(0, min(100, val + rng.randint(-7, 7)))
        history_30d.append(val)

    return {
        "hours_7d": hours_7d,
        "hours_30d": hours_30d,
        "overtime_shifts": overtime_shifts,
        "pto_days": pto_days,
        "checkin_score": checkin_score,
        "hrv": hrv,
        "resting_hr": resting_hr,
        "sleep_hours": sleep_hours,
        "burnout_score": score,
        "over_performer": over_performer,
        "retention_risk": retention_risk,
        "trend": trend,
        "history_30d": history_30d,
    }


@router.get("/overview")
def workforce_overview():
    staff = dl.staff()
    dept_data: dict = {}
    total_score = 0
    critical = 0
    high_risk = 0
    over_performers = 0

    for s in staff:
        bd = _compute_burnout(s["id"], s["department"], s["utilization_pct"])
        dept = s["department"]
        if dept not in dept_data:
            dept_data[dept] = {"scores": [], "count": 0, "critical": 0, "high": 0}
        dept_data[dept]["scores"].append(bd["burnout_score"])
        dept_data[dept]["count"] += 1
        total_score += bd["burnout_score"]
        if bd["retention_risk"] == "Critical":
            critical += 1
            dept_data[dept]["critical"] += 1
        if bd["retention_risk"] in ("Critical", "High"):
            high_risk += 1
            dept_data[dept]["high"] += 1
        if bd["over_performer"]:
            over_performers += 1

    dept_heatmap = sorted([
        {
            "department": dept,
            "avg_burnout": round(sum(v["scores"]) / len(v["scores"])),
            "count": v["count"],
            "critical": v["critical"],
            "high_risk": v["high"],
        }
        for dept, v in dept_data.items()
    ], key=lambda x: x["avg_burnout"], reverse=True)

    return {
        "total_staff": len(staff),
        "avg_burnout_score": round(total_score / len(staff)),
        "critical_count": critical,
        "high_risk_count": high_risk,
        "over_performer_count": over_performers,
        "dept_heatmap": dept_heatmap,
    }


@router.get("/staff-risk")
def staff_risk_list(department: str = "", risk_level: str = ""):
    staff = dl.staff()
    results = []
    for s in staff:
        bd = _compute_burnout(s["id"], s["department"], s["utilization_pct"])
        if department and s["department"] != department:
            continue
        if risk_level and bd["retention_risk"].lower() != risk_level.lower():
            continue
        results.append({
            "id": s["id"], "name": s["name"], "role": s["role"],
            "department": s["department"], "shift": s["shift"],
            "years_experience": s["years_experience"],
            **bd,
        })
    results.sort(key=lambda x: x["burnout_score"], reverse=True)
    return {"total": len(results), "data": results}


@router.get("/wearable/{staff_id}")
def wearable_data(staff_id: str):
    staff = dl.staff()
    s = next((x for x in staff if x["id"] == staff_id), None)
    if not s:
        raise HTTPException(status_code=404, detail="Staff not found")
    bd = _compute_burnout(s["id"], s["department"], s["utilization_pct"])
    rng = random.Random(sum(ord(c) for c in staff_id) + 99)
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    return {
        "staff_id": staff_id,
        "current": {
            "hrv": bd["hrv"],
            "resting_hr": bd["resting_hr"],
            "sleep_hours": bd["sleep_hours"],
        },
        "hrv_trend": [{"day": d, "hrv": max(18, bd["hrv"] + rng.randint(-10, 10))} for d in days],
        "hr_trend": [{"day": d, "hr": max(50, bd["resting_hr"] + rng.randint(-7, 7))} for d in days],
        "sleep_trend": [{"day": d, "sleep": max(3.0, round(bd["sleep_hours"] + rng.uniform(-1.5, 1.5), 1))} for d in days],
    }


@router.post("/burnout-assess")
async def burnout_assess(payload: dict):
    name = payload.get("name", "Clinician")
    role = payload.get("role", "")
    department = payload.get("department", "")
    burnout_score = payload.get("burnout_score", 50)
    hours_7d = payload.get("hours_7d", 45)
    pto_days = payload.get("pto_days", 0)
    checkin_score = payload.get("checkin_score", 5)
    hrv = payload.get("hrv", 50)
    sleep_hours = payload.get("sleep_hours", 6.5)
    over_performer = payload.get("over_performer", False)
    trend = payload.get("trend", "Stable")
    retention_risk = payload.get("retention_risk", "Medium")

    system = "You are an occupational health AI specializing in clinician burnout prevention and workforce retention."
    user = (
        f"Clinician: {name} | Role: {role} | Department: {department}\n"
        f"Burnout Score: {burnout_score}/100 | Trend: {trend} | Retention Risk: {retention_risk}\n"
        f"Hours last 7 days: {hours_7d} | PTO last 90 days: {pto_days} days\n"
        f"Self-reported check-in: {checkin_score}/10 | HRV: {hrv}ms | Sleep: {sleep_hours}h/night\n"
        f"Over-performer flag: {over_performer} "
        f"({'high output + zero PTO + positive self-report suggests masking' if over_performer else 'not flagged'})\n\n"
        f"Return ONLY valid JSON:\n"
        f'{{"summary":"<2-sentence risk assessment>",'
        f'"primary_concern":"<single most urgent issue>",'
        f'"over_performer_insight":"<if over_performer explain how high performance masks burnout in {department}, else empty string>",'
        f'"interventions":["<action 1>","<action 2>","<action 3>"],'
        f'"schedule_recommendations":["<scheduling change 1>","<scheduling change 2>"],'
        f'"retention_action":"<specific step to reduce flight risk>",'
        f'"urgency":"<Immediate|This Week|This Month>"}}'
    )

    try:
        result = chat(system, user, max_tokens=700)
        match = re.search(r'\{.*\}', result, re.DOTALL)
        data = json.loads(match.group(0)) if match else {"summary": result}
        return {"assessment": data}
    except Exception as e:
        return {"assessment": {"summary": f"Assessment unavailable: {str(e)}"}}
