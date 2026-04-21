from fastapi import APIRouter
from utils import data_loader as dl
import random

router = APIRouter()


@router.get("/{patient_id}")
def get_vitals(patient_id: str):
    data = [v for v in dl.vitals() if v["patient_id"] == patient_id]
    return {"patient_id": patient_id, "count": len(data), "vitals": data}


@router.get("/live/icu")
def live_icu_vitals():
    """Returns latest vitals for all ICU patients with simulated live values."""
    icu = dl.icu_monitoring()
    latest = {}
    for r in icu:
        pid = r["patient_id"]
        if pid not in latest or r["timestamp"] > latest[pid]["timestamp"]:
            latest[pid] = r
    return list(latest.values())


@router.get("/summary/all")
def vitals_summary():
    data = dl.vitals()
    if not data:
        return {}
    return {
        "avg_heart_rate": round(sum(v["heart_rate"] for v in data) / len(data), 1),
        "avg_systolic_bp": round(sum(v["systolic_bp"] for v in data) / len(data), 1),
        "avg_spo2": round(sum(v["spo2"] for v in data) / len(data), 1),
        "avg_temperature": round(sum(v["temperature"] for v in data) / len(data), 1),
        "total_readings": len(data),
        "critical_spo2": len([v for v in data if v["spo2"] < 90]),
        "high_bp": len([v for v in data if v["systolic_bp"] > 140]),
        "fever": len([v for v in data if v["temperature"] > 100.4]),
    }
