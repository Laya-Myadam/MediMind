from fastapi import APIRouter, Query
from utils import data_loader as dl

router = APIRouter()


@router.get("/")
def list_patients(
    page: int = 1,
    limit: int = 20,
    search: str = "",
    department: str = "",
    status: str = "",
):
    data = dl.patients()
    if search:
        s = search.lower()
        data = [p for p in data if s in p["name"].lower() or s in p["id"].lower() or s in p["diagnosis"].lower()]
    if department:
        data = [p for p in data if p["department"] == department]
    if status:
        data = [p for p in data if p["status"] == status]
    total = len(data)
    start = (page - 1) * limit
    return {"total": total, "page": page, "limit": limit, "data": data[start: start + limit]}


@router.get("/stats")
def patient_stats():
    data = dl.patients()
    statuses = {}
    depts = {}
    genders = {}
    for p in data:
        statuses[p["status"]] = statuses.get(p["status"], 0) + 1
        depts[p["department"]] = depts.get(p["department"], 0) + 1
        genders[p["gender"]] = genders.get(p["gender"], 0) + 1
    return {
        "total": len(data),
        "by_status": statuses,
        "by_department": depts,
        "by_gender": genders,
        "high_risk": len([p for p in data if p["risk_score"] > 0.7]),
        "avg_age": round(sum(p["age"] for p in data) / len(data), 1),
    }


@router.get("/{patient_id}")
def get_patient(patient_id: str):
    data = dl.patients()
    patient = next((p for p in data if p["id"] == patient_id), None)
    if not patient:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")
    vitals = [v for v in dl.vitals() if v["patient_id"] == patient_id]
    labs = [l for l in dl.lab_results() if l["patient_id"] == patient_id]
    meds = [m for m in dl.medications() if m["patient_id"] == patient_id]
    imgs = [i for i in dl.imaging() if i["patient_id"] == patient_id]
    return {**patient, "vitals": vitals[-5:], "labs": labs[-5:], "medications": meds, "imaging": imgs}


@router.get("/departments/list")
def get_departments():
    data = dl.patients()
    return list(set(p["department"] for p in data))
