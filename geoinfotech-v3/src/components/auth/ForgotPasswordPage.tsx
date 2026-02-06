// ==========================================
// GeoInfotech — Forgot Password Page with OTP
// ==========================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { resetPassword, generateOTP, storeOTP, verifyOTP } from '../../services/auth';
import GeoLogo from '../common/GeoLogo';

type Step = 'email' | 'otp' | 'success';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const otp = generateOTP();
      setGeneratedOTP(otp);
      await storeOTP(email, otp);
      // In production, send OTP via email using Cloud Function
      // For now, we'll show it in the UI for demo purposes
      console.log(`[GeoInfotech] OTP for ${email}: ${otp}`);
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code.');
    }
    setLoading(false);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const isValid = await verifyOTP(email, otpInput);
      if (!isValid) {
        setError('Invalid or expired verification code.');
        setLoading(false);
        return;
      }
      // OTP verified, send password reset email
      await resetPassword(email);
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-geo-dark-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <GeoLogo size="lg" />
        </div>

        {step === 'email' && (
          <>
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-display font-bold text-white">Reset your password</h2>
              <p className="text-sm text-geo-dark-400 mt-2">
                Enter your email address and we'll send you a verification code
              </p>
            </div>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSendOTP} className="space-y-4">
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
              <button type="submit" disabled={loading} className="geo-btn-primary w-full py-3">
                {loading ? (
                  <span className="flex items-center gap-2"><span className="geo-spinner" /> Sending code...</span>
                ) : 'Send Verification Code'}
              </button>
            </form>
          </>
        )}

        {step === 'otp' && (
          <>
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-display font-bold text-white">Enter verification code</h2>
              <p className="text-sm text-geo-dark-400 mt-2">
                We sent a 6-digit code to <span className="text-white">{email}</span>
              </p>
            </div>

            {/* Demo notice - remove in production */}
            <div className="mb-4 px-4 py-3 rounded-lg bg-geo-900/30 border border-geo-700/30 text-sm text-geo-400">
              <p className="font-medium mb-1">Demo Mode</p>
              <p className="text-xs text-geo-dark-400">
                In production, the OTP would be sent via email. For testing, your code is:{' '}
                <span className="font-mono font-bold text-white">{generatedOTP}</span>
              </p>
            </div>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div>
                <label className="geo-label">Verification Code</label>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="geo-input text-center text-xl font-mono tracking-[0.5em]"
                  placeholder="000000"
                  maxLength={6}
                  required
                />
              </div>
              <button type="submit" disabled={loading || otpInput.length !== 6} className="geo-btn-primary w-full py-3">
                {loading ? (
                  <span className="flex items-center gap-2"><span className="geo-spinner" /> Verifying...</span>
                ) : 'Verify & Reset Password'}
              </button>
            </form>

            <button
              onClick={() => { setStep('email'); setError(''); }}
              className="mt-4 w-full text-center text-sm text-geo-dark-400 hover:text-white transition-colors"
            >
              Use a different email
            </button>
          </>
        )}

        {step === 'success' && (
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-geo-900/40 border border-geo-700/30 flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-2">Check your email</h2>
            <p className="text-sm text-geo-dark-400 mb-6">
              We've sent a password reset link to <span className="text-white">{email}</span>.
              Click the link in the email to set a new password.
            </p>
            <Link to="/login" className="geo-btn-primary inline-flex">
              Return to Sign In
            </Link>
          </div>
        )}

        <p className="mt-8 text-center text-sm text-geo-dark-500">
          Remember your password?{' '}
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
  );
}
