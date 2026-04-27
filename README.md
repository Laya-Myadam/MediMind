# MediMind — AI Healthcare Intelligence Platform

A full-stack healthcare AI platform built with FastAPI, React, and Groq LLM. Features real-time clinical decision support, AI-powered diagnostics, emergency triage, ICU monitoring, medical imaging analysis, mental health assessments, HIPAA compliance tooling, and HL7 FHIR R4 EHR data — all backed by realistic mock patient data.

**Live Demo:** https://healthcare-dash-2026.web.app

---

## Features

### AI-Powered Clinical Tools (Groq LLaMA 3.3 70B)
- **Symptom Checker & Differential Diagnosis** — structured primary diagnosis, differentials with probability, red flags, recommended tests
- **ICD-10 Code Suggestion** — describe a condition, get matching ICD-10 codes
- **Lab Result Interpretation** — AI explains abnormal lab values clinically
- **Drug Interaction Checker** — multi-drug interaction analysis
- **Clinical Notes Summarizer** — SOAP notes / discharge summaries → structured AI summary
- **Document Summarizer** — upload PDF, DOCX, or TXT medical documents for AI analysis
- **Patient Risk Stratification** — 30-day mortality, readmission, sepsis, fall risk scoring
- **AI Treatment Plan Generator** — diagnosis + patient profile → comprehensive treatment plan
- **AI Triage Scoring (ESI)** — vitals + symptoms → Emergency Severity Index with rationale
- **ICU Deterioration Assessment** — NEWS2-based AI alert with concerns and interventions
- **Medical Imaging Analysis (CV Vision)** — upload X-ray/MRI/CT, Groq LLaVA analyzes findings
- **MediMind AI Chatbot** — conversational clinical assistant with full conversation history
- **PHI De-identification** — AI strips all 18 HIPAA PHI identifiers from clinical text

### Clinician Burnout & Workforce Retention
- **Predictive Burnout Risk Scoring** — 0–100 score per clinician using shift hours, overtime, PTO patterns, department risk weighting (ED/ICU highest)
- **Over-Performer Detection** — flags clinicians with high output + zero PTO + positive self-report, identifying masking behavior before it escalates
- **Wearable Biometric Tracking** — HRV, resting heart rate, sleep hours with 7-day trend charts per clinician
- **Department Burnout Heatmap** — system-level risk distribution across all departments with critical headcounts
- **AI Intervention Engine** — urgency-rated personalized recommendations: scheduling changes, retention actions, and over-performer-specific insights

### Mental Health & Wellness
- **PHQ-9 Depression Screening** — scored with AI interpretation, crisis flag on Q9
- **GAD-7 Anxiety Screening** — scored with AI interpretation and coping strategies
- **Crisis Risk Screening (C-SSRS)** — structured crisis assessment with risk level, protective/risk factors
- **Mood & Wellness Tracker** — daily mood/energy/anxiety/sleep logging with trend charts
- **AI Journaling with Sentiment Analysis** — emotional tone detection, themes, crisis flagging
- **Personalized Mindfulness Programs** — 7-day AI-generated wellness plans
- **Caregiver Support & Burnout Assessment** — burnout scoring, stressors, resources

### HIPAA Compliance & EHR
- **Audit Log Dashboard** — every API access logged with user, resource, PHI flag, status
- **HIPAA Controls Checklist** — 15 controls across 5 categories with compliance score
- **HL7 FHIR R4 Viewer** — patient data as FHIR Bundle with LOINC observations, SNOMED conditions, MedicationRequests

### Clinical Modules
| Module | Description |
|---|---|
| Dashboard | KPIs, patient census, revenue, alerts, vitals trend |
| Patient Management | 500-patient list with search/filter, full detail view |
| Emergency Department | Triage distribution, bed occupancy, chief complaints, AI ESI scoring |
| ICU Monitoring | Live vitals, NEWS2 scores, 24h trend charts, sepsis risk, AI deterioration |
| Lab & Pathology | Lab orders, abnormal flagging, AI interpretation |
| Medical Imaging | Upload + Groq LLaVA analysis, imaging history |
| Pharmacy | Inventory, dispensing queue, low-stock alerts |
| Billing | Claims, revenue metrics, payer breakdown |
| Analytics | Admissions trend, LOS, readmissions, department performance |
| Population Health | Risk distribution, outbreak detection, chronic disease management |
| Clinical AI | Notes summarizer, risk stratification, treatment planning |
| Staff Management | Staff list, utilization, department assignments |
| AI Chatbot | Conversational clinical assistant with suggested questions |
| Document Summarizer | PDF/DOCX/TXT upload + structured AI summary |
| Mental Health | PHQ-9, GAD-7, crisis screening, mood tracker |
| Wellness Hub | AI journaling, mindfulness programs, caregiver support |
| HIPAA Compliance | Audit logs, PHI de-identification, controls checklist |
| FHIR Viewer | HL7 FHIR R4 patient bundles with tree/raw JSON view |
| Workforce Burnout | Clinician burnout risk scores, over-performer detection, wearable biometrics, AI interventions |

