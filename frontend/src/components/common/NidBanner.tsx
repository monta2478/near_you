import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, XCircle, ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';

interface NidBannerProps {
  status: 'not_submitted' | 'pending' | 'approved' | 'rejected' | string;
  rejectReason?: string | null;
}

export const NidBanner: React.FC<NidBannerProps> = ({ status, rejectReason }) => {
  if (status === 'approved') {
    return null;
  }

  if (status === 'pending') {
    return (
      <div className="bg-[#FFF7ED] border border-orange-200 border-l-4 border-l-[#F97316] p-4 sm:p-5 rounded-2xl shadow-sm">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white border border-orange-200 text-[#F97316] shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="font-display text-sm font-bold text-[#0F172A]">
              NID Verification Under Review
            </h4>
            <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
              Your NID submission is currently being reviewed by our administration team. You will be able to toggle your availability and accept customer requests once approved.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <div className="bg-rose-50 border border-rose-200 border-l-4 border-l-rose-600 p-4 sm:p-5 rounded-2xl shadow-sm">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-white border border-rose-200 text-rose-600 shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display text-sm font-bold text-rose-950">
                NID Verification Rejected
              </h4>
              <p className="text-xs sm:text-sm text-rose-800 mt-1">
                {rejectReason ? (
                  <>
                    <span className="font-semibold">Reason: </span>
                    {rejectReason}
                  </>
                ) : (
                  'Your NID submission was rejected. Please re-upload clear photos of your valid NID card.'
                )}
              </p>
            </div>
          </div>
          <Link to="/mechanic/nid">
            <Button size="sm" variant="destructive" className="gap-1.5 rounded-xl shadow-sm">
              Re-submit NID <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // not_submitted
  return (
    <div className="bg-[#FFF7ED] border border-orange-200 border-l-4 border-l-[#F97316] p-4 sm:p-5 rounded-2xl shadow-sm">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white border border-orange-200 text-[#F97316] shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-[#0F172A]">
              Submit your NID to activate your account
            </h4>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              Government NID verification is strictly required before you can go online and receive roadside assistance requests.
            </p>
          </div>
        </div>
        <Link to="/mechanic/nid">
          <Button
            size="sm"
            className="bg-[#047857] hover:bg-[#065F46] text-white gap-1.5 rounded-xl shadow-sm"
          >
            Verify NID Now <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NidBanner;
