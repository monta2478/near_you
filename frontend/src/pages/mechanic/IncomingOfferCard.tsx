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
    <div className="bg-white rounded-2xl border-2 border-[#F97316] p-6 sm:p-8 shadow-xl shadow-orange-500/10 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Top Urgency Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-orange-100">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F97316] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F97316]" />
          </span>
          <h3 className="font-display font-bold text-base sm:text-lg text-[#0F172A] flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#F97316]" />
            New Roadside Breakdown Offer
          </h3>
        </div>

        {/* Warm Orange Countdown Timer */}
        <div
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono font-bold text-xs border ${
            secondsLeft < 20
              ? 'bg-[#F97316] text-white border-[#EA580C] animate-pulse'
              : 'bg-[#FFF7ED] text-[#EA580C] border-orange-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{secondsLeft}s left</span>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Breakdown Details (Privacy Rule: First name only, NO phone) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 py-5 text-sm">
        <div className="space-y-3">
          <div>
            <span className="text-xs font-medium text-[#475569] block">Customer</span>
            <span className="font-display font-bold text-[#0F172A] text-lg">
              {offer.customer_name}
            </span>
          </div>

          <div>
            <span className="text-xs font-medium text-[#475569] block mb-0.5">
              Vehicle & Problem
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] capitalize bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1.5 rounded-xl">
              <Car className="w-4 h-4 text-[#047857]" />
              {offer.vehicle_type} • {offer.problem_type}
            </span>
          </div>

          {offer.description && (
            <div>
              <span className="text-xs font-medium text-[#475569] block">Problem Notes</span>
              <p className="text-xs text-[#475569] italic mt-0.5">"{offer.description}"</p>
            </div>
          )}
        </div>

        <div className="space-y-3 sm:text-right flex flex-col sm:items-end justify-between">
          <div>
            <span className="text-xs font-medium text-[#475569] block">Offered Charge</span>
            <span className="font-display text-3xl font-extrabold text-[#047857]">
              ৳{offer.offered_charge}
            </span>
          </div>

          <div>
            <span className="text-xs font-medium text-[#475569] block">Distance to Customer</span>
            <span className="font-bold text-[#0F172A] flex items-center gap-1 sm:justify-end mt-0.5">
              <MapPin className="w-4 h-4 text-[#F97316]" />
              {Number(offer.distance_km).toFixed(1)} km away
            </span>
            {offer.area_name && (
              <span className="text-xs text-[#475569] block">Near {offer.area_name}</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={actionLoading}
          onClick={handleReject}
          className="w-full sm:w-auto text-[#475569] border-slate-300 hover:text-[#0F172A] hover:bg-slate-50 gap-1.5 text-xs px-5 rounded-xl"
        >
          <X className="w-4 h-4" /> Decline Offer
        </Button>

        <Button
          type="button"
          disabled={actionLoading || isExpired}
          onClick={handleAccept}
          className="w-full sm:w-auto bg-[#047857] hover:bg-[#065F46] text-white gap-2 font-bold px-7 h-11 rounded-xl shadow-md shadow-emerald-900/15 text-sm"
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
