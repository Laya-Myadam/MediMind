from fastapi import APIRouter
from utils import data_loader as dl

router = APIRouter()


@router.get("/")
def list_staff(role: str = "", department: str = "", on_duty: bool = None):
    data = dl.staff()
    if role:
        data = [s for s in data if s["role"] == role]
    if department:
        data = [s for s in data if s["department"] == department]
    if on_duty is not None:
        data = [s for s in data if s["on_duty"] == on_duty]
    return {"total": len(data), "data": data}


@router.get("/stats")
def staff_stats():
    data = dl.staff()
    by_role = {}
    by_dept = {}
    for s in data:
        r, d = s["role"], s["department"]
        by_role[r] = by_role.get(r, 0) + 1
        by_dept[d] = by_dept.get(d, 0) + 1
    return {
        "total": len(data),
        "on_duty": len([s for s in data if s["on_duty"]]),
        "by_role": by_role,
        "by_department": by_dept,
        "avg_utilization": round(sum(s["utilization_pct"] for s in data) / len(data), 3) if data else 0,
        "shifts": {
            "Morning": len([s for s in data if s["shift"] == "Morning"]),
            "Afternoon": len([s for s in data if s["shift"] == "Afternoon"]),
            "Night": len([s for s in data if s["shift"] == "Night"]),
        },
    }


@router.get("/utilization")
def utilization():
    data = dl.staff()
    by_role = {}
    for s in data:
        r = s["role"]
        if r not in by_role:
            by_role[r] = {"count": 0, "on_duty": 0, "total_util": 0.0}
        by_role[r]["count"] += 1
        if s["on_duty"]:
            by_role[r]["on_duty"] += 1
        by_role[r]["total_util"] += s["utilization_pct"]
    return [
        {"role": r, "count": v["count"], "on_duty": v["on_duty"],
         "avg_utilization": round(v["total_util"] / v["count"], 3)}
        for r, v in by_role.items()
    ]
