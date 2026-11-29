import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { LogOut, Wrench, ShieldAlert, CheckCircle, Clock } from 'lucide-react';

export const MechanicDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const profile = user?.mechanic_profile;

  const getNidBadge = (status?: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
            <CheckCircle className="w-3.5 h-3.5" /> Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
            <Clock className="w-3.5 h-3.5" /> Verification Pending
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
            <ShieldAlert className="w-3.5 h-3.5" /> NID Not Submitted
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            NearYou Mechanic Portal
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-700">
            {profile?.garage_name || user?.full_name}
          </span>
          <Button variant="outline" size="sm" onClick={logout} className="gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto w-full p-6 flex-1">
        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{user?.full_name}</h2>
              <p className="text-sm text-slate-500">{profile?.garage_name} • {user?.phone}</p>
            </div>
            {getNidBadge(profile?.nid_status)}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="font-semibold text-slate-700">Garage Details</p>
              <p className="text-xs text-slate-500 mt-1">Experience: {profile?.experience_years ?? 0} years</p>
              <p className="text-xs text-slate-500">
                Vehicles Supported: {profile?.vehicle_types ? profile.vehicle_types.join(', ') : 'None'}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="font-semibold text-slate-700">Availability</p>
              <p className="text-xs mt-1 font-medium text-slate-600">
                {profile?.is_available ? '🟢 Available for Jobs' : '⚪ Currently Unavailable'}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MechanicDashboard;
