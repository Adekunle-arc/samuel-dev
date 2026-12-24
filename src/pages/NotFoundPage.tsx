import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
      <p className="text-xs font-mono-tabular text-[#38BDF8]">404 · Page Not Found</p>
      <h1 className="font-display text-4xl sm:text-5xl font-bold headline-sky-gradient">
        This route does not exist
      </h1>
      <p className="text-base text-[#94A3B8] max-w-md mx-auto">
        The page you requested may have been moved or removed. Return to the portfolio home or explore selected works.
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back Home
        </Link>
        <Link
          to="/works"
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#0F2544] transition-colors"
        >
          View Works
        </Link>
      </div>
    </div>
  );
}
