import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi } from '../../api/profileApi';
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
  Loader2,
} from 'lucide-react';

export const MechanicDashboard: React.FC = () => {
  const { user, setUser, logout } = useAuth();
  const profile = user?.mechanic_profile;

  const [isAvailable, setIsAvailable] = useState<boolean>(profile?.is_available || false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nidData, setNidData] = useState<any>(null);

  useEffect(() => {
    // Sync mechanic profile and NID status
    const fetchNidInfo = async () => {
      try {
        const res = await mechanicApi.getNidStatus();
        setNidData(res.data.data);
      } catch (err) {
        // fail silently on background poll
      }
    };
    fetchNidInfo();
  }, []);

  const currentNidStatus = nidData?.nid_status || profile?.nid_status || 'not_submitted';
  const rejectReason = nidData?.verification?.reject_reason;

  const handleToggleAvailability = async () => {
    if (currentNidStatus !== 'approved') {
      setErrorMsg('You must have an approved NID before going online.');
      return;
    }

    setErrorMsg(null);
    setToggleLoading(true);
    const targetState = !isAvailable;

    try {
      const res = await mechanicApi.setAvailability(targetState);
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
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to toggle availability');
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            NearYou Mechanic Portal
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/mechanic/profile">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700">
              <User className="w-4 h-4" />
              <span>{profile?.garage_name || user?.full_name}</span>
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-5xl mx-auto w-full p-6 flex-1">
        {/* Persistent NID Banner if not approved */}
        <NidBanner status={currentNidStatus} rejectReason={rejectReason} />

        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Availability Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Duty Status</span>
                <StatusBadge status={currentNidStatus} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">
                {isAvailable ? 'Online & Available' : 'Currently Offline'}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {isAvailable
                  ? 'You are active and can receive nearby breakdown requests.'
                  : currentNidStatus === 'approved'
                  ? 'Switch online when you are ready to take roadside assistance jobs.'
                  : 'Requires approved NID verification before going online.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t">
              <Button
                onClick={handleToggleAvailability}
                disabled={toggleLoading || currentNidStatus !== 'approved'}
                className={`w-full py-2.5 font-medium flex items-center justify-center gap-2 transition ${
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
                <h3 className="font-semibold text-slate-900">Garage Information</h3>
              </div>
              <p className="text-lg font-bold text-slate-800">{profile?.garage_name || 'No Garage Name'}</p>
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p><span className="text-slate-400">Experience:</span> {profile?.experience_years ?? 0} years</p>
                <p>
                  <span className="text-slate-400">Supported:</span>{' '}
                  <span className="capitalize">{profile?.vehicle_types?.join(', ') || 'None'}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t">
              <Link to="/mechanic/profile">
                <Button variant="outline" className="w-full text-xs">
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
                <h3 className="font-semibold text-slate-900">Identity Security</h3>
              </div>
              <p className="text-sm text-slate-600">
                {currentNidStatus === 'approved'
                  ? 'Your identity documents are verified by our admin team.'
                  : currentNidStatus === 'pending'
                  ? 'Your submission is queued for review.'
                  : 'Please submit your National ID for verification.'}
              </p>
              {nidData?.verification?.nid_last4 && (
                <p className="text-xs text-slate-400 mt-2">
                  NID Ending in: <span className="font-mono font-medium text-slate-700">••••{nidData.verification.nid_last4}</span>
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t">
              <Link to="/mechanic/nid">
                <Button variant="outline" className="w-full text-xs">
                  {currentNidStatus === 'approved' ? 'View Verification' : 'Manage NID Submission'}
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Phase 7 placeholder notice */}
        <div className="mt-8 bg-slate-100 rounded-xl p-6 text-center border border-dashed border-slate-300">
          <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h4 className="text-sm font-semibold text-slate-700">Live Dispatch & Request Queue</h4>
          <p className="text-xs text-slate-500 mt-1">
            Incoming roadside dispatch requests and live customer assistance jobs will appear here in Phase 7.
          </p>
        </div>
      </main>
    </div>
  );
};

export default MechanicDashboard;
