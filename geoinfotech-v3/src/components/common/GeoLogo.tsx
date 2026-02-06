// ==========================================
// GeoInfotech — Logo Component
// ==========================================

import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  variant?: 'full' | 'icon';
}

export default function GeoLogo({ size = 'md', showText = true, variant = 'full' }: LogoProps) {
  const sizes = {
    sm: { icon: 28, text: 'text-sm' },
    md: { icon: 36, text: 'text-lg' },
    lg: { icon: 48, text: 'text-2xl' },
    xl: { icon: 64, text: 'text-3xl' },
  };

  const s = sizes[size];

  return (
    <div className="flex items-center gap-2.5">
      <svg width={s.icon} height={s.icon} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.3" />
        <defs>
          <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#065f28" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="25" r="9" fill="none" stroke="url(#logoGrad)" strokeWidth="2.5" />
        <circle cx="32" cy="25" r="3.5" fill="url(#logoGrad)" />
        <path d="M19 38 Q32 52 45 38" fill="none" stroke="url(#logoGrad)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14 43 Q32 57 50 43" fill="none" stroke="url(#logoGrad)" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      </svg>
      {showText && variant === 'full' && (
        <div className="flex flex-col leading-none">
          <span className={`font-display font-bold tracking-tight text-white ${s.text}`}>
            Geo<span className="text-geo-500">Infotech</span>
          </span>
          {(size === 'lg' || size === 'xl') && (
            <span className="text-[10px] uppercase tracking-[0.2em] text-geo-dark-400 font-medium mt-0.5">
              Drone Intelligence Platform
            </span>
          )}
        </div>
      )}
    </div>
  );
}
