// ==========================================
// GeoInfotech — Drone Intelligence Platform V3
// Main Application Router
// ==========================================

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';

// Auth
import LoginPage from './components/auth/LoginPage';
import SignUpPage from './components/auth/SignUpPage';
import ForgotPasswordPage from './components/auth/ForgotPasswordPage';
import { ProtectedRoute, AdminRoute, PublicRoute } from './components/auth/RouteGuards';

// Layout
import AppLayout from './components/layout/AppLayout';

// Pages
import DashboardPage from './components/dashboard/DashboardPage';
import MissionsPage from './components/missions/MissionsPage';
import NewMissionPage from './components/missions/NewMissionPage';
import MissionDetailPage from './components/missions/MissionDetailPage';
import ReferenceDatabasePage from './components/database/ReferenceDatabasePage';

// Admin
import AdminLoginPage from './components/admin/AdminLoginPage';
import AdminDashboard from './components/admin/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><SignUpPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Protected App Routes */}
          <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="missions" element={<MissionsPage />} />
            <Route path="missions/new" element={<NewMissionPage />} />
            <Route path="missions/:missionId" element={<MissionDetailPage />} />
            <Route path="reference-db" element={<ReferenceDatabasePage />} />
          </Route>

          {/* Admin Routes (separate URL) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin" element={<Navigate to="/admin/login" replace />} />

          {/* Default */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
