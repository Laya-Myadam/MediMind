import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import PatientList from './pages/patient/PatientList'
import PatientDetail from './pages/patient/PatientDetail'
import Imaging from './pages/imaging/Imaging'
import Diagnostics from './pages/diagnostics/Diagnostics'
import Emergency from './pages/emergency/Emergency'
import ICU from './pages/icu/ICU'
import Pharmacy from './pages/pharmacy/Pharmacy'
import Lab from './pages/lab/Lab'
import Billing from './pages/billing/Billing'
import Analytics from './pages/analytics/Analytics'
import Population from './pages/population/Population'
import Clinical from './pages/clinical/Clinical'
import Chatbot from './pages/chatbot/Chatbot'
import DocSummarizer from './pages/docsummarizer/DocSummarizer'
import MentalHealth from './pages/mentalhealth/MentalHealth'
import Compliance from './pages/compliance/Compliance'
import FHIRViewer from './pages/fhir/FHIRViewer'
import Wellness from './pages/wellness/Wellness'
import WorkforceBurnout from './pages/workforce/WorkforceBurnout'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token')
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="patients" element={<PatientList />} />
          <Route path="patients/:id" element={<PatientDetail />} />
          <Route path="imaging" element={<Imaging />} />
          <Route path="diagnostics" element={<Diagnostics />} />
          <Route path="emergency" element={<Emergency />} />
          <Route path="icu" element={<ICU />} />
          <Route path="pharmacy" element={<Pharmacy />} />
          <Route path="lab" element={<Lab />} />
          <Route path="billing" element={<Billing />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="population" element={<Population />} />
          <Route path="clinical" element={<Clinical />} />
          <Route path="chatbot" element={<Chatbot />} />
          <Route path="documents" element={<DocSummarizer />} />
          <Route path="mental-health" element={<MentalHealth />} />
          <Route path="compliance" element={<Compliance />} />
          <Route path="fhir" element={<FHIRViewer />} />
          <Route path="wellness" element={<Wellness />} />
          <Route path="workforce" element={<WorkforceBurnout />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
