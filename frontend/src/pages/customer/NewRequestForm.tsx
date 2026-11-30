import React, { useState } from 'react';
import { requestApi } from '../../api/requestApi';
import useLocations from '../../hooks/useLocations';
import { Button } from '../../components/ui/button';
import {
  Car,
  AlertCircle,
  MapPin,
  Compass,
  Loader2,
  DollarSign,
  FileText,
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
  { id: 'engine', label: 'Engine Issue / Won\'t Start' },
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
  onRequestCreated: () => void;
}

export const NewRequestForm: React.FC<NewRequestFormProps> = ({
  defaultLat,
  defaultLng,
  defaultAreaId,
  onRequestCreated,
}) => {
  const [vehicleType, setVehicleType] = useState<string>('car');
  const [problemType, setProblemType] = useState<string>('engine');
  const [description, setDescription] = useState('');
  const [offeredCharge, setOfferedCharge] = useState<number | string>(500);

  // Coordinates
  const [customLat, setCustomLat] = useState<number | null>(defaultLat || null);
  const [customLng, setCustomLng] = useState<number | null>(defaultLng || null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Optional location dropdown picker if custom coordinates desired
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const {
    districts,
    thanas,
    areas,
    selectedDistrictId,
    selectedThanaId,
    selectedAreaId,
    handleDistrictChange,
    handleThanaChange,
    handleAreaChange,
  } = useLocations();

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLoading(true);
    setGeoMsg(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomLat(pos.coords.latitude);
        setCustomLng(pos.coords.longitude);
        setGeoLoading(false);
        setGeoMsg('GPS coordinates captured!');
      },
      (err) => {
        setGeoLoading(false);
        setGeoMsg(`Could not get GPS location (${err.message}). Using default coordinates.`);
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

      let finalLat = customLat;
      let finalLng = customLng;
      let finalAreaId = defaultAreaId;

      if (selectedAreaId) {
        const chosen = areas.find((a) => a.id === selectedAreaId);
        if (chosen) {
          finalLat = Number(chosen.latitude);
          finalLng = Number(chosen.longitude);
          finalAreaId = chosen.id;
        }
      }

      await requestApi.create({
        vehicle_type: vehicleType as any,
        problem_type: problemType as any,
        description: description.trim() || undefined,
        offered_charge: chargeNum,
        latitude: finalLat || undefined,
        longitude: finalLng || undefined,
        area_id: finalAreaId || undefined,
      });

      onRequestCreated();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to submit service request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 sm:p-8 shadow-sm">
      <div className="flex items-center gap-3 border-b pb-4 mb-6">
        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
          <Car className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Request Roadside Assistance</h2>
          <p className="text-sm text-slate-500">
            Submit your breakdown details to automatically connect with the closest available workshop.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vehicle Type */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">
            Vehicle Type <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {VEHICLE_TYPES.map((v) => (
              <button
                type="button"
                key={v.id}
                onClick={() => setVehicleType(v.id)}
                className={`p-3 rounded-xl border text-xs font-medium text-left transition ${
                  vehicleType === v.id
                    ? 'border-blue-600 bg-blue-50/60 text-blue-900 ring-2 ring-blue-600'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Problem Type */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">
            Breakdown Issue <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PROBLEM_TYPES.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setProblemType(p.id)}
                className={`p-3 rounded-xl border text-xs font-medium text-left transition ${
                  problemType === p.id
                    ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 ring-2 ring-indigo-600'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-400" />
            Description / Symptoms (Optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Engine stalled near police box, strange clinking noise..."
            className="w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Offered Charge */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-slate-400" />
            Offered Service Charge (BDT) <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              min="100"
              max="1000000"
              required
              value={offeredCharge}
              onChange={(e) => setOfferedCharge(e.target.value)}
              className="w-full pl-8 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="absolute left-3 top-2.5 text-sm font-bold text-slate-400">৳</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Standard roadside assistance tip: offer 300–1000 BDT based on breakdown severity.
          </p>
        </div>

        {/* Location Picker / Geolocation */}
        <div className="pt-2 border-t">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-500" />
              Service Location
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                disabled={geoLoading}
                className="gap-1 text-xs"
              >
                {geoLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                )}
                Use GPS Location
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowLocationPicker(!showLocationPicker)}
                className="text-xs text-slate-600"
              >
                {showLocationPicker ? 'Hide Manual Area' : 'Select Area'}
              </Button>
            </div>
          </div>

          {geoMsg && <p className="text-xs text-blue-600 mb-2">{geoMsg}</p>}

          {customLat && customLng && (
            <div className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border flex items-center justify-between mb-3">
              <span>Target Coordinates:</span>
              <span className="font-mono font-medium text-slate-700">
                {customLat.toFixed(5)}, {customLng.toFixed(5)}
              </span>
            </div>
          )}

          {showLocationPicker && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border mb-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">District</label>
                <select
                  value={selectedDistrictId}
                  onChange={(e) => handleDistrictChange(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-2.5 py-1.5 border rounded-lg text-xs bg-white"
                >
                  <option value="">Select District</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Thana</label>
                <select
                  disabled={!selectedDistrictId}
                  value={selectedThanaId}
                  onChange={(e) => handleThanaChange(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-2.5 py-1.5 border rounded-lg text-xs bg-white disabled:bg-slate-100"
                >
                  <option value="">Select Thana</option>
                  {thanas.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Area</label>
                <select
                  disabled={!selectedThanaId}
                  value={selectedAreaId}
                  onChange={(e) => handleAreaChange(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-2.5 py-1.5 border rounded-lg text-xs bg-white disabled:bg-slate-100"
                >
                  <option value="">Select Area</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="pt-4 flex justify-end">
          <Button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 min-w-[160px] py-2.5 font-semibold text-sm shadow-md"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Request Nearest Mechanic'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default NewRequestForm;
