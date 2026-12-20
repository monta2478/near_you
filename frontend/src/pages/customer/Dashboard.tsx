import React, { useState, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ServiceRequest, requestApi } from '../../api/requestApi';
import usePolling from '../../hooks/usePolling';
import NewRequestForm from './NewRequestForm';
import ActiveRequestCard from './ActiveRequestCard';
import { Loader2 } from 'lucide-react';

export const CustomerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeRequest, setActiveRequest] = useState<ServiceRequest | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const dismissedTerminalIdRef = useRef<string | null>(null);

  const checkActiveRequest = useCallback(async () => {
    try {
      const res = await requestApi.getActive();
      const latest = res.data.data;

      if (
        latest &&
        ['completed', 'cancelled', 'expired'].includes(latest.status) &&
        latest.id === dismissedTerminalIdRef.current
      ) {
        setActiveRequest(null);
      } else {
        setActiveRequest(latest);
      }
    } catch {
      // Ignore background poll errors
    } finally {
      setInitialLoading(false);
    }
  }, []);

  const isLiveRequest =
    activeRequest?.status === 'searching' || activeRequest?.status === 'accepted';

  usePolling(checkActiveRequest, 4000, initialLoading || isLiveRequest);

  const handleRequestEnded = () => {
    if (activeRequest?.id) {
      dismissedTerminalIdRef.current = activeRequest.id;
    }
    setActiveRequest(null);
  };

  const handleRequestCreated = async () => {
    dismissedTerminalIdRef.current = null;
    await checkActiveRequest();
  };

  const savedAreaLabel = [user?.area_name, user?.thana_name, user?.district_name]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="flex-1 bg-[#F8FAFC] flex flex-col">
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
            onRequestEnded={handleRequestEnded}
          />
        ) : (
          <NewRequestForm
            defaultLat={user?.latitude}
            defaultLng={user?.longitude}
            defaultAreaId={user?.area_id}
            defaultLocationLabel={savedAreaLabel || null}
            onRequestCreated={handleRequestCreated}
          />
        )}
      </main>
    </div>
  );
};

export default CustomerDashboard;
