from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import (
    patients, vitals, lab, medications, imaging,
    emergency, icu, pharmacy, billing, analytics,
    population, clinical, staff, auth
)

app = FastAPI(title="HealthAI Dashboard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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


@app.get("/")
def root():
    return {"message": "HealthAI Dashboard API", "version": "1.0.0", "status": "running"}
