from fastapi import APIRouter, HTTPException
from utils import data_loader as dl
from datetime import datetime
import uuid

router = APIRouter()

LOINC = {
    "heart_rate":        ("8867-4",  "Heart rate",                "bpm"),
    "systolic_bp":       ("8480-6",  "Systolic blood pressure",   "mmHg"),
    "diastolic_bp":      ("8462-4",  "Diastolic blood pressure",  "mmHg"),
    "temperature":       ("8310-5",  "Body temperature",          "degF"),
    "spo2":              ("59408-5", "Oxygen saturation",         "%"),
    "respiratory_rate":  ("9279-1",  "Respiratory rate",          "/min"),
    "weight_kg":         ("29463-7", "Body weight",               "kg"),
    "glucose":           ("2339-0",  "Glucose",                   "mg/dL"),
}

SNOMED_DIAGNOSES = {
    "Hypertension": "38341003",
    "Type 2 Diabetes": "44054006",
    "Heart Failure": "84114007",
    "COPD": "13645005",
    "Asthma": "195967001",
    "Pneumonia": "233604007",
    "Sepsis": "91302008",
    "Stroke": "230690007",
    "MI": "22298006",
    "CKD": "709044004",
}


def _parse_address(addr: str):
    parts = addr.rsplit(",", 2)
    city = parts[-2].strip() if len(parts) >= 2 else ""
    state_zip = parts[-1].strip().split() if len(parts) >= 1 else []
    state = state_zip[0] if state_zip else ""
    return city, state


def _fhir_patient(p: dict) -> dict:
    pid = p.get("id", p.get("patient_id", "unknown"))
    city, state = _parse_address(p.get("address", ""))
    birth_year = datetime.now().year - int(p.get("age", 0))
    dob = p.get("dob", f"{birth_year}-01-01")
    return {
        "resourceType": "Patient",
        "id": pid,
        "meta": {"profile": ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient"]},
        "identifier": [{"system": "urn:medimind:mrn", "value": pid}],
        "name": [{"use": "official", "text": p.get("name", ""),
                  "family": p.get("name", "").split()[-1] if p.get("name") else "",
                  "given": [p.get("name", "").split()[0]] if p.get("name") else []}],
        "gender": p.get("gender", "unknown").lower(),
        "birthDate": dob,
        "address": [{"text": p.get("address", ""), "city": city, "state": state, "country": "US"}],
        "telecom": [
            {"system": "phone", "value": p.get("phone", ""), "use": "home"},
            {"system": "email", "value": p.get("email", ""), "use": "home"},
        ],
        "generalPractitioner": [{"display": p.get("doctor", "")}],
        "extension": [{"url": "urn:medimind:department", "valueString": p.get("department", "")}],
    }


def _fhir_observation(patient_id: str, code: str, display: str, value: float, unit: str, date: str) -> dict:
    return {
        "resourceType": "Observation",
        "id": str(uuid.uuid4())[:8],
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category",
                                   "code": "vital-signs", "display": "Vital Signs"}]}],
        "code": {"coding": [{"system": "http://loinc.org", "code": code, "display": display}],
                 "text": display},
        "subject": {"reference": f"Patient/{patient_id}"},
        "effectiveDateTime": date,
        "valueQuantity": {"value": round(float(value), 2), "unit": unit,
                          "system": "http://unitsofmeasure.org", "code": unit},
    }


def _fhir_condition(patient_id: str, diagnosis: str, icd_code: str) -> dict:
    snomed = SNOMED_DIAGNOSES.get(diagnosis, "")
    coding = [{"system": "http://hl7.org/fhir/sid/icd-10", "code": icd_code, "display": diagnosis}]
    if snomed:
        coding.append({"system": "http://snomed.info/sct", "code": snomed, "display": diagnosis})
    return {
        "resourceType": "Condition",
        "id": str(uuid.uuid4())[:8],
        "clinicalStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
                                        "code": "active", "display": "Active"}]},
        "verificationStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status",
                                            "code": "confirmed", "display": "Confirmed"}]},
        "code": {"coding": coding, "text": diagnosis},
        "subject": {"reference": f"Patient/{patient_id}"},
        "onsetDateTime": p.get("admit_date", datetime.now().strftime("%Y-%m-%d")) if (p := {}) or True else "",
        "recordedDate": datetime.now().strftime("%Y-%m-%d"),
    }


