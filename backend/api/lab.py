from fastapi import APIRouter
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.get("/")
def list_labs(patient_id: str = "", status: str = "", critical_only: bool = False):
    data = dl.lab_results()
    if patient_id:
        data = [l for l in data if l["patient_id"] == patient_id]
    if status:
        data = [l for l in data if l["status"] == status]
    if critical_only:
        data = [l for l in data if l["is_critical"]]
    return {"total": len(data), "data": data[:200]}


@router.get("/stats")
def lab_stats():
    data = dl.lab_results()
    by_test = {}
    for l in data:
        t = l["test_name"]
        by_test[t] = by_test.get(t, 0) + 1
    return {
        "total_tests": len(data),
        "pending": len([l for l in data if l["status"] == "Pending"]),
        "critical": len([l for l in data if l["is_critical"]]),
        "completed": len([l for l in data if l["status"] == "Completed"]),
        "by_test_type": by_test,
    }


@router.post("/interpret")
def interpret_lab(payload: dict):
    """Use Groq to interpret a lab result."""
    test_name = payload.get("test_name", "")
    value = payload.get("value", "")
    unit = payload.get("unit", "")
    ref_min = payload.get("ref_min", "")
    ref_max = payload.get("ref_max", "")

    system = "You are a clinical pharmacist. Interpret lab results clearly and concisely for healthcare professionals."
    user = (
        f"Lab Test: {test_name}\n"
        f"Result: {value} {unit}\n"
        f"Reference Range: {ref_min} - {ref_max} {unit}\n"
        f"Is it normal? What are the clinical implications? What follow-up is recommended? "
        f"Answer in 3-4 sentences."
    )
    return {"interpretation": chat(system, user, max_tokens=300)}
