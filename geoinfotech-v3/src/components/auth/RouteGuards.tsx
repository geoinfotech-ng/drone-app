// ==========================================
// GeoInfotech — Route Guards
// ==========================================

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Loading from '../common/Loading';

// Protect user routes — must be logged in
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  if (loading) return <Loading message="Authenticating..." fullScreen />;
  if (!firebaseUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// Protect admin routes — must be admin or superadmin
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { userProfile, loading } = useAuth();
  if (loading) return <Loading message="Verifying access..." fullScreen />;
  if (!userProfile) return <Navigate to="/admin/login" replace />;
  if (userProfile.role !== 'admin' && userProfile.role !== 'superadmin') {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

// Redirect authenticated users away from login pages
export function PublicRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  if (loading) return <Loading message="Loading..." fullScreen />;
  if (firebaseUser) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}
