import React, { useState, useEffect } from 'react';
import { IncomingDispatch, mechanicApi } from '../../api/mechanicApi';
import { Button } from '../../components/ui/button';
import {
  BellRing,
  Clock,
  Car,
  MapPin,
  Check,
  X,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

interface IncomingOfferCardProps {
  offer: IncomingDispatch;
  onAccepted: () => void;
  onRejected: () => void;
}

export const IncomingOfferCard: React.FC<IncomingOfferCardProps> = ({
  offer,
  onAccepted,
  onRejected,
}) => {
  // Live local countdown timer
  const [secondsLeft, setSecondsLeft] = useState<number>(offer.seconds_left || 90);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSecondsLeft(offer.seconds_left || 90);
  }, [offer.seconds_left, offer.dispatch_id]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const handleAccept = async () => {
    try {
      setActionLoading(true);
      setErrorMsg(null);
      await mechanicApi.acceptDispatch(offer.dispatch_id);
      onAccepted();
    } catch (err: any) {
      if (err.response?.status === 409) {
        setErrorMsg('This request is no longer available or was accepted by another workshop.');
      } else {
        setErrorMsg(err.response?.data?.error?.message || 'Failed to accept request');
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    try {
      setActionLoading(true);
      setErrorMsg(null);
      await mechanicApi.rejectDispatch(offer.dispatch_id);
      onRejected();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to decline request');
    } finally {
      setActionLoading(false);
    }
  };

  const isExpired = secondsLeft <= 0;

  return (
    <div className="bg-white rounded-2xl border-2 border-indigo-500 p-6 sm:p-8 shadow-xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Top Banner with Bell and Timer */}
      <div className="flex items-center justify-between pb-4 border-b">
        <div className="flex items-center gap-2 text-indigo-600">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-600"></span>
          </span>
          <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5">
            <BellRing className="w-5 h-5 text-indigo-600" />
            New Roadside Breakdown Offer!
          </h3>
        </div>

        {/* Seconds left pill */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-mono font-bold text-xs ${
            secondsLeft < 20
              ? 'bg-rose-100 text-rose-700 animate-pulse'
              : 'bg-indigo-50 text-indigo-700'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{secondsLeft}s left</span>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Breakdown Details (Privacy Rule Enforced: First name only, NO phone number) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 text-sm">
        <div className="space-y-2">
          <div>
            <span className="text-xs text-slate-400 block">Customer</span>
            <span className="font-bold text-slate-800 text-base">{offer.customer_name}</span>
          </div>

          <div>
            <span className="text-xs text-slate-400 block">Vehicle & Problem</span>
            <span className="font-semibold text-indigo-900 capitalize flex items-center gap-1.5">
              <Car className="w-4 h-4 text-slate-500" />
              {offer.vehicle_type} • {offer.problem_type}
            </span>
          </div>

          {offer.description && (
            <div>
              <span className="text-xs text-slate-400 block">Problem Notes</span>
              <p className="text-xs text-slate-600 italic">"{offer.description}"</p>
            </div>
          )}
        </div>

        <div className="space-y-2 sm:text-right">
          <div>
            <span className="text-xs text-slate-400 block">Offered Charge</span>
            <span className="text-2xl font-black text-emerald-600">৳{offer.offered_charge}</span>
          </div>

          <div>
            <span className="text-xs text-slate-400 block">Distance to Customer</span>
            <span className="font-bold text-slate-700 flex items-center gap-1 sm:justify-end">
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              {Number(offer.distance_km).toFixed(1)} km away
            </span>
            {offer.area_name && (
              <span className="text-xs text-slate-500 block">Near {offer.area_name}</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-4 border-t flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={actionLoading}
          onClick={handleReject}
          className="text-slate-600 hover:text-slate-900 gap-1.5 text-xs px-4"
        >
          <X className="w-4 h-4" /> Decline
        </Button>

        <Button
          type="button"
          disabled={actionLoading || isExpired}
          onClick={handleAccept}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-bold px-6 shadow-md text-sm"
        >
          {actionLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Check className="w-4 h-4" />
              Accept Job (৳{offer.offered_charge})
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default IncomingOfferCard;
