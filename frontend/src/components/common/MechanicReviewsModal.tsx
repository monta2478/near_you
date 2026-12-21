import React, { useEffect, useState } from 'react';
import { Star, X, Loader2, AlertCircle, Wrench, MessageSquare, Calendar } from 'lucide-react';
import { Button } from '../ui/button';
import { MechanicReviewsResponse, reviewApi } from '../../api/reviewApi';

interface MechanicReviewsModalProps {
  isOpen: boolean;
  mechanicId: string | null;
  mechanicName?: string;
  garageName?: string | null;
  initialAverageRating?: number;
  initialTotalReviews?: number;
  onClose: () => void;
}

export const MechanicReviewsModal: React.FC<MechanicReviewsModalProps> = ({
  isOpen,
  mechanicId,
  mechanicName,
  garageName,
  initialAverageRating = 0,
  initialTotalReviews = 0,
  onClose,
}) => {
  const [data, setData] = useState<MechanicReviewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !mechanicId) return;

    let isMounted = true;
    setLoading(true);
    setErrorMsg(null);
    setData(null);

    reviewApi
      .getMechanicReviews(mechanicId)
      .then((res) => {
        if (isMounted) {
          setData(res.data.data);
        }
      })
      .catch((err: any) => {
        if (isMounted) {
          setErrorMsg(
            err.response?.data?.error?.message || 'Failed to load mechanic reviews.'
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, mechanicId, onClose]);

  if (!isOpen || !mechanicId) return null;

  const displayName = data?.mechanic_name || mechanicName || 'Mechanic';
  const displayGarage = data?.garage_name ?? garageName;
  const averageRating = data ? data.average_rating : initialAverageRating;
  const totalReviews = data ? data.total_reviews : initialTotalReviews;
  const reviews = data?.reviews || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Reviews for ${displayName}`}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-[#ECFDF5]/60 to-white flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-[#047857] text-white shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] leading-tight">
                  {displayName}
                </h3>
                {displayGarage && (
                  <p className="text-xs font-medium text-[#047857]">{displayGarage}</p>
                )}
              </div>
            </div>

            {/* Aggregate Rating Summary */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {totalReviews > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>{Number(averageRating).toFixed(1)}</span>
                  <span className="font-medium text-amber-700">
                    ({totalReviews} {totalReviews === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-[#475569]">
                  <Star className="w-3.5 h-3.5 text-slate-400" />
                  <span>No reviews yet</span>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition shrink-0"
            aria-label="Close reviews modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3 bg-[#F8FAFC]">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-2 text-[#475569]">
              <Loader2 className="w-7 h-7 animate-spin text-[#047857]" />
              <span className="text-xs font-medium">Loading customer reviews...</span>
            </div>
          ) : errorMsg ? (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          ) : reviews.length === 0 ? (
            <div className="py-14 text-center space-y-2 bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF7ED] border border-orange-200 text-[#F97316] flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="font-display font-bold text-sm text-[#0F172A]">
                No customer reviews yet for this mechanic.
              </p>
              <p className="text-xs text-[#475569]">
                Verified customer ratings will appear here once jobs are completed.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {rev.customer_name || 'Customer'}
                    </p>
                    <p className="text-[11px] text-[#475569] flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {new Date(rev.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                      {rev.vehicle_type && (
                        <span className="ml-1 capitalize text-[#047857] font-medium">
                          • {rev.vehicle_type}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-0.5 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg shrink-0">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= rev.rating
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {rev.comment ? (
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    "{rev.comment}"
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic">No written comment provided.</p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs font-semibold rounded-xl border-slate-200 text-[#0F172A]"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MechanicReviewsModal;
