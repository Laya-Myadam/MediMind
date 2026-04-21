from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.get("/inventory")
def get_inventory():
    return dl.inventory()


@router.get("/prescriptions")
def get_prescriptions(status: str = ""):
    data = dl.medications()
    if status:
        data = [m for m in data if m["pharmacy_status"] == status]
    return {"total": len(data), "data": data[:200]}


@router.get("/stats")
def pharmacy_stats():
    inv = dl.inventory()
    meds = dl.medications()
    by_status = {}
    for m in meds:
        s = m["pharmacy_status"]
        by_status[s] = by_status.get(s, 0) + 1
    return {
        "total_inventory_items": len(inv),
        "low_stock_alerts": len([i for i in inv if i["low_stock"]]),
        "prescription_stats": by_status,
        "total_prescriptions": len(meds),
        "with_interactions": len([m for m in meds if m["interactions"]]),
        "categories": list(set(i["category"] for i in inv)),
    }


@router.post("/dosage-recommendation")
def dosage_recommendation(payload: dict):
    drug = payload.get("drug", "")
    weight_kg = payload.get("weight_kg", 70)
    age = payload.get("age", 30)
    conditions = payload.get("conditions", [])
    allergies = payload.get("allergies", [])
    system = "You are a clinical pharmacist. Provide evidence-based dosage recommendations."
    user = (
        f"Drug: {drug}\nPatient weight: {weight_kg}kg, Age: {age} years\n"
        f"Conditions: {', '.join(conditions) or 'None'}\nAllergies: {', '.join(allergies) or 'None'}\n"
        f"Provide dosage recommendation, frequency, route, duration, monitoring parameters, and contraindications."
    )
    return {"recommendation": chat(system, user, max_tokens=400)}
