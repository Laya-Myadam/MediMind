"""
Generates all dummy healthcare data and seeds the SQLite database.
Run once: python data/generate_data.py
"""
import json, random, os
from datetime import datetime, timedelta
from faker import Faker
import numpy as np

fake = Faker()
rng = np.random.default_rng(42)

DEPARTMENTS = ["Cardiology","Neurology","Orthopedics","Oncology","Pediatrics",
               "Emergency","ICU","Radiology","General Medicine","Psychiatry"]
BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"]
DIAGNOSES = ["Hypertension","Type 2 Diabetes","Pneumonia","Fracture","COVID-19",
             "Appendicitis","Myocardial Infarction","Stroke","COPD","Sepsis",
             "Anemia","UTI","Asthma","Migraine","Kidney Stones"]
MEDICATIONS = ["Metformin 500mg","Lisinopril 10mg","Atorvastatin 20mg","Amoxicillin 500mg",
               "Paracetamol 500mg","Ibuprofen 400mg","Omeprazole 20mg","Aspirin 81mg",
               "Amlodipine 5mg","Furosemide 40mg","Insulin Glargine","Warfarin 5mg"]
LAB_TESTS = ["CBC","LFT","RFT","Blood Glucose","Lipid Profile","Thyroid Panel",
             "Urinalysis","HbA1c","Troponin","D-Dimer","Serum Electrolytes","CRP"]
IMAGING_TYPES = ["X-Ray Chest","MRI Brain","CT Abdomen","ECG","Retinal Scan","Skin Lesion","Ultrasound Abdomen"]
STAFF_ROLES = ["Doctor","Nurse","Radiologist","Lab Technician","Admin","Pharmacist"]
ICD_CODES = {"Hypertension":"I10","Type 2 Diabetes":"E11","Pneumonia":"J18.9",
             "Fracture":"S72.0","COVID-19":"U07.1","Appendicitis":"K37",
             "Myocardial Infarction":"I21.9","Stroke":"I63.9","COPD":"J44.1",
             "Sepsis":"A41.9","Anemia":"D64.9","UTI":"N39.0","Asthma":"J45.9",
             "Migraine":"G43.9","Kidney Stones":"N20.0"}


def rand_date(start_days_ago=365, end_days_ago=0):
    start = datetime.now() - timedelta(days=start_days_ago)
    end = datetime.now() - timedelta(days=end_days_ago)
    return start + (end - start) * random.random()


def generate_patients(n=500):
    patients = []
    for i in range(n):
        dob = fake.date_of_birth(minimum_age=1, maximum_age=95)
        age = (datetime.now().date() - dob).days // 365
        diag = random.choice(DIAGNOSES)
        admit_date = rand_date(180, 0)
        discharged = random.random() > 0.25
        patients.append({
            "id": f"P{i+1:04d}",
            "name": fake.name(),
            "dob": str(dob),
            "age": age,
            "gender": random.choice(["Male","Female","Other"]),
            "blood_group": random.choice(BLOOD_GROUPS),
            "phone": fake.phone_number(),
            "email": fake.email(),
            "address": fake.address().replace("\n", ", "),
            "department": random.choice(DEPARTMENTS),
            "doctor": random.choice(["Dr.", "Dr."]) + " " + fake.last_name(),
            "diagnosis": diag,
            "icd_code": ICD_CODES.get(diag, "Z99.9"),
            "admit_date": str(admit_date.date()),
            "discharge_date": str((admit_date + timedelta(days=random.randint(1, 30))).date()) if discharged else None,
            "status": "Discharged" if discharged else random.choice(["Admitted","ICU","ER"]),
            "insurance": random.choice(["BlueCross","Aetna","UnitedHealth","Medicare","Medicaid","Self-Pay"]),
            "allergies": random.sample(["Penicillin","Sulfa","Aspirin","Latex","None"], k=random.randint(1,2)),
            "emergency_contact": fake.name(),
            "emergency_phone": fake.phone_number(),
            "risk_score": round(rng.uniform(0.1, 0.95), 2),
            "readmission_risk": round(rng.uniform(0.05, 0.85), 2),
        })
    return patients


def generate_vitals(patient_ids):
    vitals = []
    for pid in patient_ids:
        for _ in range(random.randint(5, 20)):
            ts = rand_date(30, 0)
            vitals.append({
                "patient_id": pid,
                "timestamp": str(ts),
                "heart_rate": int(rng.normal(78, 12)),
                "systolic_bp": int(rng.normal(120, 15)),
                "diastolic_bp": int(rng.normal(80, 10)),
                "temperature": round(rng.normal(98.6, 0.8), 1),
                "spo2": min(100, int(rng.normal(97, 2))),
                "respiratory_rate": int(rng.normal(16, 3)),
                "weight_kg": round(rng.normal(70, 15), 1),
                "glucose": int(rng.normal(110, 30)),
            })
    return vitals


