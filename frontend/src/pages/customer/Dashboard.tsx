import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { LogOut, User as UserIcon, MapPin, Wrench, Clock, Edit } from 'lucide-react';

export const CustomerDashboard: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            NearYou Customer
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/customer/profile">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700">
              <UserIcon className="w-4 h-4" />
              <span>{user?.full_name}</span>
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

      <main className="max-w-4xl mx-auto w-full p-6 flex-1">
        <div className="bg-white rounded-2xl border p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <UserIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">{user?.full_name}</h2>
                <p className="text-sm text-slate-500">Customer Account • {user?.phone}</p>
              </div>
            </div>
            <Link to="/customer/profile">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Edit className="w-3.5 h-3.5" /> Edit Profile
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">Saved Address</p>
                <p className="text-xs text-slate-500 mt-1">
                  {user?.address_line || 'No street address specified'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Coordinates: {user?.latitude ?? 'N/A'}, {user?.longitude ?? 'N/A'}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
              <Clock className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">Emergency Roadside Assistance</p>
                <p className="text-xs text-slate-500 mt-1">
                  Vehicle breakdown requests, nearest mechanic dispatch, and live tracking will be enabled in Phase 8.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerDashboard;
