import io
from fastapi import APIRouter, UploadFile, File, HTTPException
from utils import data_loader as dl
from utils.groq_client import chat

router = APIRouter()


@router.post("/symptom-check")
def symptom_check(payload: dict):
    symptoms = payload.get("symptoms", "")
    age = payload.get("age", "adult")
    gender = payload.get("gender", "unknown")
    history = payload.get("history", "")
    system = "You are an expert clinical diagnostician. Provide thorough differential diagnoses."
    user = (
        f"Patient: {age}-year-old {gender}\n"
        f"Symptoms: {symptoms}\n"
        f"Medical history: {history or 'None reported'}\n\n"
        f"Provide a differential diagnosis. Return JSON:\n"
        f"{{\"primary_diagnosis\": \"<most likely>\", "
        f"\"differentials\": [{{\"diagnosis\": \"<name>\", \"probability\": \"<High|Medium|Low>\", \"rationale\": \"<1 sentence>\"}}], "
        f"\"red_flags\": [\"<flag>\"], "
        f"\"recommended_tests\": [\"<test>\"], "
        f"\"urgency\": \"<Emergency|Urgent|Routine>\"}}"
    )
    return {"result": chat(system, user, max_tokens=600)}


@router.post("/summarize-notes")
def summarize_notes(payload: dict):
    notes = payload.get("notes", "")
    system = "You are a clinical documentation specialist. Summarize clinical notes concisely."
    user = (
        f"Clinical Notes:\n{notes}\n\n"
        f"Provide: 1) Summary (2-3 sentences), 2) Key diagnoses, "
        f"3) Active medications, 4) Pending actions, 5) Risk factors."
    )
    return {"summary": chat(system, user, max_tokens=500)}


@router.post("/risk-stratify")
def risk_stratify(payload: dict):
    patient_data = payload.get("patient_data", {})
    system = "You are a clinical risk stratification AI. Assess patient risk scores."
    user = (
        f"Patient Data:\n{patient_data}\n\n"
        f"Return JSON with risk scores:\n"
        f"{{\"mortality_30day\": <0-100>, \"fall_risk\": \"<Low|Medium|High>\", "
        f"\"pressure_ulcer_risk\": \"<Low|Medium|High>\", "
        f"\"readmission_risk\": <0-100>, "
        f"\"sepsis_risk\": <0-100>, "
        f"\"recommendations\": [\"<action>\"]}}"
    )
    return {"stratification": chat(system, user, max_tokens=400)}


@router.post("/icd-suggest")
def icd_suggest(payload: dict):
    description = payload.get("description", "")
    system = "You are a medical coding specialist. Suggest accurate ICD-10 codes."
    user = (
        f"Clinical description: {description}\n"
        f"Return JSON: {{\"primary_code\": \"<ICD-10>\", \"description\": \"<name>\", "
        f"\"additional_codes\": [{{\"code\": \"<ICD-10>\", \"description\": \"<name>\"}}]}}"
    )
    return {"codes": chat(system, user, max_tokens=300)}


@router.post("/treatment-plan")
def treatment_plan(payload: dict):
    diagnosis = payload.get("diagnosis", "")
    patient_profile = payload.get("patient_profile", {})
    system = "You are an evidence-based medicine specialist. Create comprehensive treatment plans."
    user = (
        f"Diagnosis: {diagnosis}\nPatient Profile: {patient_profile}\n"
        f"Provide: 1) Immediate interventions, 2) Medications (with dosing), "
        f"3) Monitoring parameters, 4) Follow-up schedule, 5) Patient education points."
    )
    return {"plan": chat(system, user, max_tokens=600)}


@router.post("/extract-text")
async def extract_text(file: UploadFile = File(...)):
    filename = file.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    raw = await file.read()

    if ext == "txt":
        try:
            return {"text": raw.decode("utf-8")}
        except Exception:
            return {"text": raw.decode("latin-1")}

    elif ext == "pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(raw))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            if not text.strip():
                raise HTTPException(status_code=422, detail="Could not extract text from PDF. It may be scanned/image-based.")
            return {"text": text}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=422, detail=f"PDF parse error: {str(e)}")

    elif ext in ("docx",):
        try:
            from docx import Document
            doc = Document(io.BytesIO(raw))
            text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            return {"text": text}
        except Exception as e:
            raise HTTPException(status_code=422, detail=f"DOCX parse error: {str(e)}")

    elif ext == "doc":
        raise HTTPException(status_code=422, detail="Legacy .doc format is not supported. Please save as .docx and re-upload.")

    else:
        raise HTTPException(status_code=422, detail=f"Unsupported file type: .{ext}. Use PDF, DOCX, or TXT.")


@router.post("/summarize-document")
def summarize_document(payload: dict):
    content = payload.get("content", "")
    doc_type = payload.get("doc_type", "medical document")
    system = "You are a medical document analysis specialist. Extract and structure key clinical information from documents."
    user = (
        f"Document Type: {doc_type}\n\nDocument Content:\n{content}\n\n"
        f"Analyze this document and provide a structured summary with:\n"
        f"1) Document Overview (2-3 sentences)\n"
        f"2) Key Findings / Diagnoses\n"
        f"3) Medications Mentioned\n"
        f"4) Lab Values / Test Results (if any)\n"
        f"5) Procedures / Interventions\n"
        f"6) Follow-up Actions / Recommendations\n"
        f"7) Critical Alerts (anything requiring immediate attention)\n\n"
        f"Be concise and use bullet points. Flag any abnormal values or urgent concerns."
    )
    return {"summary": chat(system, user, max_tokens=800)}


@router.get("/stats")
def clinical_stats():
    patients = dl.patients()
    high_risk = [p for p in patients if p["risk_score"] > 0.7]
    return {
        "total_patients": len(patients),
        "high_risk_count": len(high_risk),
        "avg_risk_score": round(sum(p["risk_score"] for p in patients) / len(patients), 3),
        "high_readmission_risk": len([p for p in patients if p["readmission_risk"] > 0.6]),
        "diagnoses_breakdown": _count_field(patients, "diagnosis"),
    }


def _count_field(data, field):
    counts = {}
    for d in data:
        v = d.get(field, "Unknown")
        counts[v] = counts.get(v, 0) + 1
    return dict(sorted(counts.items(), key=lambda x: x[1], reverse=True)[:10])
