import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi, IncomingDispatch, ActiveJob } from '../../api/mechanicApi';
import { profileApi, mechanicApi as profileMechanicApi } from '../../api/profileApi';
import usePolling from '../../hooks/usePolling';
import IncomingOfferCard from './IncomingOfferCard';
import ActiveJobCard from './ActiveJobCard';
import { Button } from '../../components/ui/button';
import { NidBanner } from '../../components/common/NidBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  LogOut,
  Wrench,
  User,
  Power,
  ShieldCheck,
  AlertCircle,
  Clock,
  History,
  Loader2,
  Menu,
  X,
} from 'lucide-react';

export const MechanicDashboard: React.FC = () => {
  const { user, setUser, logout } = useAuth();
  const profile = user?.mechanic_profile;

  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available || false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [incomingOffer, setIncomingOffer] = useState<IncomingDispatch | null>(null);
  const [activeJob, setActiveJob] = useState<ActiveJob | null>(null);
  const [nidData, setNidData] = useState<any>(null);

  const currentNidStatus = nidData?.nid_status || profile?.nid_status || 'not_submitted';
  const rejectReason = nidData?.verification?.reject_reason;

  useEffect(() => {
    const syncProfile = async () => {
      try {
        const [meRes, nidRes] = await Promise.all([
          profileApi.getMe(),
          profileMechanicApi.getNidStatus(),
        ]);
        if (meRes.data.data?.mechanic_profile) {
          setIsAvailable(meRes.data.data.mechanic_profile.is_available);
        }
        if (nidRes.data.data) {
          setNidData(nidRes.data.data);
        }
      } catch {
        // Ignore initial background sync failure
      }
    };
    syncProfile();
  }, []);

  const pollJobUpdates = useCallback(async () => {
    try {
      const jobRes = await mechanicApi.getActiveJob();
      setActiveJob(jobRes.data.data);

      if (!jobRes.data.data && currentNidStatus === 'approved' && isAvailable) {
        const offerRes = await mechanicApi.getIncoming();
        setIncomingOffer(offerRes.data.data);
      } else {
        setIncomingOffer(null);
      }
    } catch {
      // Ignore background poll errors
    }
  }, [currentNidStatus, isAvailable]);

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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Sticky Glassmorphic Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center gap-4">
          <Link to="/mechanic" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-center text-[#047857]">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg text-[#0F172A]">
                Near<span className="text-[#047857]">You</span>
              </span>
              <span className="ml-2 hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#ECFDF5] text-[#047857] border border-emerald-200">
                Mechanic Portal
              </span>
            </div>
          </Link>

          <div className="hidden sm:flex items-center gap-2">
            <Link to="/mechanic/history">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5] text-xs rounded-xl"
              >
                <History className="w-4 h-4" />
                <span>Job History</span>
              </Button>
            </Link>

            <Link to="/mechanic/profile">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5] text-xs rounded-xl"
              >
                <User className="w-4 h-4" />
                <span>{profile?.garage_name || user?.full_name?.split(' ')[0]}</span>
              </Button>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="gap-1.5 text-xs rounded-xl border-slate-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="sm:hidden p-2 rounded-xl border border-slate-200 bg-white text-[#0F172A]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 shadow-md">
            <Link to="/mechanic/history" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 text-sm text-[#475569]">
                <History className="w-4 h-4" /> Job History
              </Button>
            </Link>
            <Link to="/mechanic/profile" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 text-sm text-[#0F172A]">
                <User className="w-4 h-4" /> Garage Profile
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={logout}
              className="w-full justify-start gap-2 text-sm text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              <LogOut className="w-4 h-4" /> Logout
            </Button>
          </div>
        )}
      </header>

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
              <div className="flex items-center gap-2 text-[#047857] mb-3">
                <div className="p-2 rounded-lg bg-[#ECFDF5] border border-emerald-200">
                  <Wrench className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-[#0F172A] text-sm">
                  Garage Information
                </h3>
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
                    {profile?.vehicle_types?.join(', ') || 'None'}
                  </span>
                </p>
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
      </main>
    </div>
  );
};

export default MechanicDashboard;
