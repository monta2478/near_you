import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { requestApi, ServiceRequest } from '../../api/requestApi';
import { ReviewItem } from '../../api/reviewApi';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ReviewModal,
  RatingBadge,
  SubmittedReviewBadge,
} from '../../components/common/ReviewModal';
import { Button } from '../../components/ui/button';
import {
  ArrowLeft,
  History as HistoryIcon,
  Calendar,
  Wrench,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  Star,
} from 'lucide-react';

export const CustomerHistory: React.FC = () => {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [reviewTarget, setReviewTarget] = useState<ServiceRequest | null>(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await requestApi.getMyHistory(page, 10);
      setRequests(res.data.data.requests);
      setTotalPages(res.data.data.pagination.totalPages || 1);
      setTotalCount(res.data.data.pagination.total || 0);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to load request history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const handleReviewSubmitted = (requestId: string, review: ReviewItem) => {
    setRequests((prev) =>
      prev.map((item) => (item.id === requestId ? { ...item, review } : item))
    );
    setReviewTarget(null);
  };

  return (
    <div className="flex-1 bg-[#F8FAFC] py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/customer"
            className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#047857] font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-3 py-1 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-full">
            Customer History
          </span>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-xl">
                <HistoryIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-[#0F172A] text-lg">
                  My Past Service Requests
                </h3>
                <p className="text-xs text-[#475569]">Total requests logged: {totalCount}</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-[#475569] gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-[#047857]" />
              <span className="text-sm">Loading request history...</span>
            </div>
          ) : requests.length === 0 ? (
            <div className="py-20 text-center text-[#475569] px-4">
              <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-[#0F172A]">No requests yet</p>
              <p className="text-xs text-[#475569] mt-1">
                When you create a roadside assistance request, it will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 sm:p-6 hover:bg-[#F8FAFC] transition flex flex-col sm:flex-row justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-[#0F172A] capitalize text-sm">
                        {req.vehicle_type} • {req.problem_type}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>

                    {req.description && (
                      <p className="text-xs text-[#475569] italic max-w-lg">
                        "{req.description}"
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569] pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(req.created_at).toLocaleDateString()}{' '}
                        {new Date(req.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {req.mechanic_name && (
                        <span className="text-[#0F172A] font-medium inline-flex flex-wrap items-center gap-2">
                          <span>
                            Mechanic: {req.mechanic_name}{' '}
                            {req.garage_name ? `(${req.garage_name})` : ''}
                          </span>
                          {(req.mechanic_total_reviews ?? 0) > 0 && (
                            <RatingBadge
                              averageRating={req.mechanic_average_rating}
                              totalReviews={req.mechanic_total_reviews}
                            />
                          )}
                        </span>
                      )}
                    </div>

                    {req.status === 'completed' && req.review && (
                      <div className="pt-2 max-w-md">
                        <SubmittedReviewBadge review={req.review} compact />
                      </div>
                    )}
                  </div>

                  <div className="text-left sm:text-right sm:self-center shrink-0 flex flex-col sm:items-end gap-2">
                    <div>
                      <div className="font-display text-base font-bold text-[#047857]">
                        ৳{req.agreed_charge || req.offered_charge}
                      </div>
                      <span className="text-[11px] text-[#475569]">Service Charge</span>
                    </div>

                    {req.status === 'completed' && !req.review && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setReviewTarget(req)}
                        className="bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold rounded-xl gap-1.5 shadow-xs"
                      >
                        <Star className="w-3.5 h-3.5 fill-white" />
                        Leave a Review
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between text-xs text-[#475569]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-2 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {reviewTarget && (
        <ReviewModal
          isOpen={!!reviewTarget}
          requestId={reviewTarget.id}
          title="Leave a Review"
          subtitle={
            reviewTarget.mechanic_name
              ? `${reviewTarget.mechanic_name}${
                  reviewTarget.garage_name ? ` • ${reviewTarget.garage_name}` : ''
                }`
              : `${reviewTarget.vehicle_type} • ${reviewTarget.problem_type}`
          }
          onClose={() => setReviewTarget(null)}
          onSubmitted={(review) => handleReviewSubmitted(reviewTarget.id, review)}
        />
      )}
    </div>
  );
};

export default CustomerHistory;
