import React, { useState } from 'react';
import { ServiceRequest, requestApi } from '../../api/requestApi';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import {
  PhoneCall,
  Wrench,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface ActiveRequestCardProps {
  request: ServiceRequest;
  onRefresh: () => void;
  onRequestEnded: () => void;
}

export const ActiveRequestCard: React.FC<ActiveRequestCardProps> = ({
  request,
  onRefresh,
  onRequestEnded,
}) => {
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSearching = request.status === 'searching';
  const isAccepted = request.status === 'accepted';
  const isTerminal = ['completed', 'cancelled', 'expired'].includes(request.status);

  const handleCancel = async () => {
    try {
      setCancelling(true);
      setErrorMsg(null);
      await requestApi.cancel(request.id, cancelReason.trim() || undefined);
      setShowCancelModal(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to cancel request');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 sm:p-8 shadow-sm space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Roadside Request Status
          </span>
          <h3 className="text-xl font-bold text-slate-900 capitalize">
            {request.vehicle_type} • {request.problem_type}
          </h3>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Searching State */}
      {isSearching && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div>
            <h4 className="text-base font-bold text-blue-900">Finding the Closest Available Mechanic...</h4>
            <p className="text-xs text-blue-700 max-w-md mx-auto mt-1">
              Your request is sequentially being dispatched to nearby approved mechanics within 5 km. Each mechanic has 90 seconds to respond.
            </p>
          </div>

          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCancelModal(true)}
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              Cancel Request
            </Button>
          </div>
        </div>
      )}

      {/* Accepted State */}
      {isAccepted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-sm">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider block">
                  Assigned Mechanic
                </span>
                <h4 className="text-lg font-bold text-slate-900">{request.mechanic_name}</h4>
                <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                  <Wrench className="w-3.5 h-3.5 text-slate-500" />
                  {request.garage_name || 'Independent Workshop'}
                </p>
              </div>
            </div>

            {/* Clickable tel: call button */}
            {request.mechanic_phone && (
              <a href={`tel:${request.mechanic_phone}`}>
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 shadow-sm font-semibold">
                  <PhoneCall className="w-4 h-4" />
                  Call {request.mechanic_phone}
                </Button>
              </a>
            )}
          </div>

          <div className="bg-white/80 rounded-lg p-3 border border-emerald-100 flex items-center justify-between text-xs text-slate-700">
            <span>Agreed Service Charge:</span>
            <span className="font-bold text-emerald-800 text-sm">৳{request.agreed_charge || request.offered_charge}</span>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCancelModal(true)}
              className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs"
            >
              Cancel Assistance
            </Button>
          </div>
        </div>
      )}

      {/* Terminal States (completed / expired / cancelled) */}
      {isTerminal && (
        <div className="p-6 rounded-xl border text-center space-y-4 bg-slate-50">
          {request.status === 'completed' && (
            <>
              <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
              <h4 className="text-lg font-bold text-slate-900">Assistance Completed!</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Your breakdown request was marked as completed by mechanic {request.mechanic_name || ''}.
              </p>
            </>
          )}

          {request.status === 'expired' && (
            <>
              <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
              <h4 className="text-lg font-bold text-slate-900">No Mechanic Available Nearby</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                All nearby mechanics within 5 km were either busy or did not respond in time. Please try adjusting your offered charge or try again.
              </p>
            </>
          )}

          {request.status === 'cancelled' && (
            <>
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h4 className="text-lg font-bold text-slate-900">Request Cancelled</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {request.cancel_reason ? `Reason: ${request.cancel_reason}` : 'This service request was cancelled.'}
              </p>
            </>
          )}

          <div className="pt-2">
            <Button onClick={onRequestEnded} className="bg-blue-600 hover:bg-blue-700 gap-1.5 shadow-sm text-xs">
              <RefreshCw className="w-3.5 h-3.5" /> Start New Request
            </Button>
          </div>
        </div>
      )}

      {/* Request Details Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t text-xs text-slate-600">
        <div>
          <span className="text-slate-400 block">Offered Charge</span>
          <span className="font-semibold text-slate-800">৳{request.offered_charge}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Requested At</span>
          <span className="font-medium text-slate-700">{new Date(request.created_at).toLocaleTimeString()}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Location Coordinates</span>
          <span className="font-mono text-slate-700">
            {Number(request.latitude).toFixed(4)}, {Number(request.longitude).toFixed(4)}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">Description</span>
          <span className="text-slate-700 italic truncate block">{request.description || 'No description'}</span>
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Service Request</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to cancel this request? Nearby dispatch will stop immediately.
            </p>

            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (optional)"
              className="w-full px-3 py-2 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancelModal(false)}
                className="text-xs"
              >
                Keep Request
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancelling}
                onClick={handleCancel}
                className="text-xs"
              >
                {cancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Cancel'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveRequestCard;
