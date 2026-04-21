# HealthAI Dashboard

A full-stack healthcare AI dashboard built with FastAPI, React, and Groq LLM. Features real-time clinical decision support, AI-powered diagnostics, emergency triage, ICU monitoring, medical imaging analysis, and hospital operations management — all backed by realistic mock patient data.

---

## Features

### AI-Powered Clinical Tools (Groq LLaMA 3.3 70B)
- **Symptom Checker & Differential Diagnosis** — enter symptoms, age, gender, history; get structured primary diagnosis, differentials with probability, red flags, and recommended tests
- **ICD-10 Code Suggestion** — describe a clinical condition, get matching ICD-10 codes
- **Lab Result Interpretation** — AI explains what abnormal lab values mean clinically
- **Drug Interaction Checker** — enter multiple drugs, get interaction analysis
- **Clinical Notes Summarizer** — paste SOAP notes or discharge summaries, get structured AI summary
- **Patient Risk Stratification** — 30-day mortality, readmission, sepsis, fall risk scoring
- **AI Treatment Plan Generator** — diagnosis + patient profile → comprehensive treatment plan
- **AI Triage Scoring (ESI)** — vitals + symptoms → Emergency Severity Index level with rationale
- **ICU Deterioration Assessment** — NEWS2-based AI alert with concerns and interventions
- **Medical Imaging Analysis (CV Vision)** — upload X-ray/MRI/CT, Groq LLaVA analyzes findings

### Clinical Modules
| Module | Description |
|---|---|
| Dashboard | KPIs, patient census, revenue, alerts, vitals trend |
| Patient Management | 500-patient list with search/filter, full detail view |
| Emergency Department | Triage distribution, bed occupancy, chief complaints, ER visit table |
| ICU Monitoring | Live vitals, NEWS2 scores, 24h trend charts, sepsis risk |
| Lab Results | Lab orders, abnormal flagging, result interpretation |
| Medical Imaging | Upload + AI analysis, imaging history |
| Pharmacy | Inventory, dispensing queue, low-stock alerts |
| Billing | Claims, revenue metrics, payer breakdown |
| Analytics | Admissions trend, LOS, readmissions, department performance |
| Population Health | Risk distribution, outbreak detection, chronic disease management |
| Clinical Decision Support | Notes summarizer, risk stratification, treatment planning |
| Staff Management | Staff list, utilization, department assignments |

---

## Tech Stack

### Backend
- **Python 3.11** + **FastAPI** — REST API with 14 routers
- **Groq SDK** — LLaMA 3.3 70B (`llama-3.3-70b-versatile`) for all text AI, LLaVA for vision
- **Uvicorn** — ASGI server
- **Pydantic v2** — request/response validation
- **python-dotenv** — environment variable management
- Mock data: 500 patients, 1476 lab records, 2160 ICU vitals records, 13 JSON datasets

### Frontend
- **React 18** + **TypeScript** + **Vite 5**
- **Tailwind CSS** — dark slate theme (slate-950 background, cyan-500 accent)
- **Recharts** — all charts (line, bar, pie, area)
- **Axios** — API client with 30s timeout
- **React Router v6** — client-side routing with auth guard
- **Lucide React** — icons

### Infrastructure
- **Backend** → Google Cloud Run (containerized, auto-scales to zero)
- **Frontend** → Firebase Hosting (static SPA)
- **Secrets** → Google Cloud Secret Manager (Groq API key)
- **Container** → Docker (python:3.11-slim base)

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
│   │   ├── clinical.py       # Notes, risk, treatment plan, ICD, drug check
│   │   └── staff.py          # Staff list + utilization
│   ├── data/
│   │   ├── generate_data.py  # Mock data generator (Faker)
│   │   └── *.json            # 13 generated datasets
│   ├── utils/
│   │   ├── groq_client.py    # Groq API wrapper
│   │   └── data_loader.py    # JSON data loader
│   ├── main.py               # FastAPI app + CORS + router registration
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env                  # GROQ_API_KEY, SECRET_KEY
├── frontend/
│   ├── src/
│   │   ├── pages/            # 14 page components
│   │   ├── components/       # Layout, Sidebar, StatCard, etc.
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
echo GROQ_API_KEY=your_key_here > .env
echo SECRET_KEY=your_secret_here >> .env

# Generate mock data (first time only)
python data/generate_data.py

# Start server
uvicorn main:app --reload --port 8000
```

API docs available at http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:5173

**Login credentials:** any username + any password (mock auth)

---

## Environment Variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | Groq API key for LLM inference |
| `SECRET_KEY` | JWT signing secret |

---

## Deployment (Google Cloud)

### Backend → Cloud Run

```bash
# Authenticate
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Enable APIs
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com

# Store Groq key as secret
gcloud secrets create GROQ_API_KEY --data-file=groq_key.txt

# Grant Cloud Run access to secret
gcloud secrets add-iam-policy-binding GROQ_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

# Deploy
cd backend
gcloud run deploy healthcare-backend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-secrets="GROQ_API_KEY=GROQ_API_KEY:latest" \
  --set-env-vars="SECRET_KEY=your_secret_here"
```

### Frontend → Firebase Hosting

```bash
# Update baseURL in frontend/src/utils/api.ts to your Cloud Run URL
# then:
cd frontend
npm run build
firebase init hosting   # public dir: dist, SPA: yes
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
| GET | `/api/lab/results` | Lab results |
| GET | `/api/emergency/stats` | ER statistics |
| GET | `/api/emergency/visits` | Recent ER visits |
| GET | `/api/icu/patients` | ICU patient list with vitals |
| POST | `/api/icu/deterioration-check` | AI deterioration assessment |
| POST | `/api/imaging/analyze` | Upload image + Groq vision analysis |
| POST | `/api/clinical/symptom-check` | AI symptom checker |
| POST | `/api/clinical/summarize-notes` | AI notes summarizer |
| POST | `/api/clinical/risk-stratify` | AI risk stratification |
| POST | `/api/clinical/icd-suggest` | ICD-10 code suggestion |
| POST | `/api/clinical/drug-interaction` | Drug interaction checker |
| POST | `/api/clinical/treatment-plan` | AI treatment plan |
| POST | `/api/emergency/triage-score` | AI ESI triage scoring |
| GET | `/api/analytics/overview` | Hospital analytics |
| GET | `/api/population/health-overview` | Population health metrics |
| GET | `/api/billing/claims` | Billing claims |
| GET | `/api/pharmacy/inventory` | Pharmacy inventory |
| GET | `/api/staff` | Staff list |

Full interactive docs: `https://your-cloud-run-url/docs`

---

## Notes

- All patient data is synthetically generated using the Faker library — no real PHI
- Groq API free tier is sufficient for development and demos
- Cloud Run scales to zero when idle, keeping costs near zero for demo usage
