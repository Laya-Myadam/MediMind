from fastapi import APIRouter
from utils.groq_client import chat
from datetime import datetime
import threading

router = APIRouter()

# In-memory audit log (capped at 500 entries)
_audit_lock = threading.Lock()
_audit_log: list = []

HIPAA_CONTROLS = [
    {"id": "AC-1", "category": "Access Control", "control": "Unique user identification", "status": "implemented"},
    {"id": "AC-2", "category": "Access Control", "control": "Role-based access control (RBAC)", "status": "partial"},
    {"id": "AC-3", "category": "Access Control", "control": "Automatic logoff after inactivity", "status": "implemented"},
    {"id": "AU-1", "category": "Audit Controls", "control": "Audit log of all PHI access events", "status": "implemented"},
    {"id": "AU-2", "category": "Audit Controls", "control": "Tamper-evident audit trail", "status": "partial"},
    {"id": "AU-3", "category": "Audit Controls", "control": "Regular audit log review", "status": "pending"},
    {"id": "IA-1", "category": "Authentication", "control": "JWT-based authentication", "status": "implemented"},
    {"id": "IA-2", "category": "Authentication", "control": "Multi-factor authentication (MFA)", "status": "pending"},
    {"id": "IA-3", "category": "Authentication", "control": "Password complexity enforcement", "status": "partial"},
    {"id": "SC-1", "category": "Data Security", "control": "TLS encryption in transit (HTTPS)", "status": "implemented"},
    {"id": "SC-2", "category": "Data Security", "control": "AES-256 encryption at rest", "status": "partial"},
    {"id": "SC-3", "category": "Data Security", "control": "PHI de-identification capability", "status": "implemented"},
    {"id": "IR-1", "category": "Incident Response", "control": "Breach notification procedure", "status": "pending"},
    {"id": "IR-2", "category": "Incident Response", "control": "Security incident logging", "status": "implemented"},
    {"id": "BA-1", "category": "Business Associate", "control": "BAA with cloud provider (GCP)", "status": "implemented"},
]


def log_event(user: str, method: str, path: str, resource: str, status: int, ip: str = ""):
    with _audit_lock:
        entry = {
            "id": len(_audit_log) + 1,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "user": user,
            "method": method,
            "path": path,
            "resource": resource,
            "status": status,
            "ip": ip,
            "phi_accessed": any(k in path for k in ["/patients", "/lab", "/vitals", "/icu", "/imaging"]),
        }
        _audit_log.insert(0, entry)
        if len(_audit_log) > 500:
            _audit_log.pop()


@router.get("/audit-logs")
def get_audit_logs(limit: int = 100, user: str = "", resource: str = ""):
    logs = _audit_log
    if user:
        logs = [l for l in logs if user.lower() in l["user"].lower()]
    if resource:
        logs = [l for l in logs if resource.lower() in l["resource"].lower()]
    implemented = sum(1 for c in HIPAA_CONTROLS if c["status"] == "implemented")
    partial = sum(1 for c in HIPAA_CONTROLS if c["status"] == "partial")
    return {
        "logs": logs[:limit],
        "total": len(logs),
        "phi_access_count": sum(1 for l in _audit_log if l["phi_accessed"]),
        "compliance_score": round((implemented + partial * 0.5) / len(HIPAA_CONTROLS) * 100),
    }


@router.get("/hipaa-status")
def hipaa_status():
    by_category: dict = {}
    for c in HIPAA_CONTROLS:
        cat = c["category"]
        if cat not in by_category:
            by_category[cat] = []
        by_category[cat].append(c)
    implemented = sum(1 for c in HIPAA_CONTROLS if c["status"] == "implemented")
    partial = sum(1 for c in HIPAA_CONTROLS if c["status"] == "partial")
    pending = sum(1 for c in HIPAA_CONTROLS if c["status"] == "pending")
    score = round((implemented + partial * 0.5) / len(HIPAA_CONTROLS) * 100)
    return {
        "score": score,
        "implemented": implemented,
        "partial": partial,
        "pending": pending,
        "total": len(HIPAA_CONTROLS),
        "by_category": by_category,
    }


@router.post("/deidentify")
def deidentify(payload: dict):
    text = payload.get("text", "")
    system = (
        "You are a HIPAA-compliant PHI de-identification engine. "
        "Identify and replace all Protected Health Information (PHI) with appropriate placeholders. "
        "PHI categories: patient names [NAME], dates [DATE], ages over 89 [AGE_90+], "
        "phone numbers [PHONE], addresses [ADDRESS], MRN/ID numbers [MRN], "
        "SSN [SSN], email [EMAIL], IP addresses [IP], device identifiers [DEVICE_ID], "
        "health plan numbers [PLAN_ID], account numbers [ACCOUNT], "
        "certificate numbers [CERT], vehicle identifiers [VEHICLE], "
        "biometric identifiers [BIOMETRIC], full-face photos [PHOTO], "
        "geographic data smaller than state [GEO], provider names [PROVIDER]."
    )
    user = (
        f"De-identify the following clinical text by replacing all PHI with placeholders.\n\n"
        f"TEXT:\n{text}\n\n"
        f"Return JSON:\n"
        f"{{\"deidentified_text\": \"<text with placeholders>\", "
        f"\"phi_found\": [{{\"type\": \"<PHI type>\", \"original\": \"<value>\", \"replacement\": \"<placeholder>\"}}], "
        f"\"phi_count\": <number>, "
        f"\"risk_level\": \"<Low|Medium|High>\"}}"
    )
    result = chat(system, user, max_tokens=800)
    try:
        import json, re
        match = re.search(r'\{[\s\S]+\}', result)
        return {"result": json.loads(match.group(0)) if match else {"deidentified_text": result, "phi_found": [], "phi_count": 0, "risk_level": "Unknown"}}
    except Exception:
        return {"result": {"deidentified_text": result, "phi_found": [], "phi_count": 0, "risk_level": "Unknown"}}
