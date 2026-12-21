import React, { useState } from 'react';
import { ServiceRequest, requestApi } from '../../api/requestApi';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ReviewModal,
  RatingBadge,
  SubmittedReviewBadge,
} from '../../components/common/ReviewModal';
import { MechanicReviewsModal } from '../../components/common/MechanicReviewsModal';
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
  Star,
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
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showMechanicReviewsModal, setShowMechanicReviewsModal] = useState(false);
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
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider block">
            Roadside Request Status
          </span>
          <h3 className="font-display text-xl font-bold text-[#0F172A] capitalize mt-0.5">
            {request.vehicle_type} • {request.problem_type}
          </h3>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm">
          {errorMsg}
        </div>
      )}

      {/* Searching State */}
      {isSearching && (
        <div className="bg-[#FFF7ED] border border-orange-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-orange-200 border-t-[#F97316] animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Clock className="w-6 h-6 text-[#EA580C]" />
            </div>
          </div>
          <div>
            <h4 className="font-display text-lg font-bold text-[#0F172A]">
              Finding the Closest Available Mechanic...
            </h4>
            <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto mt-1.5 leading-relaxed">
              Your request is sequentially dispatched to verified mechanics within 5 km. Each workshop has 90 seconds to accept.
            </p>
          </div>

          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCancelModal(true)}
              className="text-rose-600 border-rose-200 bg-white hover:bg-rose-50 rounded-xl"
            >
              Cancel Request
            </Button>
          </div>
        </div>
      )}

      {/* Accepted State */}
      {isAccepted && (
        <div className="bg-[#ECFDF5] border border-emerald-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 bg-[#047857] text-white rounded-2xl shadow-sm shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-[#047857] uppercase tracking-wider block">
                  Assigned Mechanic
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-lg font-bold text-[#0F172A]">
                    {request.mechanic_name}
                  </h4>
                  <RatingBadge
                    averageRating={request.mechanic_average_rating}
                    totalReviews={request.mechanic_total_reviews}
                  />
                  {request.mechanic_id && (
                    <button
                      type="button"
                      onClick={() => setShowMechanicReviewsModal(true)}
                      className="text-xs font-semibold text-[#047857] hover:text-[#065F46] underline underline-offset-2"
                    >
                      View Reviews
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#475569] flex items-center gap-1.5 mt-0.5">
                  <Wrench className="w-3.5 h-3.5 text-[#047857]" />
                  {request.garage_name || 'Independent Workshop'}
                </p>
              </div>
            </div>

            {request.mechanic_phone && (
              <a href={`tel:${request.mechanic_phone}`} className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto bg-[#047857] hover:bg-[#065F46] text-white gap-2 shadow-md rounded-xl font-semibold">
                  <PhoneCall className="w-4 h-4" />
                  Call {request.mechanic_phone}
                </Button>
              </a>
            )}
          </div>

          <div className="bg-white rounded-xl p-3.5 border border-emerald-200/80 flex items-center justify-between text-xs text-[#475569]">
            <span className="font-medium">Agreed Service Charge</span>
            <span className="font-display font-bold text-[#047857] text-base">
              ৳{request.agreed_charge || request.offered_charge}
            </span>
          </div>

          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCancelModal(true)}
              className="text-rose-600 border-rose-200 bg-white hover:bg-rose-50 text-xs rounded-xl"
            >
              Cancel Assistance
            </Button>
          </div>
        </div>
      )}

      {/* Terminal States */}
      {isTerminal && (
        <div className="p-6 sm:p-8 rounded-2xl border border-[#E2E8F0] text-center space-y-4 bg-[#F8FAFC]">
          {request.status === 'completed' && (
            <>
              <div className="w-14 h-14 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h4 className="font-display text-lg font-bold text-[#0F172A]">Assistance Completed!</h4>
              <p className="text-xs sm:text-sm text-[#475569] max-w-sm mx-auto">
                Your breakdown request was marked as completed
                {request.mechanic_name ? ` by mechanic ${request.mechanic_name}` : ''}.
              </p>

              {request.review && (
                <div className="max-w-md mx-auto pt-1">
                  <SubmittedReviewBadge review={request.review} />
                </div>
              )}
            </>
          )}

          {request.status === 'expired' && (
            <>
              <div className="w-14 h-14 bg-[#FFF7ED] text-[#F97316] border border-orange-200 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="font-display text-lg font-bold text-[#0F172A]">
                No Mechanic Available Nearby
              </h4>
              <p className="text-xs sm:text-sm text-[#475569] max-w-sm mx-auto">
                All nearby mechanics within 5 km were either busy or did not respond in time. Try adjusting your offered charge or send a new request.
              </p>
            </>
          )}

          {request.status === 'cancelled' && (
            <>
              <div className="w-14 h-14 bg-rose-50 text-rose-600 border border-rose-200 rounded-2xl flex items-center justify-center mx-auto">
                <XCircle className="w-8 h-8" />
              </div>
              <h4 className="font-display text-lg font-bold text-[#0F172A]">Request Cancelled</h4>
              <p className="text-xs sm:text-sm text-[#475569] max-w-sm mx-auto">
                {request.cancel_reason
                  ? `Reason: ${request.cancel_reason}`
                  : 'This service request was cancelled.'}
              </p>
            </>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {request.status === 'completed' && !request.review && (
              <Button
                type="button"
                onClick={() => setShowReviewModal(true)}
                className="bg-[#F97316] hover:bg-[#EA580C] text-white gap-1.5 shadow-sm text-xs rounded-xl font-semibold"
              >
                <Star className="w-3.5 h-3.5 fill-white" /> Leave a Review
              </Button>
            )}
            <Button
              onClick={onRequestEnded}
              className="bg-[#047857] hover:bg-[#065F46] text-white gap-1.5 shadow-sm text-xs rounded-xl"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Start New Request
            </Button>
          </div>
        </div>
      )}

      {/* Request Details Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-xs text-[#475569]">
        <div>
          <span className="text-slate-400 block mb-0.5">Offered Charge</span>
          <span className="font-bold text-[#0F172A]">৳{request.offered_charge}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Requested At</span>
          <span className="font-medium text-[#0F172A]">
            {new Date(request.created_at).toLocaleTimeString()}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Location Pin</span>
          <span className="font-mono text-[#0F172A]">
            {Number(request.latitude).toFixed(4)}, {Number(request.longitude).toFixed(4)}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Description</span>
          <span className="text-[#0F172A] italic truncate block">
            {request.description || 'No description'}
          </span>
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#E2E8F0] space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Cancel Service Request
            </h3>
            <p className="text-xs text-[#475569]">
              Are you sure you want to cancel this request? Nearby dispatch will stop immediately.
            </p>

            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (optional)"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancelModal(false)}
                className="text-xs rounded-xl"
              >
                Keep Request
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancelling}
                onClick={handleCancel}
                className="text-xs rounded-xl"
              >
                {cancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Cancel'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      <ReviewModal
        isOpen={showReviewModal}
        requestId={request.id}
        title="Rate Your Mechanic"
        subtitle={
          request.mechanic_name
            ? `${request.mechanic_name}${request.garage_name ? ` • ${request.garage_name}` : ''}`
            : `${request.vehicle_type} • ${request.problem_type}`
        }
        onClose={() => setShowReviewModal(false)}
        onSubmitted={() => {
          setShowReviewModal(false);
          onRefresh();
        }}
      />

      <MechanicReviewsModal
        isOpen={showMechanicReviewsModal}
        mechanicId={request.mechanic_id || null}
        mechanicName={request.mechanic_name || undefined}
        garageName={request.garage_name}
        initialAverageRating={request.mechanic_average_rating}
        initialTotalReviews={request.mechanic_total_reviews}
        onClose={() => setShowMechanicReviewsModal(false)}
      />
    </div>
  );
};

export default ActiveRequestCard;
