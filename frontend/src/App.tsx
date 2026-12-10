import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { ReportLostPage } from './pages/ReportLostPage';
import { ReportFoundPage } from './pages/ReportFoundPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { PotentialMatchesPage, MatchDetailsPage } from './pages/MatchesPages';
import { OwnershipVerificationPage } from './pages/VerificationPage';
import {
  NotificationsPage,
  AssistantPage,
  InvestigationHistoryPage,
  AnalyticsPage,
  ProfilePage,
  SettingsPage,
} from './pages/UtilityPages';
import {
  AdminDashboardPage,
  ManageReportsPage,
  ManageClaimsPage,
  ManageLocationsPage,
} from './pages/AdminPages';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated Student & Staff Pages */}
          <Route path="/dashboard" element={<ProtectedRoute><StudentDashboardPage /></ProtectedRoute>} />
          <Route path="/report-lost" element={<ProtectedRoute><ReportLostPage /></ProtectedRoute>} />
          <Route path="/report-found" element={<ProtectedRoute><ReportFoundPage /></ProtectedRoute>} />
          <Route path="/my-reports" element={<ProtectedRoute><MyReportsPage /></ProtectedRoute>} />
          <Route path="/matches" element={<ProtectedRoute><PotentialMatchesPage /></ProtectedRoute>} />
          <Route path="/matches/:id" element={<ProtectedRoute><MatchDetailsPage /></ProtectedRoute>} />
          <Route path="/verify/:claimId" element={<ProtectedRoute><OwnershipVerificationPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/assistant" element={<ProtectedRoute><AssistantPage /></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute><InvestigationHistoryPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          {/* Administrator & Coordinator Pages */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin', 'coordinator']}><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={['admin', 'coordinator']}><ManageReportsPage /></ProtectedRoute>} />
          <Route path="/admin/claims" element={<ProtectedRoute roles={['admin', 'coordinator']}><ManageClaimsPage /></ProtectedRoute>} />
          <Route path="/admin/locations" element={<ProtectedRoute roles={['admin', 'coordinator']}><ManageLocationsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
