import React, { useState, useEffect } from 'react';
import { requestApi } from '../../api/requestApi';
import { DhakaThanaSelect } from '../../components/common/DhakaThanaSelect';
import { Button } from '../../components/ui/button';
import {
  Car,
  AlertCircle,
  MapPin,
  Compass,
  Loader2,
  DollarSign,
  FileText,
  ArrowRight,
} from 'lucide-react';

const VEHICLE_TYPES = [
  { id: 'bike', label: 'Motorcycle / Bike' },
  { id: 'car', label: 'Private Car' },
  { id: 'cng', label: 'CNG Auto-rickshaw' },
  { id: 'microbus', label: 'Microbus / Van' },
  { id: 'truck', label: 'Truck / Pickup' },
  { id: 'other', label: 'Other Vehicle' },
];

const PROBLEM_TYPES = [
  { id: 'engine', label: "Engine Issue / Won't Start" },
  { id: 'battery', label: 'Dead Battery / Jumpstart' },
  { id: 'tyre', label: 'Punctured Tyre / Flat' },
  { id: 'fuel', label: 'Out of Fuel' },
  { id: 'brake', label: 'Brake Problem' },
  { id: 'electrical', label: 'Electrical / Wiring' },
  { id: 'towing', label: 'Towing Needed' },
  { id: 'other', label: 'Other Breakdown' },
];

interface NewRequestFormProps {
  defaultLat?: number | null;
  defaultLng?: number | null;
  defaultAreaId?: number | null;
  defaultLocationLabel?: string | null;
  onRequestCreated: () => Promise<void> | void;
}

