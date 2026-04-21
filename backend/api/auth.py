from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

USERS = {
    "doctor@health.ai":     {"password": "doctor123",  "role": "Doctor",        "name": "Dr. Sarah Chen"},
    "nurse@health.ai":      {"password": "nurse123",   "role": "Nurse",         "name": "Nurse John Smith"},
    "admin@health.ai":      {"password": "admin123",   "role": "Admin",         "name": "Admin Maria Lopez"},
    "radiology@health.ai":  {"password": "radio123",   "role": "Radiologist",   "name": "Dr. James Park"},
    "lab@health.ai":        {"password": "lab123",     "role": "Lab Technician","name": "Tech Emily Davis"},
    "pharma@health.ai":     {"password": "pharma123",  "role": "Pharmacist",    "name": "Pharm. Alex Kim"},
}


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/login")
def login(req: LoginRequest):
    user = USERS.get(req.email)
    if not user or user["password"] != req.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "token": f"mock-jwt-{req.email}",
        "role": user["role"],
        "name": user["name"],
        "email": req.email,
    }


@router.get("/demo-credentials")
def demo_credentials():
    return [{"email": e, "role": v["role"], "password": v["password"]} for e, v in USERS.items()]
