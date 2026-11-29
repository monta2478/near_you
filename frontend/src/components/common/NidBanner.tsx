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
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg mb-6 shadow-sm">
        <div className="flex items-start">
          <Clock className="w-5 h-5 text-amber-600 mt-0.5 mr-3 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-amber-900">NID Verification Under Review</h4>
            <p className="text-sm text-amber-700 mt-0.5">
              Your NID submission is currently being reviewed by our administration team. You will be able to toggle your availability and accept customer requests once approved.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-lg mb-6 shadow-sm">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-start">
            <XCircle className="w-5 h-5 text-rose-600 mt-0.5 mr-3 shrink-0" />
            <div>
              <h4 className="text-sm font-semibold text-rose-900">NID Verification Rejected</h4>
              <p className="text-sm text-rose-700 mt-0.5">
                {rejectReason ? (
                  <>
                    <span className="font-medium">Reason: </span>
                    {rejectReason}
                  </>
                ) : (
                  'Your NID submission was rejected. Please re-upload clear photos of your valid NID card.'
                )}
              </p>
            </div>
          </div>
          <Link to="/mechanic/nid">
            <Button size="sm" variant="destructive" className="gap-1.5 shadow-sm">
              Re-submit NID <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // not_submitted
  return (
    <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded-r-lg mb-6 shadow-sm">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-start">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-blue-900">Submit your NID to activate your account</h4>
            <p className="text-sm text-blue-700 mt-0.5">
              Government NID verification is strictly required before you can go online and receive roadside assistance requests.
            </p>
          </div>
        </div>
        <Link to="/mechanic/nid">
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 gap-1.5 shadow-sm">
            Verify NID Now <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NidBanner;
