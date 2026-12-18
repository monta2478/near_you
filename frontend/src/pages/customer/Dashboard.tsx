import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ServiceRequest, requestApi } from '../../api/requestApi';
import usePolling from '../../hooks/usePolling';
import NewRequestForm from './NewRequestForm';
import ActiveRequestCard from './ActiveRequestCard';
import { Button } from '../../components/ui/button';
import {
  Wrench,
  User as UserIcon,
  LogOut,
  History,
  Loader2,
  Menu,
  X,
  AlertCircle,
} from 'lucide-react';

export const CustomerDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeRequest, setActiveRequest] = useState<ServiceRequest | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const checkActiveRequest = useCallback(async () => {
    try {
      const res = await requestApi.getActive();
      setActiveRequest(res.data.data);
    } catch {
      // Ignore background poll errors
    } finally {
      setInitialLoading(false);
    }
  }, []);

  usePolling(checkActiveRequest, 4000, true);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Sticky Glassmorphic Navbar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center gap-4">
          <Link to="/customer" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-center text-[#047857]">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg text-[#0F172A]">
                Near<span className="text-[#047857]">You</span>
              </span>
              <span className="ml-2 hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#ECFDF5] text-[#047857] border border-emerald-200">
                Driver
              </span>
            </div>
          </Link>

          <div className="hidden sm:flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF7ED] text-[#EA580C] border border-orange-200 mr-1">
              <AlertCircle className="w-3.5 h-3.5" />
              SOS Ready
            </span>

            <Link to="/customer/history">
              <Button variant="ghost" size="sm" className="gap-1.5 text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5] text-xs rounded-xl">
                <History className="w-4 h-4" />
                <span>History</span>
              </Button>
            </Link>

            <Link to="/customer/profile">
              <Button variant="ghost" size="sm" className="gap-1.5 text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5] text-xs rounded-xl">
                <UserIcon className="w-4 h-4" />
                <span>{user?.full_name?.split(' ')[0] || 'Profile'}</span>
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
            <Link to="/customer/history" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 text-sm text-[#475569]">
                <History className="w-4 h-4" /> Request History
              </Button>
            </Link>
            <Link to="/customer/profile" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start gap-2 text-sm text-[#0F172A]">
                <UserIcon className="w-4 h-4" /> Profile ({user?.full_name?.split(' ')[0]})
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

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto w-full p-4 sm:p-6 flex-1 space-y-6">
        {initialLoading ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] py-24 flex flex-col items-center justify-center text-[#475569] gap-3 shadow-sm">
            <Loader2 className="w-8 h-8 animate-spin text-[#047857]" />
            <span className="text-sm font-medium">Connecting to NearYou roadside network...</span>
          </div>
        ) : activeRequest ? (
          <ActiveRequestCard
            request={activeRequest}
            onRefresh={checkActiveRequest}
            onRequestEnded={() => setActiveRequest(null)}
          />
        ) : (
          <NewRequestForm
            defaultLat={user?.latitude}
            defaultLng={user?.longitude}
            defaultAreaId={user?.area_id}
            onRequestCreated={checkActiveRequest}
          />
        )}
      </main>
    </div>
  );
};

export default CustomerDashboard;
