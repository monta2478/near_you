import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { LogOut, User as UserIcon, MapPin, Wrench } from 'lucide-react';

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
          <span className="text-sm font-medium text-slate-700">
            Welcome, {user?.full_name}
          </span>
          <Button variant="outline" size="sm" onClick={logout} className="gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto w-full p-6 flex-1">
        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <div className="flex items-center gap-3 border-b pb-4 mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <UserIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">{user?.full_name}</h2>
              <p className="text-sm text-slate-500">Customer Account • {user?.phone}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
            <div className="p-4 bg-slate-50 rounded-lg flex items-start gap-3">
              <MapPin className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-700">Location Coordinates</p>
                <p className="text-xs text-slate-500 mt-1">
                  Latitude: {user?.latitude ?? 'N/A'}, Longitude: {user?.longitude ?? 'N/A'}
                </p>
                <p className="text-xs text-slate-500">{user?.address_line || 'No address specified'}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg flex flex-col justify-center">
              <p className="font-semibold text-slate-700">Role Status</p>
              <p className="text-xs text-emerald-600 font-medium mt-1">Active Customer</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerDashboard;
