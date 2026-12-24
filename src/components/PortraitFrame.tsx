import React, { useState } from 'react';
import { isSafeHttpUrl } from '../services/portfolioService';

interface PortraitFrameProps {
  url?: string;
  alt?: string;
  focalPoint?: string;
  variant?: 'hero' | 'about' | 'avatar';
  className?: string;
}

export function PortraitFrame({
  url,
  alt = 'Adeniran Samuel portrait',
  focalPoint = '50% 20%',
  variant = 'hero',
  className = '',
}: PortraitFrameProps) {
  const [imgError, setImgError] = useState(false);
  const validUrl = !imgError && isSafeHttpUrl(url) ? url!.trim() : '';

  if (variant === 'avatar') {
    if (!validUrl) {
      return (
        <div
          className={`flex items-center justify-center rounded-full bg-[#0F2544] text-[#7DD3FC] font-mono-tabular font-bold border border-[#38BDF8]/30 select-none ${className}`}
          aria-label={alt}
        >
          AS
        </div>
      );
    }
    return (
      <img
        src={validUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        style={{ objectPosition: focalPoint }}
        className={`rounded-full object-cover border border-[#38BDF8]/35 ${className}`}
      />
    );
  }

  if (!validUrl) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#0F2544] to-[#071426] text-[#F0F6FC] border border-[#38BDF8]/20 flex flex-col items-center justify-center p-6 sm:p-8 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-24 h-24 rounded-full border border-[#38BDF8]/40 bg-[#0A1B33] flex items-center justify-center mb-5">
          <span className="font-display text-3xl font-bold text-[#7DD3FC]">AS</span>
        </div>
        <p className="font-display text-xl font-semibold text-[#F0F6FC] text-center">
          Adeniran Samuel
        </p>
        <p className="text-xs font-mono-tabular text-[#7DD3FC]/80 mt-1 text-center">
          Front-End Web Developer
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#0A1B33] border border-[#38BDF8]/25 ${className}`}
    >
      <img
        src={validUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        style={{ objectPosition: focalPoint }}
        className="w-full h-full object-cover transition-transform duration-500"
      />
    </div>
  );
}
