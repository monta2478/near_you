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
} from 'lucide-react';

export const CustomerDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeRequest, setActiveRequest] = useState<ServiceRequest | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // Poll for active request every 4 seconds
  const checkActiveRequest = useCallback(async () => {
    try {
      const res = await requestApi.getActive();
      setActiveRequest(res.data.data);
    } catch (err) {
      // Ignore background poll errors
    } finally {
      setInitialLoading(false);
    }
  }, []);

  usePolling(checkActiveRequest, 4000, true);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            NearYou Customer
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/customer/history">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-600 text-xs">
              <History className="w-4 h-4" />
              <span>History</span>
            </Button>
          </Link>

          <Link to="/customer/profile">
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700 text-xs">
              <UserIcon className="w-4 h-4" />
              <span>{user?.full_name?.split(' ')[0] || 'Profile'}</span>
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

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto w-full p-6 flex-1 space-y-6">
        {initialLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-sm">Connecting to NearYou roadside network...</span>
          </div>
        ) : activeRequest ? (
          /* Show Live Active Request View (searching, accepted, or recently ended) */
          <ActiveRequestCard
            request={activeRequest}
            onRefresh={checkActiveRequest}
            onRequestEnded={() => setActiveRequest(null)}
          />
        ) : (
          /* Show Request Creation Form */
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
