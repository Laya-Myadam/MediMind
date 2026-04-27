from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from api import (
    patients, vitals, lab, medications, imaging,
    emergency, icu, pharmacy, billing, analytics,
    population, clinical, staff, auth, chatbot, mental_health,
    compliance, fhir, wellness, workforce
)

app = FastAPI(title="MediMind AI Platform API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def audit_middleware(request: Request, call_next):
    response = await call_next(request)
    try:
        path = request.url.path
        if path.startswith("/api/") and path != "/api/compliance/audit-logs":
            user = "anonymous"
            auth_header = request.headers.get("authorization", "")
            if auth_header.startswith("Bearer "):
                try:
                    import jwt as _jwt
                    import os
                    payload = _jwt.decode(auth_header[7:], os.getenv("SECRET_KEY", ""), algorithms=["HS256"])
                    user = payload.get("sub", "anonymous")
                except Exception:
                    pass
            resource = path.split("/")[2] if len(path.split("/")) > 2 else path
            compliance.log_event(
                user=user,
                method=request.method,
                path=path,
                resource=resource,
                status=response.status_code,
                ip=request.client.host if request.client else "",
            )
    except Exception:
        pass
    return response


app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(patients.router, prefix="/api/patients", tags=["Patients"])
app.include_router(vitals.router, prefix="/api/vitals", tags=["Vitals"])
app.include_router(lab.router, prefix="/api/lab", tags=["Lab"])
app.include_router(medications.router, prefix="/api/medications", tags=["Medications"])
app.include_router(imaging.router, prefix="/api/imaging", tags=["Imaging"])
app.include_router(emergency.router, prefix="/api/emergency", tags=["Emergency"])
app.include_router(icu.router, prefix="/api/icu", tags=["ICU"])
app.include_router(pharmacy.router, prefix="/api/pharmacy", tags=["Pharmacy"])
app.include_router(billing.router, prefix="/api/billing", tags=["Billing"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(population.router, prefix="/api/population", tags=["Population Health"])
app.include_router(clinical.router, prefix="/api/clinical", tags=["Clinical Decision Support"])
app.include_router(staff.router, prefix="/api/staff", tags=["Staff"])
app.include_router(chatbot.router, prefix="/api/chatbot", tags=["Chatbot"])
app.include_router(mental_health.router, prefix="/api/mental-health", tags=["Mental Health"])
app.include_router(compliance.router, prefix="/api/compliance", tags=["Compliance"])
app.include_router(fhir.router, prefix="/api/fhir", tags=["FHIR"])
app.include_router(wellness.router, prefix="/api/wellness", tags=["Wellness"])
app.include_router(workforce.router, prefix="/api/workforce", tags=["Workforce"])


@app.get("/")
def root():
    return {"message": "MediMind AI Platform API", "version": "2.0.0", "status": "running"}
