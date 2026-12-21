import React, { useState } from 'react';
import { Star, X, Loader2, AlertCircle, MessageSquareQuote } from 'lucide-react';
import { Button } from '../ui/button';
import { ReviewItem, reviewApi } from '../../api/reviewApi';

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

interface RatingBadgeProps {
  averageRating?: number;
  totalReviews?: number;
  className?: string;
}

export const RatingBadge: React.FC<RatingBadgeProps> = ({
  averageRating = 0,
  totalReviews = 0,
  className = '',
}) => {
  const hasReviews = totalReviews > 0;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        hasReviews
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-slate-50 text-[#475569] border-slate-200'
      } ${className}`}
    >
      <Star
        className={`w-3.5 h-3.5 ${
          hasReviews ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-400'
        }`}
      />
      {hasReviews ? (
        <span>
          {Number(averageRating).toFixed(1)} <span className="font-normal text-amber-700/80">({totalReviews})</span>
        </span>
      ) : (
        <span>New (0)</span>
      )}
    </span>
  );
};

interface SubmittedReviewBadgeProps {
  review: ReviewItem;
  compact?: boolean;
}

export const SubmittedReviewBadge: React.FC<SubmittedReviewBadgeProps> = ({
  review,
  compact = false,
}) => {
  return (
    <div
      className={`rounded-xl border border-emerald-200 bg-[#ECFDF5]/70 text-left ${
        compact ? 'px-3 py-2' : 'p-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`w-3.5 h-3.5 ${
                star <= review.rating
                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                  : 'text-slate-300'
              }`}
            />
          ))}
          <span className="ml-1.5 text-xs font-bold text-[#047857]">
            {review.rating}/5 Rated
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#047857]/80">
          Reviewed
        </span>
      </div>
      {review.comment && (
        <p className="mt-1.5 text-xs text-[#0F172A] flex items-start gap-1.5 italic">
          <MessageSquareQuote className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
          <span>"{review.comment}"</span>
        </p>
      )}
    </div>
  );
};

interface ReviewModalProps {
  isOpen: boolean;
  requestId: string;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onSubmitted: (review: ReviewItem) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  requestId,
  title = 'Rate Your Mechanic',
  subtitle,
  onClose,
  onSubmitted,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeStarValue = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (rating < 1 || rating > 5) {
      setErrorMsg('Please select a rating between 1 and 5 stars.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await reviewApi.create({
        request_id: requestId,
        rating,
        comment: comment.trim() || undefined,
      });
      onSubmitted(res.data.data);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.error?.message ||
          'Failed to submit review. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#E2E8F0] space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">{title}</h3>
            {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition"
            aria-label="Close review modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-2">
              Select Star Rating <span className="text-[#F97316]">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const isActive = star <= activeStarValue;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-xl hover:bg-amber-50 transition focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                    aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`w-7 h-7 transition ${
                        isActive
                          ? 'fill-[#F97316] text-[#F97316] scale-105'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs font-semibold text-[#EA580C]">
                {RATING_LABELS[activeStarValue]} ({activeStarValue}/5)
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Written Review (Optional)
              </label>
              <span className="text-[11px] text-[#475569]">{comment.length}/500</span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how fast the mechanic arrived, repair quality, or professionalism..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={submitting}
              className="text-xs rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold rounded-xl min-w-[125px] gap-1.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Review</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewModal;
