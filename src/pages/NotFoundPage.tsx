import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { AvodalBrand } from '../components/layout/AvodalBrand';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] px-4 text-center">
      <AvodalBrand variant="light" />
      <div className="mt-8 w-full max-w-md rounded-lg border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="mt-4 font-mono text-xs font-medium text-[#2563EB]">404 · Route Not Found</p>
        <h1 className="mt-1.5 text-xl font-semibold text-[#0D1117]">Page does not exist</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          The requested attendance route could not be located. Return to your workspace overview or login screen.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Overview</span>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F7F8FA] transition-colors"
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
};
