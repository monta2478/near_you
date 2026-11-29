import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { LogOut, ShieldCheck } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
          <span className="font-bold text-xl">NearYou Admin Panel</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-300">
            {user?.full_name} ({user?.phone})
          </span>
          <Button variant="outline" size="sm" onClick={logout} className="text-slate-900 bg-white hover:bg-slate-100 gap-1.5">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full p-6 flex-1">
        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-800">Admin Control Center</h2>
          <p className="text-sm text-slate-500 mt-1">Review NID submissions, manage verifications, and inspect platform state.</p>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
