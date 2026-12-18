import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Compass, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen bg-dot-grid flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E8F0] p-8 sm:p-10 shadow-sm space-y-5">
        <div className="w-16 h-16 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>

        <div>
          <span className="font-display text-4xl font-extrabold text-[#0F172A] tracking-tight block">
            404
          </span>
          <h2 className="font-display text-xl font-bold text-[#0F172A] mt-1">Page Not Found</h2>
          <p className="text-sm text-[#475569] mt-2">
            The page or roadside resource you are looking for does not exist or has been moved.
          </p>
        </div>

        <div className="pt-2">
          <Link to="/">
            <Button className="bg-[#047857] hover:bg-[#065F46] text-white gap-2 text-sm rounded-xl shadow-sm">
              <ArrowLeft className="w-4 h-4" /> Go Back Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
