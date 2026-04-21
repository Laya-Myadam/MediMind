from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.get("/patients")
def icu_patients():
    monitoring = dl.icu_monitoring()
    latest = {}
    for r in monitoring:
        pid = r["patient_id"]
        if pid not in latest or r["timestamp"] > latest[pid]["timestamp"]:
            latest[pid] = r
    patients_data = {p["id"]: p for p in dl.patients()}
    result = []
    for pid, vitals in latest.items():
        p = patients_data.get(pid, {})
        result.append({
            "patient_id": pid,
            "name": p.get("name", "Unknown"),
            "age": p.get("age", 0),
            "diagnosis": p.get("diagnosis", "Unknown"),
            "vitals": vitals,
            "risk_level": "Critical" if vitals["news2_score"] >= 7 else "High" if vitals["news2_score"] >= 5 else "Moderate",
        })
    return result


@router.get("/trends/{patient_id}")
def icu_trends(patient_id: str, hours: int = 24):
    monitoring = dl.icu_monitoring()
    data = [r for r in monitoring if r["patient_id"] == patient_id]
    return {"patient_id": patient_id, "records": data[-hours:]}


@router.get("/stats")
def icu_stats():
    monitoring = dl.icu_monitoring()
    latest = {}
    for r in monitoring:
        pid = r["patient_id"]
        if pid not in latest or r["timestamp"] > latest[pid]["timestamp"]:
            latest[pid] = r
    all_latest = list(latest.values())
    return {
        "total_icu_patients": len(all_latest),
        "on_ventilator": len([v for v in all_latest if v["ventilator"]]),
        "critical": len([v for v in all_latest if v["news2_score"] >= 7]),
        "high_sepsis_risk": len([v for v in all_latest if v["sepsis_risk"] > 0.6]),
        "avg_news2": round(sum(v["news2_score"] for v in all_latest) / len(all_latest), 1) if all_latest else 0,
        "avg_spo2": round(sum(v["spo2"] for v in all_latest) / len(all_latest), 1) if all_latest else 0,
    }


@router.post("/deterioration-alert")
def check_deterioration(payload: dict):
    """AI analysis of patient deterioration risk."""
    vitals = payload.get("vitals", {})
    history = payload.get("history", "")
    system = "You are a critical care physician specializing in early warning systems."
    user = (
        f"ICU Patient Vitals:\n{vitals}\n"
        f"Clinical History: {history or 'Not provided'}\n"
        f"Assess deterioration risk. Return JSON:\n"
        f"{{\"risk_level\": \"Low|Moderate|High|Critical\", \"news2_score\": <0-12>, "
        f"\"concerns\": [\"concern1\"], \"interventions\": [\"intervention1\"], "
        f"\"sepsis_likelihood\": \"<percentage>\"}}"
    )
    return {"analysis": chat(system, user, max_tokens=400)}