---

## Tech Stack

### Backend
- **Python 3.11** + **FastAPI** — REST API with 19 routers
- **Groq SDK** — LLaMA 3.3 70B (`llama-3.3-70b-versatile`) for all text AI, LLaVA for vision
- **pypdf + python-docx** — PDF and DOCX text extraction for document summarizer
- **Uvicorn** — ASGI server
- **Pydantic v2** — request/response validation
- Mock data: 500 patients, 1476 lab records, 2160 ICU vitals records, 13 JSON datasets

### Frontend
- **React 18** + **TypeScript** + **Vite 5**
- **Tailwind CSS** — dark slate theme (slate-950 background, cyan-500 accent)
- **Recharts** — all charts (line, bar, pie, area)
- **Axios** — API client with 30s timeout
- **React Router v6** — client-side routing with auth guard
- **Lucide React** — icons

### Infrastructure
- **Backend** → Google Cloud Run (`healthcare-backend-77088496598.us-central1.run.app`)
- **Frontend** → Firebase Hosting (`healthcare-dash-2026.web.app`)
- **Secrets** → Google Cloud Secret Manager (Groq API key)
- **Container** → Docker (python:3.11-slim base)
- **Project** → GCP `healthcare-dash-2026`

---

## Project Structure

```
healthcare-dashboard/
├── backend/
│   ├── api/
│   │   ├── auth.py           # JWT login
│   │   ├── patients.py       # Patient CRUD + search
│   │   ├── vitals.py         # Vitals history
│   │   ├── lab.py            # Lab orders + results
│   │   ├── medications.py    # Medication management
│   │   ├── imaging.py        # Image upload + Groq vision
│   │   ├── emergency.py      # ER stats, visits, bed status, AI triage
│   │   ├── icu.py            # ICU patients, trends, AI deterioration
│   │   ├── pharmacy.py       # Inventory + dispensing
│   │   ├── billing.py        # Claims + revenue
│   │   ├── analytics.py      # Hospital analytics
│   │   ├── population.py     # Population health + outbreak detection
│   │   ├── clinical.py       # Notes, risk, treatment plan, ICD, drug check, doc summarizer
│   │   ├── staff.py          # Staff list + utilization
│   │   ├── chatbot.py        # Conversational AI with medical system prompt
│   │   ├── mental_health.py  # PHQ-9, GAD-7, crisis assessment, mood insights
│   │   ├── compliance.py     # Audit logs, PHI de-identification, HIPAA status
│   │   ├── fhir.py           # HL7 FHIR R4 patient bundles
│   │   ├── wellness.py       # Journaling, mindfulness plans, caregiver support
│   │   └── workforce.py      # Clinician burnout scoring, wearable data, AI interventions
│   ├── data/
│   │   ├── generate_data.py  # Mock data generator (Faker)
│   │   └── *.json            # 13 generated datasets
│   ├── utils/
│   │   ├── groq_client.py    # Groq API wrapper
│   │   └── data_loader.py    # JSON data loader
│   ├── main.py               # FastAPI app + CORS + audit middleware + router registration
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env                  # GROQ_API_KEY, SECRET_KEY (local only)
├── frontend/
│   ├── src/
│   │   ├── pages/            # 19 page components
│   │   ├── components/       # Layout, Sidebar, StatCard, LoadingSpinner
│   │   ├── hooks/
│   │   │   └── useApi.ts     # Generic data fetching hook
│   │   └── utils/
│   │       └── api.ts        # Axios client + all API functions
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
└── README.md
```

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+
- Groq API key — get one free at https://console.groq.com/keys

### Backend

