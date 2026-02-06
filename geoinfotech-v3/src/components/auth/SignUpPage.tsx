// ==========================================
// GeoInfotech — Sign Up Page
// ==========================================

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signUpWithEmail, signInWithGoogle } from '../../services/auth';
import GeoLogo from '../common/GeoLogo';

export default function SignUpPage() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await signUpWithEmail(email, password, displayName);
      navigate('/app/dashboard');
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists.');
      } else {
        setError(err.message || 'Failed to create account.');
      }
    }
    setLoading(false);
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Google sign-up failed.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-geo-dark-950 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-geo-dark-900">
        <div className="absolute inset-0 bg-gradient-to-br from-geo-900/20 via-geo-dark-900 to-geo-dark-950" />
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #22c55e 1px, transparent 0)`,
          backgroundSize: '40px 40px',
        }} />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <GeoLogo size="lg" />
          <div className="max-w-md">
            <h1 className="text-4xl font-display font-bold text-white leading-tight mb-4">
              Start Your<br />
              <span className="text-gradient-geo">Aerial Operations</span>
            </h1>
            <p className="text-geo-dark-400 font-body leading-relaxed">
              Create your GeoInfotech account to deploy missions, analyze drone imagery
              with AI, and build your reconnaissance database.
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-geo-dark-500">
            <span>Free to start</span>
            <span className="w-1 h-1 rounded-full bg-geo-dark-600" />
            <span>No credit card required</span>
            <span className="w-1 h-1 rounded-full bg-geo-dark-600" />
            <span>Firebase-powered</span>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <GeoLogo size="lg" />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-display font-bold text-white">Create your account</h2>
            <p className="text-sm text-geo-dark-400 mt-1">Join the GeoInfotech platform</p>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="geo-label">Full Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="geo-input"
                placeholder="John Doe"
                required
              />
            </div>
            <div>
              <label className="geo-label">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="geo-input"
                placeholder="name@company.com"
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
                placeholder="Min 6 characters"
                required
              />
            </div>
            <div>
              <label className="geo-label">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="geo-input"
                placeholder="Re-enter your password"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="geo-btn-primary w-full py-3">
              {loading ? (
                <span className="flex items-center gap-2"><span className="geo-spinner" /> Creating account...</span>
              ) : 'Create Account'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-geo-dark-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-geo-dark-950 px-3 text-geo-dark-500">or continue with</span>
            </div>
          </div>

          <button
            onClick={handleGoogleSignUp}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-white hover:bg-gray-100 text-gray-800 font-medium rounded-lg transition-all duration-200 text-sm"
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign up with Google
          </button>

          <p className="mt-6 text-center text-sm text-geo-dark-500">
            Already have an account?{' '}
            <Link to="/login" className="text-geo-500 hover:text-geo-400 font-medium transition-colors">
              Sign in
            </Link>
          </p>

          <div className="mt-12 pt-6 border-t border-geo-dark-800/50 text-center">
            <p className="text-[10px] text-geo-dark-600 uppercase tracking-widest">
              Powered by GeoInfotech — Drone Intelligence Platform v3.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
