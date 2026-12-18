import React, { useState } from 'react';
import { ActiveJob, mechanicApi } from '../../api/mechanicApi';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  PhoneCall,
  CheckCircle2,
  XCircle,
  MapPin,
  Clock,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface ActiveJobCardProps {
  job: ActiveJob;
  onJobUpdated: () => void;
}

export const ActiveJobCard: React.FC<ActiveJobCardProps> = ({ job, onJobUpdated }) => {
  const [completeLoading, setCompleteLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleComplete = async () => {
    try {
      setCompleteLoading(true);
      setErrorMsg(null);
      await mechanicApi.completeRequest(job.id);
      onJobUpdated();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to complete job');
    } finally {
      setCompleteLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      setErrorMsg('Please specify a cancellation reason.');
      return;
    }

    try {
      setCancelLoading(true);
      setErrorMsg(null);
      await mechanicApi.cancelRequest(job.id, cancelReason.trim());
      setShowCancelModal(false);
      onJobUpdated();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to cancel job');
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-[#047857] p-6 sm:p-8 shadow-lg shadow-emerald-900/5 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-bold text-[#047857] uppercase tracking-wider block">
            Current Active Assistance Job
          </span>
          <h3 className="font-display text-xl font-bold text-[#0F172A] capitalize mt-0.5">
            {job.vehicle_type} Breakdown ({job.problem_type})
          </h3>
        </div>
        <StatusBadge status="accepted" />
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Customer Contact & Problem Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F8FAFC] p-5 sm:p-6 rounded-2xl border border-[#E2E8F0]">
        <div className="space-y-4">
          <div>
            <span className="text-xs font-medium text-[#475569] block">Customer Name</span>
            <span className="font-display font-bold text-[#0F172A] text-lg">
              {job.customer_name}
            </span>
          </div>

          <div>
            <span className="text-xs font-medium text-[#475569] block mb-1.5">
              Direct Contact
            </span>
            <a href={`tel:${job.customer_phone}`} className="inline-block">
              <Button className="bg-[#047857] hover:bg-[#065F46] text-white font-mono font-bold text-sm gap-2 rounded-xl shadow-sm">
                <PhoneCall className="w-4 h-4" />
                Call {job.customer_phone}
              </Button>
            </a>
          </div>

          <div>
            <span className="text-xs font-medium text-[#475569] block">Customer Location</span>
            <span className="text-xs text-[#0F172A] flex items-center gap-1.5 font-medium mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
              {job.area_name ? `Near ${job.area_name}` : 'Customer coordinates'} (
              {Number(job.latitude).toFixed(4)}, {Number(job.longitude).toFixed(4)})
            </span>
          </div>
        </div>

        <div className="space-y-3 sm:text-right flex flex-col sm:items-end justify-between">
          <div>
            <span className="text-xs font-medium text-[#475569] block">Agreed Charge</span>
            <span className="font-display text-3xl font-extrabold text-[#047857]">
              ৳{job.agreed_charge || job.offered_charge}
            </span>
          </div>

          <div>
            <span className="text-xs font-medium text-[#475569] block">Accepted At</span>
            <span className="text-xs text-[#0F172A] flex items-center gap-1 sm:justify-end mt-0.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-[#047857]" />
              {new Date(job.accepted_at || job.created_at).toLocaleTimeString()}
            </span>
          </div>

          {job.description && (
            <div>
              <span className="text-xs font-medium text-[#475569] block">Problem Notes</span>
              <p className="text-xs text-[#475569] italic mt-0.5">"{job.description}"</p>
            </div>
          )}
        </div>
      </div>

      {/* Job Actions */}
      <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={completeLoading || cancelLoading}
          onClick={() => setShowCancelModal(true)}
          className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs w-full sm:w-auto rounded-xl"
        >
          <XCircle className="w-4 h-4 mr-1.5" /> Cancel Job
        </Button>

        <Button
          type="button"
          disabled={completeLoading || cancelLoading}
          onClick={handleComplete}
          className="bg-[#047857] hover:bg-[#065F46] text-white font-bold gap-2 text-sm shadow-md shadow-emerald-900/15 w-full sm:w-auto h-11 px-6 rounded-xl"
        >
          {completeLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Mark Assistance Completed
            </>
          )}
        </Button>
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#E2E8F0] space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Cancel Accepted Job
            </h3>
            <p className="text-xs text-[#475569]">
              Cancelling this job will release it and dispatch it to the next available workshop. Please provide a reason.
            </p>

            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Cannot reach location due to severe road block or equipment issue..."
              className="w-full p-3 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancelModal(false)}
                className="text-xs rounded-xl"
              >
                Keep Job
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancelLoading || !cancelReason.trim()}
                onClick={handleCancel}
                className="text-xs rounded-xl"
              >
                {cancelLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Cancel'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveJobCard;
