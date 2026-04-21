from fastapi import APIRouter
from utils import data_loader as dl

router = APIRouter()


@router.get("/overview")
def overview():
    patients = dl.patients()
    beds = dl.beds()
    er = dl.er_visits()
    labs = dl.lab_results()
    billing = dl.billing()
    staff = dl.staff()

    occupied = len([b for b in beds if b["status"] == "Occupied"])
    total_beds = len(beds)
    total_revenue = sum(b["total_amount"] for b in billing if b["status"] == "Paid")

    return {
        "patients": {
            "total": len(patients),
            "admitted": len([p for p in patients if p["status"] == "Admitted"]),
            "icu": len([p for p in patients if p["status"] == "ICU"]),
            "discharged_today": 12,
        },
        "beds": {
            "total": total_beds,
            "occupied": occupied,
            "available": total_beds - occupied,
            "occupancy_rate": round(occupied / total_beds * 100, 1) if total_beds else 0,
        },
        "emergency": {
            "total_visits": len(er),
            "avg_wait_min": round(sum(v["wait_time_min"] for v in er) / len(er), 1) if er else 0,
            "critical": len([v for v in er if v["triage_level"] <= 2]),
        },
        "lab": {
            "total_tests": len(labs),
            "pending": len([l for l in labs if l["status"] == "Pending"]),
            "critical_values": len([l for l in labs if l["is_critical"]]),
        },
        "finance": {
            "total_revenue": round(total_revenue, 2),
            "pending_claims": len([b for b in billing if b["status"] in ["Pending","Partially Paid"]]),
        },
        "staff": {
            "total": len(staff),
            "on_duty": len([s for s in staff if s["on_duty"]]),
        },
    }


@router.get("/trends/admissions")
def admission_trends():
    patients = dl.patients()
    monthly = {}
    for p in patients:
        month = p["admit_date"][:7]
        monthly[month] = monthly.get(month, 0) + 1
    return [{"month": k, "admissions": v} for k, v in sorted(monthly.items())]


@router.get("/trends/departments")
def department_load():
    patients = dl.patients()
    dept = {}
    for p in patients:
        d = p["department"]
        if d not in dept:
            dept[d] = {"total": 0, "admitted": 0, "discharged": 0, "icu": 0}
        dept[d]["total"] += 1
        s = p["status"].lower()
        if "admitted" in s: dept[d]["admitted"] += 1
        elif "discharged" in s: dept[d]["discharged"] += 1
        elif "icu" in s: dept[d]["icu"] += 1
    return [{"department": k, **v} for k, v in dept.items()]


@router.get("/staff-utilization")
def staff_utilization():
    staff = dl.staff()
    by_role = {}
    for s in staff:
        r = s["role"]
        if r not in by_role:
            by_role[r] = {"count": 0, "on_duty": 0, "avg_utilization": 0.0}
        by_role[r]["count"] += 1
        if s["on_duty"]:
            by_role[r]["on_duty"] += 1
        by_role[r]["avg_utilization"] += s["utilization_pct"]
    for r in by_role:
        by_role[r]["avg_utilization"] = round(by_role[r]["avg_utilization"] / by_role[r]["count"], 2)
    return [{"role": k, **v} for k, v in by_role.items()]
