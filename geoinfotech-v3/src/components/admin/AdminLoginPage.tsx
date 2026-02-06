// ==========================================
// GeoInfotech — Admin Login Page
// ==========================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInAdmin } from '../../services/auth';
import GeoLogo from '../common/GeoLogo';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const profile = await signInAdmin(email, password);
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.message || 'Access denied.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-geo-dark-950 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <GeoLogo size="lg" />
        </div>

        <div className="geo-card p-6">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-geo-dark-800/60">
            <div className="w-8 h-8 rounded-lg bg-red-950/60 border border-red-800/30 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white">Admin Access</h2>
              <p className="text-[11px] text-geo-dark-500">Restricted — Authorized personnel only</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="geo-label">Admin Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="geo-input"
                placeholder="admin@geoinfotech.com"
                required
              />
            </div>
            <div>
              <label className="geo-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="geo-input"
                placeholder="Enter admin password"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="geo-btn-primary w-full py-3">
              {loading ? (
                <span className="flex items-center gap-2"><span className="geo-spinner" /> Authenticating...</span>
              ) : 'Access Admin Panel'}
            </button>
          </form>
        </div>

        <div className="mt-8 text-center">
          <p className="text-[10px] text-geo-dark-600 uppercase tracking-widest">
            GeoInfotech Admin Console v3.0
          </p>
        </div>
      </div>
    </div>
  );
}
