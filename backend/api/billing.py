from fastapi import APIRouter
from utils import data_loader as dl

router = APIRouter()


@router.get("/")
def list_bills(status: str = "", patient_id: str = ""):
    data = dl.billing()
    if status:
        data = [b for b in data if b["status"] == status]
    if patient_id:
        data = [b for b in data if b["patient_id"] == patient_id]
    return {"total": len(data), "data": data[:200]}


@router.get("/stats")
def billing_stats():
    data = dl.billing()
    by_status = {}
    by_insurer = {}
    total_revenue = 0
    total_pending = 0
    total_denied = 0
    for b in data:
        s = b["status"]
        ins = b["insurance_provider"]
        by_status[s] = by_status.get(s, 0) + 1
        by_insurer[ins] = by_insurer.get(ins, 0) + b["total_amount"]
        if s == "Paid":
            total_revenue += b["total_amount"]
        elif s in ["Pending", "Partially Paid"]:
            total_pending += b["patient_due"]
        elif s == "Denied":
            total_denied += b["total_amount"]
    return {
        "total_bills": len(data),
        "by_status": by_status,
        "by_insurer": {k: round(v, 2) for k, v in by_insurer.items()},
        "total_revenue": round(total_revenue, 2),
        "total_pending": round(total_pending, 2),
        "total_denied": round(total_denied, 2),
        "avg_bill": round(sum(b["total_amount"] for b in data) / len(data), 2) if data else 0,
        "collection_rate": round(total_revenue / sum(b["total_amount"] for b in data) * 100, 1) if data else 0,
    }


@router.get("/revenue-trend")
def revenue_trend():
    data = dl.billing()
    monthly = {}
    for b in data:
        month = b["invoice_date"][:7]
        if month not in monthly:
            monthly[month] = {"revenue": 0, "bills": 0, "pending": 0}
        if b["status"] == "Paid":
            monthly[month]["revenue"] += b["total_amount"]
        monthly[month]["bills"] += 1
        if b["status"] in ["Pending", "Partially Paid"]:
            monthly[month]["pending"] += b["patient_due"]
    return [{"month": k, **v} for k, v in sorted(monthly.items())]
