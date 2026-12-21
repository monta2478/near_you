import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi, IncomingDispatch, ActiveJob } from '../../api/mechanicApi';
import { profileApi, mechanicApi as profileMechanicApi } from '../../api/profileApi';
import { reviewApi, MechanicReviewsResponse } from '../../api/reviewApi';
import usePolling from '../../hooks/usePolling';
import IncomingOfferCard from './IncomingOfferCard';
import ActiveJobCard from './ActiveJobCard';
import { Button } from '../../components/ui/button';
import { NidBanner } from '../../components/common/NidBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { RatingBadge } from '../../components/common/ReviewModal';
import {
  Wrench,
  Power,
  ShieldCheck,
  AlertCircle,
  Clock,
  Loader2,
  Star,
} from 'lucide-react';

export const MechanicDashboard: React.FC = () => {
  const { user, setUser } = useAuth();
  const profile = user?.mechanic_profile;

  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available || false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [incomingOffer, setIncomingOffer] = useState<IncomingDispatch | null>(null);
  const [activeJob, setActiveJob] = useState<ActiveJob | null>(null);
  const [nidData, setNidData] = useState<any>(null);
  const [reviewsData, setReviewsData] = useState<MechanicReviewsResponse | null>(null);

  const currentNidStatus = nidData?.nid_status || profile?.nid_status || 'not_submitted';
  const rejectReason = nidData?.verification?.reject_reason;

  const syncNidAndProfile = useCallback(async () => {
    try {
      const [meRes, nidRes, revRes] = await Promise.all([
        profileApi.getMe(),
        profileMechanicApi.getNidStatus(),
        user?.id ? reviewApi.getMechanicReviews(user.id).catch(() => null) : Promise.resolve(null),
      ]);

      const freshUser = meRes.data.data;
      const freshNid = nidRes.data.data;

      if (freshNid) {
        setNidData(freshNid);
      }

      if (revRes?.data?.data) {
        setReviewsData(revRes.data.data);
      }

      if (freshUser) {
        setUser(freshUser);
        if (freshUser.mechanic_profile) {
          setIsAvailable(freshUser.mechanic_profile.is_available);
        }
      }
    } catch {
      // Ignore background sync failure
    }
  }, [setUser, user?.id]);

  useEffect(() => {
    syncNidAndProfile();
  }, [syncNidAndProfile]);

  const pollJobUpdates = useCallback(async () => {
    try {
      let effectiveStatus = currentNidStatus;

      // Only poll NID status while not yet approved; once approved, sync availability & profile automatically
      if (currentNidStatus !== 'approved') {
        const nidRes = await profileMechanicApi.getNidStatus();
        const freshNid = nidRes.data.data;
        if (freshNid) {
          setNidData(freshNid);
          effectiveStatus = freshNid.nid_status;

          if (freshNid.nid_status !== profile?.nid_status) {
            await syncNidAndProfile();
            return;
          }
        }
      }

      const jobRes = await mechanicApi.getActiveJob();
      setActiveJob(jobRes.data.data);

      if (!jobRes.data.data && effectiveStatus === 'approved' && isAvailable) {
        const offerRes = await mechanicApi.getIncoming();
        setIncomingOffer(offerRes.data.data);
      } else {
        setIncomingOffer(null);
      }
    } catch {
      // Ignore background poll errors
    }
  }, [currentNidStatus, isAvailable, profile?.nid_status, syncNidAndProfile]);

  usePolling(pollJobUpdates, 4000, true);

  const handleToggleAvailability = async () => {
    if (currentNidStatus !== 'approved') {
      setErrorMsg('You must have an approved NID before going online.');
      return;
    }

    setErrorMsg(null);
    setToggleLoading(true);
    const targetState = !isAvailable;

    try {
      const res = await profileMechanicApi.setAvailability(targetState);
      setIsAvailable(res.data.data.is_available);
      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          mechanic_profile: {
            ...prev.mechanic_profile!,
            is_available: res.data.data.is_available,
          },
        };
      });
      if (!targetState) {
        setIncomingOffer(null);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to toggle availability');
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F8FAFC] flex flex-col">
      {/* Main Body */}
      <main className="max-w-5xl mx-auto w-full p-4 sm:p-6 flex-1 space-y-6">
        <NidBanner status={currentNidStatus} rejectReason={rejectReason} />

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Priority 1: Active Job */}
        {activeJob && <ActiveJobCard job={activeJob} onJobUpdated={pollJobUpdates} />}

        {/* Priority 2: Incoming Offer */}
        {!activeJob && incomingOffer && (
          <IncomingOfferCard
            offer={incomingOffer}
            onAccepted={pollJobUpdates}
            onRejected={pollJobUpdates}
          />
        )}

        {/* Status & Workshop Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Availability Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
                  Duty Status
                </span>
                <StatusBadge status={currentNidStatus} />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0F172A]">
                {isAvailable ? 'Online & Available' : 'Currently Offline'}
              </h3>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                {isAvailable
                  ? 'Active and receiving nearby roadside assistance requests within 5 km.'
                  : currentNidStatus === 'approved'
                  ? 'Switch online when ready to accept roadside breakdown jobs.'
                  : 'Requires approved NID verification before going online.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Button
                onClick={handleToggleAvailability}
                disabled={toggleLoading || currentNidStatus !== 'approved' || !!activeJob}
                className={`w-full h-10 font-semibold text-xs flex items-center justify-center gap-2 rounded-xl transition ${
                  isAvailable
                    ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                    : 'bg-[#047857] hover:bg-[#065F46] text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {toggleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Power className="w-4 h-4" />
                    {isAvailable ? 'Go Offline' : 'Go Online'}
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Garage Details Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-[#047857] mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-[#ECFDF5] border border-emerald-200">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <h3 className="font-display font-bold text-[#0F172A] text-sm">
                    Garage Information
                  </h3>
                </div>
                <RatingBadge
                  averageRating={reviewsData?.average_rating ?? 0}
                  totalReviews={reviewsData?.total_reviews ?? 0}
                />
              </div>
              <p className="font-display text-base font-bold text-[#0F172A]">
                {profile?.garage_name || 'No Garage Name'}
              </p>
              <div className="mt-2.5 space-y-1 text-xs text-[#475569]">
                <p>
                  <span className="font-medium text-[#0F172A]">Experience:</span>{' '}
                  {profile?.experience_years ?? 0} years
                </p>
                <p>
                  <span className="font-medium text-[#0F172A]">Supported:</span>{' '}
                  <span className="capitalize">
                    {Array.isArray(profile?.vehicle_types)
                      ? profile.vehicle_types.join(', ')
                      : String(profile?.vehicle_types || 'None')}
                  </span>
                </p>
                {user?.area_name && (
                  <p>
                    <span className="font-medium text-[#0F172A]">Location:</span>{' '}
                    {user.area_name}, {user.thana_name}, {user.district_name}
                    {user.address_line ? ` (${user.address_line})` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Link to="/mechanic/profile">
                <Button variant="outline" size="sm" className="w-full text-xs rounded-xl border-slate-200">
                  Edit Garage Info
                </Button>
              </Link>
            </div>
          </div>

          {/* Verification Status Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#047857] mb-3">
                <div className="p-2 rounded-lg bg-[#ECFDF5] border border-emerald-200">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-[#0F172A] text-sm">
                  Identity Verification
                </h3>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                {currentNidStatus === 'approved'
                  ? 'Government NID approved. You are eligible to receive customer dispatch requests.'
                  : currentNidStatus === 'pending'
                  ? 'Your NID submission is currently under review by our admin team.'
                  : 'Please submit your National ID for verification to unlock your account.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Link to="/mechanic/nid">
                <Button variant="outline" size="sm" className="w-full text-xs rounded-xl border-slate-200">
                  {currentNidStatus === 'approved' ? 'View Verification' : 'Manage NID Submission'}
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Polling Activity Card */}
        {!activeJob && !incomingOffer && isAvailable && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-3 shadow-sm">
            <div className="relative w-12 h-12 mx-auto">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#047857] opacity-30" />
              <div className="relative inline-flex rounded-full h-12 w-12 bg-[#ECFDF5] border border-emerald-200 text-[#047857] items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
            </div>
            <h4 className="font-display text-base font-bold text-[#0F172A]">
              Listening for Roadside Assistance Calls...
            </h4>
            <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto">
              You are currently online. When drivers break down within 5 km of your workshop, their request will appear here with a 90-second timer.
            </p>
          </div>
        )}

        {/* Recent Customer Reviews Card */}
        {reviewsData && reviewsData.reviews.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[#F59E0B]">
                  <Star className="w-4 h-4 fill-[#F59E0B]" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#0F172A] text-sm">
                    Customer Reviews & Ratings
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Feedback from completed roadside assistance jobs
                  </p>
                </div>
              </div>
              <RatingBadge
                averageRating={reviewsData.average_rating}
                totalReviews={reviewsData.total_reviews}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {reviewsData.reviews.slice(0, 4).map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {rev.customer_name || 'Customer'}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.comment ? (
                    <p className="text-xs text-[#475569] italic">"{rev.comment}"</p>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">No written comment</p>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="capitalize">
                      {rev.vehicle_type ? `${rev.vehicle_type} • ${rev.problem_type}` : ''}
                    </span>
                    <span>{new Date(rev.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MechanicDashboard;