```bash
cd backend
pip install -r requirements.txt

# Create .env file
GROQ_API_KEY=your_key_here
SECRET_KEY=your_secret_here

# Generate mock data (first time only)
python data/generate_data.py

# Start server
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:3000

**Login:** any username + any password (mock auth)

---

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `GROQ_API_KEY` | Backend `.env` / GCP Secret Manager | Groq API key for LLM inference |
| `SECRET_KEY` | Backend `.env` / Cloud Run env var | JWT signing secret |

---

## Deployment (Google Cloud)

### Backend → Cloud Run

```powershell
gcloud auth login
gcloud config set project healthcare-dash-2026

# Enable APIs
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com

# Store Groq key
gcloud secrets create GROQ_API_KEY --data-file=groq_key.txt

# Grant access
gcloud secrets add-iam-policy-binding GROQ_API_KEY `
  --member="serviceAccount:77088496598-compute@developer.gserviceaccount.com" `
  --role="roles/secretmanager.secretAccessor"

# Deploy
cd backend
gcloud run deploy healthcare-backend --source . --region us-central1 --allow-unauthenticated --port 8080 --set-secrets="GROQ_API_KEY=GROQ_API_KEY:latest" --set-env-vars="SECRET_KEY=healthcare_dashboard_secret_key_2024" --project healthcare-dash-2026
```

### Frontend → Firebase Hosting

```powershell
cd frontend
npm run build
firebase deploy --only hosting
```

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/patients` | List patients (search, filter, paginate) |
| GET | `/api/patients/{id}` | Patient detail |
| GET | `/api/vitals/{patient_id}` | Vitals history |
| GET | `/api/lab/` | Lab results |
| GET | `/api/emergency/stats` | ER statistics |
| GET | `/api/emergency/visits` | Recent ER visits |
| GET | `/api/icu/patients` | ICU patient list with vitals |
| POST | `/api/icu/deterioration-alert` | AI deterioration assessment |
| POST | `/api/imaging/analyze` | Upload image + Groq vision analysis |
| POST | `/api/clinical/symptom-check` | AI symptom checker |
| POST | `/api/clinical/summarize-notes` | AI notes summarizer |
| POST | `/api/clinical/summarize-document` | AI document summarizer (PDF/DOCX/TXT) |
| POST | `/api/clinical/extract-text` | Extract text from PDF/DOCX file |
| POST | `/api/clinical/risk-stratify` | AI risk stratification |
| POST | `/api/clinical/icd-suggest` | ICD-10 code suggestion |
| POST | `/api/clinical/treatment-plan` | AI treatment plan |
| POST | `/api/emergency/triage-score` | AI ESI triage scoring |
| POST | `/api/chatbot/chat` | Conversational AI chatbot |
| POST | `/api/mental-health/phq9` | PHQ-9 depression scoring |
| POST | `/api/mental-health/gad7` | GAD-7 anxiety scoring |
| POST | `/api/mental-health/crisis-assess` | Crisis risk assessment |
| POST | `/api/mental-health/mood-insights` | AI mood pattern analysis |
| GET | `/api/compliance/audit-logs` | HIPAA audit trail |
| GET | `/api/compliance/hipaa-status` | HIPAA controls status |
| POST | `/api/compliance/deidentify` | PHI de-identification |
| GET | `/api/fhir/patient/{id}` | FHIR R4 patient bundle |
| GET | `/api/fhir/search` | FHIR patient search |
| POST | `/api/wellness/journal-analyze` | AI journal sentiment analysis |
| POST | `/api/wellness/mindfulness-plan` | Personalized mindfulness program |
| POST | `/api/wellness/caregiver-assess` | Caregiver burnout assessment |
| GET | `/api/analytics/overview` | Hospital analytics |
| GET | `/api/population/overview` | Population health metrics |
| GET | `/api/billing/` | Billing claims |
| GET | `/api/pharmacy/stats` | Pharmacy stats |
| GET | `/api/staff/` | Staff list |
| GET | `/api/workforce/overview` | Department burnout heatmap + KPIs |
| GET | `/api/workforce/staff-risk` | All clinicians with burnout scores + flags |
| GET | `/api/workforce/wearable/{id}` | Wearable biometric trends per clinician |
| POST | `/api/workforce/burnout-assess` | AI intervention assessment for a clinician |

Full interactive docs: https://healthcare-backend-77088496598.us-central1.run.app/docs

---

## Notes

- All patient data is synthetically generated using the Faker library — no real PHI
- Groq API free tier is sufficient for development and demos
- Cloud Run scales to zero when idle — costs near zero for demo usage
- Mood tracker and journal entries are stored in browser localStorage
- Audit logs are in-memory and reset on backend restart (use a database for production)
