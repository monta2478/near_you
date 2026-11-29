import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/profileApi';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ArrowLeft,
  Check,
  X,
  ShieldCheck,
  Phone,
  Wrench,
  Calendar,
  AlertTriangle,
  Loader2,
  FileText,
} from 'lucide-react';

export const NidReview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Blob URLs
  const [frontImageUrl, setFrontImageUrl] = useState<string | null>(null);
  const [backImageUrl, setBackImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  // Reject modal state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    if (!id) return;

    let frontBlobUrl: string | null = null;
    let backBlobUrl: string | null = null;

    const fetchDetail = async () => {
      try {
        setLoading(true);
        setErrorMsg(null);
        const res = await adminApi.getNidDetail(id);
        setSubmission(res.data.data);

        // Fetch image blobs
        try {
          const [frontRes, backRes] = await Promise.all([
            adminApi.getNidImageBlob(id, 'front'),
            adminApi.getNidImageBlob(id, 'back'),
          ]);

          frontBlobUrl = URL.createObjectURL(frontRes.data);
          backBlobUrl = URL.createObjectURL(backRes.data);
          setFrontImageUrl(frontBlobUrl);
          setBackImageUrl(backBlobUrl);
        } catch (imgErr) {
          setImageError('Failed to load secure NID image streams');
        }
      } catch (err: any) {
        setErrorMsg(err.response?.data?.error?.message || 'Failed to load submission');
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();

    // Revoke object URLs on unmount
    return () => {
      if (frontBlobUrl) URL.revokeObjectURL(frontBlobUrl);
      if (backBlobUrl) URL.revokeObjectURL(backBlobUrl);
    };
  }, [id]);

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!id) return;

    if (decision === 'rejected' && !rejectReason.trim()) {
      setErrorMsg('Reject reason is required.');
      return;
    }

    try {
      setActionLoading(true);
      setErrorMsg(null);
      await adminApi.reviewNid(id, {
        decision,
        reject_reason: decision === 'rejected' ? rejectReason.trim() : undefined,
      });

      navigate('/admin');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || `Failed to ${decision} NID`);
    } finally {
      setActionLoading(false);
      setShowRejectModal(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="text-sm">Loading submission for review...</span>
      </div>
    );
  }

  if (errorMsg && !submission) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-center">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-rose-600" />
          <h3 className="font-semibold text-lg">Error loading submission</h3>
          <p className="text-sm mt-1">{errorMsg}</p>
          <Link to="/admin" className="mt-4 inline-block">
            <Button variant="outline" size="sm">Back to Queue</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isPending = submission?.status === 'pending';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link to="/admin" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium">
          <ArrowLeft className="w-4 h-4" /> Back to Verification Queue
        </Link>
        <StatusBadge status={submission?.status} />
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Review Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Mechanic & NID details */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b pb-3">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              Mechanic Information
            </h3>

            <div className="mt-4 space-y-3 text-sm">
              <div>
                <span className="text-xs text-slate-400 block">Full Name</span>
                <span className="font-semibold text-slate-800">{submission.mechanic_name}</span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Phone</span>
                <span className="font-mono text-slate-700 flex items-center gap-1.5 mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {submission.mechanic_phone}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Garage</span>
                <span className="font-medium text-slate-700 flex items-center gap-1.5 mt-0.5">
                  <Wrench className="w-3.5 h-3.5 text-slate-400" /> {submission.garage_name}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Experience & Supported Types</span>
                <span className="text-slate-600">
                  {submission.experience_years} years experience ({submission.vehicle_types?.join(', ')})
                </span>
              </div>

              <div className="pt-2 border-t">
                <span className="text-xs text-slate-400 block">Decrypted NID Card Number</span>
                <span className="font-mono text-base font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded inline-block mt-1">
                  {submission.nid_number}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Submitted At</span>
                <span className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(submission.submitted_at).toLocaleString()}
                </span>
              </div>

              {submission.reviewed_at && (
                <div className="pt-2 border-t text-xs text-slate-500">
                  Reviewed by {submission.reviewer_name || 'Admin'} on {new Date(submission.reviewed_at).toLocaleDateString()}
                  {submission.reject_reason && (
                    <div className="mt-1 text-rose-600 bg-rose-50 p-2 rounded">
                      <span className="font-semibold">Reject Reason: </span>
                      {submission.reject_reason}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action buttons (only if status is pending) */}
          {isPending ? (
            <div className="bg-white rounded-xl border p-6 shadow-sm space-y-3">
              <h4 className="text-sm font-semibold text-slate-800">Verification Decision</h4>
              <p className="text-xs text-slate-500">
                Approving this NID will mark the mechanic as verified and enable them to accept jobs.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button
                  onClick={() => handleDecision('approved')}
                  disabled={actionLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs shadow-sm"
                >
                  <Check className="w-4 h-4" /> Approve NID
                </Button>

                <Button
                  onClick={() => setShowRejectModal(true)}
                  disabled={actionLoading}
                  variant="destructive"
                  className="gap-1.5 text-xs shadow-sm"
                >
                  <X className="w-4 h-4" /> Reject NID
                </Button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-xl border p-4 text-xs text-slate-500 text-center">
              This submission was already marked as <span className="font-semibold">{submission.status}</span>.
            </div>
          )}
        </div>

        {/* Right Column: NID Images Preview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b pb-3 mb-4">
              <FileText className="w-5 h-5 text-indigo-600" />
              Uploaded NID Documents
            </h3>

            {imageError ? (
              <div className="p-4 bg-rose-50 text-rose-700 rounded-lg text-sm">{imageError}</div>
            ) : (
              <div className="space-y-6">
                {/* Front Side */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Front Side (Photo & ID Number)
                  </h4>
                  <div className="bg-slate-100 rounded-xl border overflow-hidden p-2 flex items-center justify-center min-h-[220px]">
                    {frontImageUrl ? (
                      <img
                        src={frontImageUrl}
                        alt="NID Front"
                        className="max-h-80 w-auto object-contain rounded"
                      />
                    ) : (
                      <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Back Side */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Back Side (Address & Barcode)
                  </h4>
                  <div className="bg-slate-100 rounded-xl border overflow-hidden p-2 flex items-center justify-center min-h-[220px]">
                    {backImageUrl ? (
                      <img
                        src={backImageUrl}
                        alt="NID Back"
                        className="max-h-80 w-auto object-contain rounded"
                      />
                    ) : (
                      <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Reject NID Submission</h3>
            <p className="text-xs text-slate-500 mb-4">
              Please enter a clear explanation for the mechanic detailing why the submission was rejected (e.g., blurry photo, expired document, wrong side).
            </p>

            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Front image is too blurry to read the NID number. Please re-upload a clear photograph."
              className="w-full p-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 mb-4"
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={actionLoading || !rejectReason.trim()}
                onClick={() => handleDecision('rejected')}
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Rejection'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NidReview;
