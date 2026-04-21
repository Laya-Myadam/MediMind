import axios from 'axios'

const api = axios.create({
  baseURL: 'https://healthcare-backend-77088496598.us-central1.run.app',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const login = (email: string, password: string) =>
  api.post('/api/auth/login', { email, password })
export const getDemoCredentials = () => api.get('/api/auth/demo-credentials')

// Analytics / Overview
export const getOverview = () => api.get('/api/analytics/overview')
export const getAdmissionTrends = () => api.get('/api/analytics/trends/admissions')
export const getDepartmentLoad = () => api.get('/api/analytics/trends/departments')
export const getStaffUtilization = () => api.get('/api/analytics/staff-utilization')

// Patients
export const getPatients = (params?: Record<string, string | number>) =>
  api.get('/api/patients/', { params })
export const getPatient = (id: string) => api.get(`/api/patients/${id}`)
export const getPatientStats = () => api.get('/api/patients/stats')
export const getDepartments = () => api.get('/api/patients/departments/list')

// Vitals
export const getPatientVitals = (id: string) => api.get(`/api/vitals/${id}`)
export const getLiveICUVitals = () => api.get('/api/vitals/live/icu')
export const getVitalsSummary = () => api.get('/api/vitals/summary/all')

// Lab
export const getLabs = (params?: Record<string, string | boolean>) =>
  api.get('/api/lab/', { params })
export const getLabStats = () => api.get('/api/lab/stats')
export const interpretLab = (payload: object) => api.post('/api/lab/interpret', payload)

// Medications / Pharmacy
export const getMedications = (params?: Record<string, string>) =>
  api.get('/api/medications/', { params })
export const getMedicationStats = () => api.get('/api/medications/stats')
export const checkDrugInteraction = (drugs: string[]) =>
  api.post('/api/medications/check-interaction', { drugs })
export const getInventory = () => api.get('/api/medications/inventory')
export const getPharmacyStats = () => api.get('/api/pharmacy/stats')
export const getDosageRecommendation = (payload: object) =>
  api.post('/api/pharmacy/dosage-recommendation', payload)

// Imaging
export const getImaging = (params?: Record<string, string | boolean>) =>
  api.get('/api/imaging/', { params })
export const getImagingStats = () => api.get('/api/imaging/stats')
export const analyzeImage = (formData: FormData) =>
  api.post('/api/imaging/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
export const zeroShotClassify = (payload: object) =>
  api.post('/api/imaging/zero-shot-classify', payload)

// Emergency
export const getERVisits = (params?: Record<string, string | number>) =>
  api.get('/api/emergency/visits', { params })
export const getERStats = () => api.get('/api/emergency/stats')
export const getBedStatus = () => api.get('/api/emergency/beds')
export const triageScore = (payload: object) =>
  api.post('/api/emergency/triage-score', payload)

// ICU
export const getICUPatients = () => api.get('/api/icu/patients')
export const getICUStats = () => api.get('/api/icu/stats')
export const getICUTrends = (patientId: string) =>
  api.get(`/api/icu/trends/${patientId}`)
export const checkDeterioration = (payload: object) =>
  api.post('/api/icu/deterioration-alert', payload)

// Billing
export const getBills = (params?: Record<string, string>) =>
  api.get('/api/billing/', { params })
export const getBillingStats = () => api.get('/api/billing/stats')
export const getRevenueTrend = () => api.get('/api/billing/revenue-trend')

// Population
export const getPopulationOverview = () => api.get('/api/population/overview')
export const getDiseaseTrends = () => api.get('/api/population/disease-trends')
export const getRiskStratification = () => api.get('/api/population/risk-stratification')
export const detectOutbreak = (payload: object) =>
  api.post('/api/population/outbreak-detect', payload)

// Clinical Decision Support
export const symptomCheck = (payload: object) => api.post('/api/clinical/symptom-check', payload)
export const summarizeNotes = (payload: object) =>
  api.post('/api/clinical/summarize-notes', payload)
export const riskStratify = (payload: object) =>
  api.post('/api/clinical/risk-stratify', payload)
export const suggestICD = (payload: object) =>
  api.post('/api/clinical/icd-suggest', payload)
export const getTreatmentPlan = (payload: object) =>
  api.post('/api/clinical/treatment-plan', payload)
export const getClinicalStats = () => api.get('/api/clinical/stats')

// Staff
export const getStaff = (params?: Record<string, string | boolean>) =>
  api.get('/api/staff/', { params })
export const getStaffStats = () => api.get('/api/staff/stats')
