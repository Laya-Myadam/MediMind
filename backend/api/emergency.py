from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat
import random

router = APIRouter()


@router.get("/visits")
def er_visits(triage_level: int = 0, disposition: str = ""):
    data = dl.er_visits()
    if triage_level:
        data = [v for v in data if v["triage_level"] == triage_level]
    if disposition:
        data = [v for v in data if v["disposition"] == disposition]
    return {"total": len(data), "data": data}


@router.get("/stats")
def er_stats():
    data = dl.er_visits()
    beds = dl.beds()
    er_beds = [b for b in beds if b["ward"] == "Emergency"]
    triage_dist = {}
    complaint_dist = {}
    for v in data:
        t = str(v["triage_level"])
        c = v["chief_complaint"]
        triage_dist[t] = triage_dist.get(t, 0) + 1
        complaint_dist[c] = complaint_dist.get(c, 0) + 1
    avg_wait = round(sum(v["wait_time_min"] for v in data) / len(data), 1) if data else 0
    return {
        "total_visits": len(data),
        "avg_wait_time_min": avg_wait,
        "triage_distribution": triage_dist,
        "chief_complaints": complaint_dist,
        "er_bed_occupancy": len([b for b in er_beds if b["status"] == "Occupied"]),
        "er_bed_total": len(er_beds),
        "critical_patients": triage_dist.get("1", 0) + triage_dist.get("2", 0),
    }


@router.get("/beds")
def bed_status():
    beds = dl.beds()
    by_ward = {}
    for b in beds:
        w = b["ward"]
        if w not in by_ward:
            by_ward[w] = {"total": 0, "occupied": 0, "available": 0, "maintenance": 0}
        by_ward[w]["total"] += 1
        if b["status"] == "Occupied":
            by_ward[w]["occupied"] += 1
        elif b["status"] == "Available":
            by_ward[w]["available"] += 1
        else:
            by_ward[w]["maintenance"] += 1
    return {"beds": beds, "summary": by_ward}


@router.post("/triage-score")
def triage_score(payload: dict):
    """AI-assisted triage scoring."""
    symptoms = payload.get("symptoms", "")
    vitals = payload.get("vitals", {})
    age = payload.get("age", "unknown")

    system = "You are an emergency medicine physician. Assign an ESI triage level."
    user = (
        f"Patient age: {age}\n"
        f"Symptoms: {symptoms}\n"
        f"Vitals: {vitals}\n"
        f"Assign an ESI triage level (1=Immediate, 2=Emergent, 3=Urgent, 4=Less Urgent, 5=Non-Urgent).\n"
        f"Return JSON: {{\"esi_level\": <1-5>, \"label\": \"<label>\", \"rationale\": \"<2 sentences>\", \"immediate_actions\": [\"action1\", \"action2\"]}}"
    )
    return {"result": chat(system, user, max_tokens=300)}