def generate_lab_results(patient_ids):
    results = []
    for pid in patient_ids:
        for _ in range(random.randint(1, 5)):
            test = random.choice(LAB_TESTS)
            ts = rand_date(90, 0)
            normal = random.random() > 0.3
            results.append({
                "id": fake.uuid4(),
                "patient_id": pid,
                "test_name": test,
                "ordered_date": str(ts.date()),
                "result_date": str((ts + timedelta(hours=random.randint(2, 48))).date()),
                "status": "Completed" if normal or random.random() > 0.1 else "Pending",
                "result_value": round(rng.uniform(0.5, 15.0), 2),
                "unit": random.choice(["mg/dL","g/dL","mmol/L","U/L","cells/µL","%"]),
                "reference_min": round(rng.uniform(0.5, 5.0), 2),
                "reference_max": round(rng.uniform(10.0, 20.0), 2),
                "is_critical": not normal and random.random() > 0.7,
                "technician": fake.name(),
                "notes": fake.sentence() if random.random() > 0.6 else "",
            })
    return results


def generate_medications(patient_ids):
    meds = []
    for pid in patient_ids:
        for _ in range(random.randint(1, 4)):
            start = rand_date(60, 0)
            meds.append({
                "id": fake.uuid4(),
                "patient_id": pid,
                "medication": random.choice(MEDICATIONS),
                "dosage": random.choice(["Once daily","Twice daily","Three times daily","As needed"]),
                "route": random.choice(["Oral","IV","IM","Subcutaneous","Topical"]),
                "start_date": str(start.date()),
                "end_date": str((start + timedelta(days=random.randint(5, 30))).date()),
                "prescribed_by": random.choice(["Dr.", "Dr."]) + " " + fake.last_name(),
                "pharmacy_status": random.choice(["Dispensed","Pending","On Hold"]),
                "refills_remaining": random.randint(0, 5),
                "interactions": random.choice([[], ["Warfarin"], ["Aspirin","NSAIDs"], ["Alcohol"]]),
            })
    return meds


def generate_imaging(patient_ids):
    images = []
    for pid in random.sample(patient_ids, min(200, len(patient_ids))):
        img_type = random.choice(IMAGING_TYPES)
        ts = rand_date(90, 0)
        findings_map = {
            "X-Ray Chest": ["Normal lung fields","Consolidation in right lower lobe","Cardiomegaly noted","Pleural effusion","Pneumothorax suspected"],
            "MRI Brain": ["No acute intracranial abnormality","White matter lesions noted","Mass effect in right temporal lobe","Normal study","Microhemorrhages detected"],
            "CT Abdomen": ["Appendix appears normal","Appendiceal wall thickening","Hepatomegaly","Splenomegaly","Free fluid in peritoneum"],
            "ECG": ["Normal sinus rhythm","ST elevation in leads II III aVF","Atrial fibrillation","Left bundle branch block","Sinus bradycardia"],
            "Retinal Scan": ["No diabetic retinopathy","Mild NPDR","Moderate NPDR","Severe NPDR","PDR with neovascularization"],
            "Skin Lesion": ["Benign nevus","Seborrheic keratosis","Suspicious lesion - biopsy recommended","Melanoma rule out","Basal cell carcinoma suspected"],
            "Ultrasound Abdomen": ["Normal study","Gallstones detected","Renal cyst","Hepatic steatosis","Ascites"],
        }
        ai_confidence_scores = {
            "Normal": round(rng.uniform(0.82, 0.99), 3),
            "Abnormal": round(rng.uniform(0.65, 0.94), 3),
        }
        finding = random.choice(findings_map.get(img_type, ["Normal study"]))
        is_normal = "normal" in finding.lower() or "no " in finding.lower()
        images.append({
            "id": fake.uuid4(),
            "patient_id": pid,
            "imaging_type": img_type,
            "study_date": str(ts.date()),
            "radiologist": random.choice(["Dr.", "Dr."]) + " " + fake.last_name(),
            "findings": finding,
            "impression": "Normal" if is_normal else "Abnormal - Follow up required",
            "ai_prediction": "Normal" if is_normal else random.choice(["Pneumonia","Fracture","Tumor","Arrhythmia","Diabetic Retinopathy","Melanoma","Cholecystitis"]),
            "ai_confidence": ai_confidence_scores["Normal" if is_normal else "Abnormal"],
            "ai_model": random.choice(["ResNet-50","EfficientNet-B4","ViT-Base","CLIP-ViT-L14"]),
            "status": random.choice(["Final","Preliminary","Pending Review"]),
            "urgent": not is_normal and random.random() > 0.7,
        })
    return images


