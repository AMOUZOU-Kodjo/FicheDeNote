import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { ClassesPage } from './features/classes/ClassesPage.jsx';
import { DashboardPage } from './features/dashboard/DashboardPage.jsx';
import { DocumentsPage } from './features/documents/DocumentsPage.jsx';
import { GradesPage } from './features/grades/GradesPage.jsx';
import { LandingPage } from './features/landing/LandingPage.jsx';
import { TermsPage } from './features/legal/TermsPage.jsx';
import { PrivacyPolicyPage } from './features/privacy/PrivacyPolicyPage.jsx';
import { ResultsPage } from './features/results/ResultsPage.jsx';
import { SettingsPage } from './features/settings/SettingsPage.jsx';
import { StudentsPage } from './features/students/StudentsPage.jsx';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AppLayout />}>
            <Route path="/tableau-de-bord" element={<DashboardPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/eleves" element={<StudentsPage />} />
            <Route path="/grades" element={<GradesPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/conditions-generales" element={<TermsPage />} />
            <Route path="/politique-de-confidentialite" element={<PrivacyPolicyPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
