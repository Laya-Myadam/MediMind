from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.get("/")
def list_medications(patient_id: str = "", status: str = ""):
    data = dl.medications()
    if patient_id:
        data = [m for m in data if m["patient_id"] == patient_id]
    if status:
        data = [m for m in data if m["pharmacy_status"] == status]
    return {"total": len(data), "data": data[:300]}


@router.get("/inventory")
def pharmacy_inventory():
    return dl.inventory()


@router.get("/stats")
def medication_stats():
    data = dl.medications()
    inv = dl.inventory()
    by_status = {}
    for m in data:
        s = m["pharmacy_status"]
        by_status[s] = by_status.get(s, 0) + 1
    return {
        "total_prescriptions": len(data),
        "by_status": by_status,
        "with_interactions": len([m for m in data if m["interactions"]]),
        "low_stock_items": len([i for i in inv if i["low_stock"]]),
        "expiring_soon": len([i for i in inv if i["low_stock"]]),
    }


@router.post("/check-interaction")
def check_drug_interaction(payload: dict):
    drugs = payload.get("drugs", [])
    system = "You are a clinical pharmacist expert in drug interactions."
    user = (
        f"Check for drug interactions among these medications: {', '.join(drugs)}.\n"
        f"List any significant interactions, severity levels (major/moderate/minor), "
        f"and clinical recommendations. Be concise."
    )
    return {"drugs": drugs, "analysis": chat(system, user, max_tokens=400)}
