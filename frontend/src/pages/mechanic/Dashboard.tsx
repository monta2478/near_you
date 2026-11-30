import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi, IncomingDispatch, ActiveJob } from '../../api/mechanicApi';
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
} from 'lucide-react';
import { profileApi, mechanicApi as profileMechanicApi } from '../../api/profileApi';

export const MechanicDashboard: React.FC = () => {
  const { user, setUser, logout } = useAuth();
  const profile = user?.mechanic_profile;

  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available || false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live polling states
  const [incomingOffer, setIncomingOffer] = useState<IncomingDispatch | null>(null);
  const [activeJob, setActiveJob] = useState<ActiveJob | null>(null);

  const currentNidStatus = profile?.nid_status || 'not_submitted';

  // Sync initial NID info
  useEffect(() => {
    const fetchNidInfo = async () => {
      try {
        const res = await profileApi.getMe();
        if (res.data.data?.mechanic_profile) {
          setIsAvailable(res.data.data.mechanic_profile.is_available);
        }
      } catch (err) {
        // Ignore
      }
    };
    fetchNidInfo();
  }, []);

  // Poll for Active Job & Incoming Offers every 4 seconds
  const pollJobUpdates = useCallback(async () => {
    try {
      // 1. Check if mechanic has an active job in progress
      const jobRes = await mechanicApi.getActiveJob();
      setActiveJob(jobRes.data.data);

      // 2. If no active job and approved + available, poll incoming offers
      if (!jobRes.data.data && currentNidStatus === 'approved' && isAvailable) {
        const offerRes = await mechanicApi.getIncoming();
        setIncomingOffer(offerRes.data.data);
      } else {
        setIncomingOffer(null);
      }
    } catch (err) {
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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            NearYou Mechanic Portal
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/mechanic/history">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-600 text-xs">
              <History className="w-4 h-4" />
              <span>Job History</span>
            </Button>
          </Link>

          <Link to="/mechanic/profile">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700 text-xs">
              <User className="w-4 h-4" />
              <span>{profile?.garage_name || user?.full_name?.split(' ')[0]}</span>
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="gap-1 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-5xl mx-auto w-full p-6 flex-1 space-y-6">
        {/* Persistent NID Banner if not approved */}
        <NidBanner status={currentNidStatus} />

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Priority 1: If Active Job exists, show ActiveJobCard */}
        {activeJob && (
          <ActiveJobCard job={activeJob} onJobUpdated={pollJobUpdates} />
        )}

        {/* Priority 2: If Incoming Offer exists (and no active job), show IncomingOfferCard */}
        {!activeJob && incomingOffer && (
          <IncomingOfferCard
            offer={incomingOffer}
            onAccepted={pollJobUpdates}
            onRejected={pollJobUpdates}
          />
        )}

        {/* Status & Workshop Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Availability Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Duty Status
                </span>
                <StatusBadge status={currentNidStatus} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {isAvailable ? 'Online & Available' : 'Currently Offline'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {isAvailable
                  ? 'Active and receiving nearby roadside assistance requests within 5 km.'
                  : currentNidStatus === 'approved'
                  ? 'Switch online when ready to accept roadside breakdown jobs.'
                  : 'Requires approved NID verification before going online.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t">
              <Button
                onClick={handleToggleAvailability}
                disabled={toggleLoading || currentNidStatus !== 'approved' || !!activeJob}
                className={`w-full py-2 font-semibold text-xs flex items-center justify-center gap-2 transition ${
                  isAvailable
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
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
          <div className="bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 mb-3">
                <Wrench className="w-5 h-5" />
                <h3 className="font-semibold text-slate-900 text-sm">Garage Information</h3>
              </div>
              <p className="text-base font-bold text-slate-800">{profile?.garage_name || 'No Garage Name'}</p>
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p><span className="text-slate-400">Experience:</span> {profile?.experience_years ?? 0} years</p>
                <p>
                  <span className="text-slate-400">Supported:</span>{' '}
                  <span className="capitalize">{profile?.vehicle_types?.join(', ') || 'None'}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t">
              <Link to="/mechanic/profile">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Edit Garage Info
                </Button>
              </Link>
            </div>
          </div>

          {/* Verification Status Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-blue-600 mb-3">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="font-semibold text-slate-900 text-sm">Identity Verification</h3>
              </div>
              <p className="text-xs text-slate-600">
                {currentNidStatus === 'approved'
                  ? 'Government NID approved. You are eligible to receive customer dispatch requests.'
                  : currentNidStatus === 'pending'
                  ? 'Your NID submission is currently under review by our admin team.'
                  : 'Please submit your National ID for verification to unlock your account.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t">
              <Link to="/mechanic/nid">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  {currentNidStatus === 'approved' ? 'View Verification' : 'Manage NID Submission'}
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Polling Activity Card */}
        {!activeJob && !incomingOffer && isAvailable && (
          <div className="bg-white rounded-2xl border p-8 text-center space-y-3 shadow-sm">
            <div className="relative w-12 h-12 mx-auto">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <div className="relative inline-flex rounded-full h-12 w-12 bg-emerald-100 text-emerald-600 items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
            </div>
            <h4 className="text-base font-bold text-slate-800">Listening for Roadside Assistance Calls...</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              You are currently online. When vehicle drivers breakdown within 5 km of your location, their request will appear on your screen with a 90-second countdown.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default MechanicDashboard;
