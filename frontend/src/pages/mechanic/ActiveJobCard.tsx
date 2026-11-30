import React, { useState } from 'react';
import { ActiveJob, mechanicApi } from '../../api/mechanicApi';
import { Button } from '../../components/ui/button';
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
    <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 sm:p-8 shadow-lg space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
            Current Active Assistance Job
          </span>
          <h3 className="text-xl font-bold text-slate-900 capitalize">
            {job.vehicle_type} Breakdown ({job.problem_type})
          </h3>
        </div>
        <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> In Progress
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Customer Contact & Problem Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-xl border border-slate-200">
        <div className="space-y-3">
          <div>
            <span className="text-xs text-slate-400 block">Customer Name</span>
            <span className="font-bold text-slate-800 text-lg">{job.customer_name}</span>
          </div>

          <div>
            <span className="text-xs text-slate-400 block">Customer Phone</span>
            <a
              href={`tel:${job.customer_phone}`}
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-mono font-bold text-base mt-0.5"
            >
              <PhoneCall className="w-4 h-4" />
              {job.customer_phone}
            </a>
          </div>

          <div>
            <span className="text-xs text-slate-400 block">Customer Location</span>
            <span className="text-xs text-slate-700 flex items-center gap-1 font-medium mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              {job.area_name ? `Near ${job.area_name}` : 'Customer coordinates'} (
              {Number(job.latitude).toFixed(4)}, {Number(job.longitude).toFixed(4)})
            </span>
          </div>
        </div>

        <div className="space-y-3 sm:text-right">
          <div>
            <span className="text-xs text-slate-400 block">Agreed Charge</span>
            <span className="text-2xl font-black text-emerald-700">
              ৳{job.agreed_charge || job.offered_charge}
            </span>
          </div>

          <div>
            <span className="text-xs text-slate-400 block">Accepted At</span>
            <span className="text-xs text-slate-600 flex items-center gap-1 sm:justify-end mt-0.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {new Date(job.accepted_at || job.created_at).toLocaleTimeString()}
            </span>
          </div>

          {job.description && (
            <div>
              <span className="text-xs text-slate-400 block">Problem Notes</span>
              <p className="text-xs text-slate-600 italic">"{job.description}"</p>
            </div>
          )}
        </div>
      </div>

      {/* Job Actions: Mark Complete & Cancel */}
      <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={completeLoading || cancelLoading}
          onClick={() => setShowCancelModal(true)}
          className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs w-full sm:w-auto"
        >
          <XCircle className="w-4 h-4 mr-1.5" /> Cancel Job
        </Button>

        <Button
          type="button"
          disabled={completeLoading || cancelLoading}
          onClick={handleComplete}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 text-sm shadow-md w-full sm:w-auto"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Accepted Job</h3>
            <p className="text-xs text-slate-500">
              Cancelling this job will release it and dispatch it to the next available workshop. Please provide a reason.
            </p>

            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Cannot reach location due to severe road block or equipment issue..."
              className="w-full p-2.5 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancelModal(false)}
                className="text-xs"
              >
                Keep Job
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancelLoading || !cancelReason.trim()}
                onClick={handleCancel}
                className="text-xs"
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
