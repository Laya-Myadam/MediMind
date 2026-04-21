from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.get("/overview")
def population_overview():
    data = dl.population()
    patients = dl.patients()
    chronic = ["Hypertension","Type 2 Diabetes","COPD","Asthma"]
    return {
        "total_patients": len(patients),
        "chronic_disease_patients": len([p for p in patients if p["diagnosis"] in chronic]),
        "high_readmission_risk": len([p for p in patients if p["readmission_risk"] > 0.5]),
        "population_data": data,
    }


@router.get("/disease-trends")
def disease_trends():
    return dl.population()


@router.get("/risk-stratification")
def risk_stratification():
    patients = dl.patients()
    low = [p for p in patients if p["risk_score"] < 0.3]
    moderate = [p for p in patients if 0.3 <= p["risk_score"] < 0.6]
    high = [p for p in patients if p["risk_score"] >= 0.6]
    return {
        "low_risk": {"count": len(low), "pct": round(len(low)/len(patients)*100,1)},
        "moderate_risk": {"count": len(moderate), "pct": round(len(moderate)/len(patients)*100,1)},
        "high_risk": {"count": len(high), "pct": round(len(high)/len(patients)*100,1)},
        "high_risk_patients": high[:20],
    }


@router.post("/outbreak-detect")
def detect_outbreak(payload: dict):
    disease = payload.get("disease", "")
    recent_cases = payload.get("recent_cases", 0)
    baseline = payload.get("baseline", 0)
    system = "You are an epidemiologist specializing in infectious disease outbreak detection."
    user = (
        f"Disease: {disease}\nRecent 30-day cases: {recent_cases}\nHistorical baseline: {baseline}\n"
        f"Assess outbreak probability. Return JSON:\n"
        f"{{\"outbreak_probability\": <0.0-1.0>, \"alert_level\": \"Green|Yellow|Orange|Red\", "
        f"\"recommendation\": \"<action>\", \"investigation_needed\": <true/false>}}"
    )
    return {"result": chat(system, user, max_tokens=300)}