export const NewRequestForm: React.FC<NewRequestFormProps> = ({
  defaultLat,
  defaultLng,
  defaultAreaId,
  defaultLocationLabel,
  onRequestCreated,
}) => {
  const [vehicleType, setVehicleType] = useState<string>('car');
  const [problemType, setProblemType] = useState<string>('engine');
  const [description, setDescription] = useState('');
  const [offeredCharge, setOfferedCharge] = useState<number | string>(500);

  const [customLat, setCustomLat] = useState<number | null>(
    defaultLat !== null && defaultLat !== undefined ? Number(defaultLat) : null
  );
  const [customLng, setCustomLng] = useState<number | null>(
    defaultLng !== null && defaultLng !== undefined ? Number(defaultLng) : null
  );
  const [manualLocationSet, setManualLocationSet] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [selectedThanaName, setSelectedThanaName] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(defaultAreaId ?? null);

  useEffect(() => {
    if (!manualLocationSet) {
      setCustomLat(
        defaultLat !== null && defaultLat !== undefined ? Number(defaultLat) : null
      );
      setCustomLng(
        defaultLng !== null && defaultLng !== undefined ? Number(defaultLng) : null
      );
      setSelectedAreaId(defaultAreaId ?? null);
    }
  }, [defaultLat, defaultLng, defaultAreaId, manualLocationSet]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLoading(true);
    setGeoMsg(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setManualLocationSet(true);
        setSelectedThanaName('');
        setSelectedAreaId(defaultAreaId ?? null);
        setCustomLat(pos.coords.latitude);
        setCustomLng(pos.coords.longitude);
        setGeoLoading(false);
        setGeoMsg('GPS coordinates captured!');
      },
      (err) => {
        setGeoLoading(false);
        setGeoMsg(`Could not get GPS location (${err.message}). Using saved area coordinates.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const chargeNum = Number(offeredCharge);
    if (!chargeNum || chargeNum <= 0) {
      setErrorMsg('Please offer a valid charge (> 0 BDT).');
      return;
    }

    try {
      setLoading(true);

      const finalLat = customLat;
      const finalLng = customLng;
      const finalAreaId = selectedAreaId ?? defaultAreaId;

      if (!finalLat || !finalLng) {
        setErrorMsg('Location is required. Please use GPS or select your Dhaka Thana.');
        setLoading(false);
        return;
      }

      await requestApi.create({
        vehicle_type: vehicleType as any,
        problem_type: problemType as any,
        description: description.trim() || undefined,
        offered_charge: chargeNum,
        latitude: Number(finalLat),
        longitude: Number(finalLng),
        area_id: finalAreaId || undefined,
      });

      await onRequestCreated();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to submit service request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-[#FFF7ED] text-[#F97316] border border-orange-200 rounded-2xl shrink-0">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Request Roadside Assistance
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Connect sequentially with the closest verified workshop within 5 km.
            </p>
          </div>
        </div>
        <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857] border border-emerald-200">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857] animate-pulse" />
          90s Match Window
        </span>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vehicle Type */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-2.5">
            Vehicle Type <span className="text-[#F97316]">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {VEHICLE_TYPES.map((v) => (
              <button
                type="button"
                key={v.id}
                onClick={() => setVehicleType(v.id)}
                className={`p-3 rounded-xl border text-xs font-semibold text-left transition ${
                  vehicleType === v.id
                    ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]'
                    : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Problem Type */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-2.5">
            Breakdown Issue <span className="text-[#F97316]">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PROBLEM_TYPES.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setProblemType(p.id)}
                className={`p-3 rounded-xl border text-xs font-semibold text-left transition ${
                  problemType === p.id
                    ? 'border-[#F97316] bg-[#FFF7ED] text-[#EA580C] ring-1 ring-[#F97316]'
                    : 'border-slate-200 bg-white text-[#475569] hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#047857]" />
            Description / Symptoms (Optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Engine stalled near police box, strange clinking noise..."
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
          />
        </div>

        {/* Offered Charge */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-[#047857]" />
            Offered Service Charge (BDT) <span className="text-[#F97316]">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              min="100"
              max="1000000"
              required
              value={offeredCharge}
              onChange={(e) => setOfferedCharge(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
            />
            <span className="absolute left-3.5 top-2.5 text-sm font-bold text-[#047857]">৳</span>
          </div>
          <p className="text-xs text-[#475569] mt-1.5">
            Suggested emergency offer: ৳300 – ৳1,000 BDT depending on breakdown severity.
          </p>
        </div>

        {/* Location Picker / Geolocation */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#047857]" />
              Service Location
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                disabled={geoLoading}
                className="gap-1.5 text-xs rounded-xl border-emerald-200 bg-[#ECFDF5] text-[#047857] hover:bg-emerald-100"
              >
                {geoLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Compass className="w-3.5 h-3.5" />
                )}
                Use GPS Location
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowLocationPicker(!showLocationPicker)}
                className="text-xs text-[#475569] hover:text-[#0F172A] rounded-xl"
              >
                {showLocationPicker ? 'Hide Manual Area' : 'Select Area'}
              </Button>
            </div>
          </div>

          {geoMsg && <p className="text-xs font-medium text-[#047857] mb-2">{geoMsg}</p>}

          {(selectedThanaName || (customLat && customLng)) && (
            <div className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 mb-3">
              <span>
                {selectedThanaName
                  ? `Selected Area: ${selectedThanaName}, Dhaka`
                  : defaultLocationLabel && !manualLocationSet
                  ? `Saved Area: ${defaultLocationLabel}`
                  : 'Target Coordinates:'}
              </span>
              {customLat && customLng && (
                <span className="font-mono font-semibold text-[#0F172A]">
                  {Number(customLat).toFixed(5)}, {Number(customLng).toFixed(5)}
                </span>
              )}
            </div>
          )}

          {showLocationPicker && (
            <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Select Dhaka Thana / Area
                </label>
                <span className="text-[11px] font-medium text-[#047857]">50 DMP Thanas</span>
              </div>
              <DhakaThanaSelect
                value={selectedThanaName}
                onChange={({ thanaName, areaId, lat, lng }) => {
                  setSelectedThanaName(thanaName);
                  setSelectedAreaId(areaId);
                  if (lat !== null && lng !== null) {
                    setManualLocationSet(true);
                    setCustomLat(lat);
                    setCustomLng(lng);
                    setGeoMsg(null);
                  }
                }}
              />
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="pt-4 flex justify-end">
          <Button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-[#F97316] hover:bg-[#EA580C] text-white min-w-[200px] h-11 font-semibold text-sm rounded-xl shadow-md shadow-orange-600/15 gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Dispatch Nearest Mechanic</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default NewRequestForm;