def generate_staff(n=80):
    staff = []
    for i in range(n):
        role = random.choice(STAFF_ROLES)
        staff.append({
            "id": f"S{i+1:03d}",
            "name": fake.name(),
            "role": role,
            "department": random.choice(DEPARTMENTS),
            "email": fake.email(),
            "phone": fake.phone_number(),
            "shift": random.choice(["Morning","Afternoon","Night"]),
            "years_experience": random.randint(1, 30),
            "utilization_pct": round(rng.uniform(0.4, 0.98), 2),
            "on_duty": random.random() > 0.4,
            "specialization": fake.job(),
        })
    return staff


def generate_beds(n=120):
    beds = []
    wards = ["General","ICU","Emergency","Pediatric","Maternity","Surgical","Oncology"]
    for i in range(n):
        occupied = random.random() > 0.35
        beds.append({
            "bed_id": f"B{i+1:03d}",
            "ward": random.choice(wards),
            "floor": random.randint(1, 6),
            "room": f"R{random.randint(100,699)}",
            "status": "Occupied" if occupied else random.choice(["Available","Maintenance","Reserved"]),
            "patient_id": f"P{random.randint(1,500):04d}" if occupied else None,
            "equipment": random.sample(["Ventilator","Monitor","IV Pump","Oxygen","Defibrillator"], k=random.randint(0,3)),
        })
    return beds


def generate_appointments(patient_ids):
    appointments = []
    for _ in range(800):
        appt_date = rand_date(-30, -180)
        appointments.append({
            "id": fake.uuid4(),
            "patient_id": random.choice(patient_ids),
            "doctor": random.choice(["Dr.", "Dr."]) + " " + fake.last_name(),
            "department": random.choice(DEPARTMENTS),
            "date": str(appt_date.date()),
            "time": f"{random.randint(8,17):02d}:{random.choice(['00','15','30','45'])}",
            "type": random.choice(["Consultation","Follow-up","Emergency","Procedure","Teleconsult"]),
            "status": random.choice(["Completed","Scheduled","Cancelled","No-Show"]),
            "notes": fake.sentence() if random.random() > 0.5 else "",
            "duration_min": random.choice([15, 30, 45, 60]),
        })
    return appointments


def generate_billing(patient_ids):
    bills = []
    services = ["Consultation","Lab Tests","Imaging","Surgery","ICU Stay","Medication","Physiotherapy","Emergency Care"]
    for pid in random.sample(patient_ids, 400):
        total = round(rng.uniform(500, 50000), 2)
        insurance_covered = round(total * rng.uniform(0.0, 0.9), 2)
        bills.append({
            "id": fake.uuid4(),
            "patient_id": pid,
            "invoice_date": str(rand_date(90, 0).date()),
            "services": random.sample(services, k=random.randint(1,4)),
            "total_amount": total,
            "insurance_covered": insurance_covered,
            "patient_due": round(total - insurance_covered, 2),
            "status": random.choice(["Paid","Pending","Partially Paid","Denied","In Review"]),
            "insurance_provider": random.choice(["BlueCross","Aetna","UnitedHealth","Medicare","Medicaid"]),
            "claim_number": fake.bothify(text="CLM-####-??##"),
        })
    return bills


def generate_er_visits():
    visits = []
    triage_levels = {1: "Immediate", 2: "Emergent", 3: "Urgent", 4: "Less Urgent", 5: "Non-Urgent"}
    for _ in range(300):
        arrival = rand_date(60, 0)
        triage = random.randint(1, 5)
        wait = int(rng.exponential(scale=30 * triage))
        visits.append({
            "id": fake.uuid4(),
            "patient_name": fake.name(),
            "arrival_time": str(arrival),
            "triage_level": triage,
            "triage_label": triage_levels[triage],
            "chief_complaint": random.choice(["Chest Pain","Shortness of Breath","Abdominal Pain","Trauma","Fever","Altered Consciousness","Laceration","Fracture","Headache","Seizure"]),
            "wait_time_min": min(wait, 360),
            "disposition": random.choice(["Admitted","Discharged","Transferred","Left AMA","Expired"]),
            "attending_physician": random.choice(["Dr.", "Dr."]) + " " + fake.last_name(),
            "department_assigned": random.choice(DEPARTMENTS),
        })
    return visits