def _fhir_medication(patient_id: str, med: dict) -> dict:
    return {
        "resourceType": "MedicationRequest",
        "id": str(uuid.uuid4())[:8],
        "status": med.get("status", "active").lower(),
        "intent": "order",
        "medicationCodeableConcept": {"text": med.get("medication_name", med.get("name", ""))},
        "subject": {"reference": f"Patient/{patient_id}"},
        "dosageInstruction": [{"text": f"{med.get('dosage', '')} — {med.get('frequency', '')}".strip(" —")}],
        "authoredOn": med.get("prescribed_date", med.get("start_date", datetime.now().strftime("%Y-%m-%d"))),
    }


@router.get("/patient/{patient_id}")
def fhir_patient_bundle(patient_id: str):
    patients = dl.patients()
    patient = next((p for p in patients if p.get("id") == patient_id or p.get("patient_id") == patient_id), None)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    pid = patient.get("id", patient.get("patient_id"))

    # Get latest vitals for this patient
    all_vitals = dl.vitals()
    pt_vitals = [v for v in all_vitals if v.get("patient_id") == pid]
    latest_vitals = pt_vitals[-1] if pt_vitals else {}

    # Get medications
    medications = dl.medications()
    pt_meds = [m for m in medications if m.get("patient_id") == pid][:5]

    now = datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ")
    vitals_date = latest_vitals.get("timestamp", now)

    entries = [{"resource": _fhir_patient(patient)}]

    # Observations from latest vitals
    for key, (loinc_code, display, unit) in LOINC.items():
        val = latest_vitals.get(key)
        if val is not None:
            entries.append({"resource": _fhir_observation(pid, loinc_code, display, val, unit, vitals_date)})

    # Condition from diagnosis
    if patient.get("diagnosis"):
        icd = patient.get("icd_code", "")
        diag = patient.get("diagnosis", "")
        snomed = SNOMED_DIAGNOSES.get(diag, "")
        coding = [{"system": "http://hl7.org/fhir/sid/icd-10", "code": icd, "display": diag}]
        if snomed:
            coding.append({"system": "http://snomed.info/sct", "code": snomed, "display": diag})
        entries.append({"resource": {
            "resourceType": "Condition",
            "id": str(uuid.uuid4())[:8],
            "clinicalStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active"}]},
            "verificationStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status", "code": "confirmed"}]},
            "code": {"coding": coding, "text": diag},
            "subject": {"reference": f"Patient/{pid}"},
            "recordedDate": patient.get("admit_date", now[:10]),
        }})

    # Medications
    for med in pt_meds:
        entries.append({"resource": _fhir_medication(pid, med)})

    return {
        "resourceType": "Bundle",
        "id": str(uuid.uuid4()),
        "type": "collection",
        "timestamp": now,
        "meta": {"profile": ["http://hl7.org/fhir/R4/bundle.html"]},
        "total": len(entries),
        "entry": entries,
    }


@router.get("/search")
def fhir_search(name: str = "", diagnosis: str = "", limit: int = 10):
    patients = dl.patients()
    if name:
        patients = [p for p in patients if name.lower() in p.get("name", "").lower()]
    if diagnosis:
        patients = [p for p in patients if diagnosis.lower() in p.get("diagnosis", "").lower()]
    return {
        "resourceType": "Bundle",
        "type": "searchset",
        "total": len(patients[:limit]),
        "entry": [{"resource": _fhir_patient(p)} for p in patients[:limit]],
    }
