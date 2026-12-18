import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi } from '../../api/profileApi';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ArrowLeft,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

export const NidSubmit: React.FC = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const profile = user?.mechanic_profile;

  const [nidNumber, setNidNumber] = useState('');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [existingStatus, setExistingStatus] = useState<any>(null);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await mechanicApi.getNidStatus();
        setExistingStatus(res.data.data);
      } catch {
        // Ignore initial fetch error
      }
    };
    fetchStatus();
  }, []);

  useEffect(() => {
    return () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      if (backPreview) URL.revokeObjectURL(backPreview);
    };
  }, [frontPreview, backPreview]);

  const handleFileChange = (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setErrorMsg('Only JPEG and PNG images are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size cannot exceed 5MB.');
      return;
    }

    setErrorMsg(null);
    const previewUrl = URL.createObjectURL(file);

    if (side === 'front') {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      setFrontFile(file);
      setFrontPreview(previewUrl);
    } else {
      if (backPreview) URL.revokeObjectURL(backPreview);
      setBackFile(file);
      setBackPreview(previewUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanNid = nidNumber.trim();
    if (!/^\d{10}$|^\d{13}$|^\d{17}$/.test(cleanNid)) {
      setErrorMsg('NID number must be exactly 10, 13, or 17 digits.');
      return;
    }

    if (!frontFile || !backFile) {
      setErrorMsg('Please upload both front and back photos of your NID card.');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('nid_number', cleanNid);
      formData.append('front', frontFile);
      formData.append('back', backFile);

      await mechanicApi.submitNid(formData);

      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          mechanic_profile: {
            ...prev.mechanic_profile!,
            nid_status: 'pending',
            is_available: false,
          },
        };
      });

      navigate('/mechanic');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to submit NID');
    } finally {
      setLoading(false);
    }
  };

  const currentStatus = existingStatus?.nid_status || profile?.nid_status || 'not_submitted';
  const isSubmissionBlocked = currentStatus === 'pending' || currentStatus === 'approved';

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/mechanic"
            className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#047857] font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <StatusBadge status={currentStatus} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-6 sm:p-8">
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5 mb-6">
            <div className="p-3 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-2xl">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                National ID (NID) Verification
              </h2>
              <p className="text-xs sm:text-sm text-[#475569]">
                Submit your Bangladesh Smart/Regular NID card for identity approval
              </p>
            </div>
          </div>

          {currentStatus === 'pending' && (
            <div className="p-4 bg-[#FFF7ED] border border-orange-200 text-[#0F172A] rounded-xl mb-6 text-sm">
              <h4 className="font-display font-bold text-[#EA580C] mb-1">
                Your NID is under review
              </h4>
              <p className="text-xs sm:text-sm text-[#475569]">
                Our team is verifying your document. You will be notified once reviewed. You cannot submit again while pending.
              </p>
            </div>
          )}

          {currentStatus === 'approved' && (
            <div className="p-4 bg-[#ECFDF5] border border-emerald-200 text-[#0F172A] rounded-xl mb-6 text-sm">
              <h4 className="font-display font-bold text-[#047857] mb-1">
                Your NID is approved
              </h4>
              <p className="text-xs sm:text-sm text-[#475569]">
                Your mechanic account is fully verified. You can toggle availability on your dashboard and accept job requests.
              </p>
            </div>
          )}

          {currentStatus === 'rejected' && existingStatus?.verification?.reject_reason && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl mb-6 text-sm">
              <h4 className="font-display font-bold text-rose-900 mb-1">
                Previous submission was rejected
              </h4>
              <p className="mb-1 text-xs sm:text-sm">
                <span className="font-semibold">Reason: </span>
                {existingStatus.verification.reject_reason}
              </p>
              <p className="text-xs text-rose-700">
                Please provide a clear, unobstructed photograph of your official NID card below.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2.5 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!isSubmissionBlocked ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                  NID Card Number <span className="text-[#F97316]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 19901234567890 (10, 13, or 17 digits)"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                />
                <p className="text-xs text-[#475569] mt-1.5">
                  Digits only. Stored securely with AES-256-GCM encryption.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Front Side Photo <span className="text-[#F97316]">*</span>
                  </label>
                  <input
                    type="file"
                    ref={frontInputRef}
                    accept="image/jpeg,image/png"
                    onChange={(e) => handleFileChange('front', e)}
                    className="hidden"
                  />
                  <div
                    onClick={() => frontInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition hover:bg-[#F8FAFC] flex flex-col items-center justify-center min-h-[168px] ${
                      frontPreview
                        ? 'border-[#047857] bg-[#ECFDF5]/40'
                        : 'border-slate-300'
                    }`}
                  >
                    {frontPreview ? (
                      <div className="relative w-full">
                        <img
                          src={frontPreview}
                          alt="NID Front Preview"
                          className="max-h-32 mx-auto rounded-lg object-contain"
                        />
                        <span className="text-xs text-[#047857] font-semibold mt-2 flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Front Loaded (Replace)
                        </span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                        <span className="text-xs font-semibold text-[#0F172A]">
                          Click to upload Front photo
                        </span>
                        <span className="text-[11px] text-[#475569] mt-0.5">
                          JPEG or PNG up to 5MB
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Back Side Photo <span className="text-[#F97316]">*</span>
                  </label>
                  <input
                    type="file"
                    ref={backInputRef}
                    accept="image/jpeg,image/png"
                    onChange={(e) => handleFileChange('back', e)}
                    className="hidden"
                  />
                  <div
                    onClick={() => backInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition hover:bg-[#F8FAFC] flex flex-col items-center justify-center min-h-[168px] ${
                      backPreview
                        ? 'border-[#047857] bg-[#ECFDF5]/40'
                        : 'border-slate-300'
                    }`}
                  >
                    {backPreview ? (
                      <div className="relative w-full">
                        <img
                          src={backPreview}
                          alt="NID Back Preview"
                          className="max-h-32 mx-auto rounded-lg object-contain"
                        />
                        <span className="text-xs text-[#047857] font-semibold mt-2 flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Back Loaded (Replace)
                        </span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                        <span className="text-xs font-semibold text-[#0F172A]">
                          Click to upload Back photo
                        </span>
                        <span className="text-[11px] text-[#475569] mt-0.5">
                          JPEG or PNG up to 5MB
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-[#047857] hover:bg-[#065F46] text-white gap-1.5 min-w-[160px] rounded-xl shadow-sm"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Submit for Review
                    </>
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="pt-4 flex justify-end">
              <Link to="/mechanic">
                <Button variant="outline" className="rounded-xl">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NidSubmit;