def generate_icu_monitoring():
    records = []
    icu_patients = [f"P{random.randint(1,500):04d}" for _ in range(30)]
    for pid in icu_patients:
        for hour in range(72):
            ts = datetime.now() - timedelta(hours=72 - hour)
            records.append({
                "patient_id": pid,
                "timestamp": str(ts),
                "heart_rate": int(rng.normal(85, 18)),
                "systolic_bp": int(rng.normal(110, 20)),
                "diastolic_bp": int(rng.normal(70, 12)),
                "spo2": min(100, int(rng.normal(95, 3))),
                "temperature": round(rng.normal(99.1, 1.2), 1),
                "respiratory_rate": int(rng.normal(18, 5)),
                "etco2": int(rng.normal(38, 5)),
                "map": int(rng.normal(75, 12)),
                "cvp": int(rng.normal(8, 3)),
                "news2_score": random.randint(0, 12),
                "sepsis_risk": round(rng.uniform(0.05, 0.85), 3),
                "ventilator": random.random() > 0.6,
                "fio2": round(rng.uniform(0.21, 1.0), 2),
                "peep": random.randint(0, 15),
            })
    return records


def generate_inventory():
    inventory = []
    items = [
        ("Surgical Gloves (Box)","PPE",100),("N95 Masks","PPE",200),
        ("Syringes 5ml","Supplies",500),("IV Bags 500ml","Fluids",300),
        ("Paracetamol 500mg","Medication",1000),("Metformin 500mg","Medication",800),
        ("Bandages","Wound Care",400),("Glucometer","Equipment",50),
        ("Blood Pressure Cuff","Equipment",30),("Pulse Oximeter","Equipment",60),
        ("Hand Sanitizer","Hygiene",150),("Surgical Masks","PPE",600),
    ]
    for name, cat, qty in items:
        current = random.randint(int(qty * 0.1), qty)
        inventory.append({
            "id": fake.uuid4(),
            "item_name": name,
            "category": cat,
            "quantity_in_stock": current,
            "reorder_level": int(qty * 0.2),
            "max_capacity": qty,
            "unit_cost": round(rng.uniform(0.5, 500.0), 2),
            "expiry_date": str((datetime.now() + timedelta(days=random.randint(30, 730))).date()),
            "supplier": fake.company(),
            "last_restocked": str(rand_date(30, 0).date()),
            "low_stock": current < int(qty * 0.2),
        })
    return inventory


def generate_population_data():
    diseases = {}
    months = [(datetime.now() - timedelta(days=30*i)).strftime("%Y-%m") for i in range(12, 0, -1)]
    for disease in DIAGNOSES[:8]:
        diseases[disease] = {
            "monthly_cases": [int(rng.poisson(random.randint(10, 80))) for _ in months],
            "total_cases": 0,
            "avg_age": round(rng.uniform(25, 75), 1),
            "mortality_rate": round(rng.uniform(0.01, 0.15), 3),
            "readmission_rate": round(rng.uniform(0.05, 0.30), 3),
        }
        diseases[disease]["total_cases"] = sum(diseases[disease]["monthly_cases"])
    return {"months": months, "diseases": diseases}


if __name__ == "__main__":
    print("Generating healthcare dummy data...")
    out = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else os.path.join(os.getcwd(), "data")
    # fallback for direct run
    os.makedirs(out, exist_ok=True)

    patients = generate_patients(500)
    pids = [p["id"] for p in patients]

    datasets = {
        "patients": patients,
        "vitals": generate_vitals(pids[:100]),
        "lab_results": generate_lab_results(pids),
        "medications": generate_medications(pids),
        "imaging": generate_imaging(pids),
        "staff": generate_staff(80),
        "beds": generate_beds(120),
        "appointments": generate_appointments(pids),
        "billing": generate_billing(pids),
        "er_visits": generate_er_visits(),
        "icu_monitoring": generate_icu_monitoring(),
        "inventory": generate_inventory(),
        "population": generate_population_data(),
    }

    for name, data in datasets.items():
        path = f"{out}/{name}.json"
        with open(path, "w") as f:
            json.dump(data, f, indent=2, default=str)
        count = len(data) if isinstance(data, list) else "complex"
        print(f"  OK {name}.json - {count} records")

    print("\nAll data generated successfully!")
