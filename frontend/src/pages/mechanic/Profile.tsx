import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi } from '../../api/profileApi';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ArrowLeft, Wrench, Shield, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const ALL_VEHICLE_TYPES = [
  { id: 'bike', label: 'Motorcycle / Bike' },
  { id: 'car', label: 'Private Car' },
  { id: 'cng', label: 'CNG Auto-rickshaw' },
  { id: 'microbus', label: 'Microbus / Hiace' },
  { id: 'truck', label: 'Truck / Pickup' },
  { id: 'other', label: 'Other Vehicles' },
];

export const MechanicProfile: React.FC = () => {
  const { user, setUser } = useAuth();
  const profile = user?.mechanic_profile;

  const [garageName, setGarageName] = useState(profile?.garage_name || '');
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(profile?.vehicle_types || ['bike']);
  const [experienceYears, setExperienceYears] = useState<number>(profile?.experience_years || 0);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleVehicle = (id: string) => {
    if (vehicleTypes.includes(id)) {
      if (vehicleTypes.length > 1) {
        setVehicleTypes(vehicleTypes.filter((v) => v !== id));
      }
    } else {
      setVehicleTypes([...vehicleTypes, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!garageName.trim()) {
      setErrorMsg('Garage name is required');
      return;
    }

    try {
      setLoading(true);
      const res = await mechanicApi.updateProfile({
        garage_name: garageName.trim(),
        vehicle_types: vehicleTypes,
        experience_years: Number(experienceYears),
      });

      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          mechanic_profile: {
            ...prev.mechanic_profile!,
            ...res.data.data,
          },
        };
      });

      setSuccessMsg('Mechanic profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update garage profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/mechanic" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <StatusBadge status={profile?.nid_status || 'not_submitted'} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b pb-4 mb-6">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Garage & Expertise Profile</h2>
              <p className="text-sm text-slate-500">Update your workshop details and supported vehicle categories</p>
            </div>
          </div>

          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2 text-sm">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mechanic Name & Phone</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  disabled
                  value={user?.full_name || ''}
                  className="px-3.5 py-2.5 bg-slate-100 border rounded-lg text-slate-500 text-sm cursor-not-allowed"
                />
                <input
                  type="text"
                  disabled
                  value={user?.phone || ''}
                  className="px-3.5 py-2.5 bg-slate-100 border rounded-lg text-slate-500 text-sm cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Garage / Workshop Name</label>
              <input
                type="text"
                required
                value={garageName}
                onChange={(e) => setGarageName(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. Bhai Bhai Auto Care"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Years of Experience</label>
              <input
                type="number"
                min="0"
                max="60"
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Supported Vehicle Types</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ALL_VEHICLE_TYPES.map((v) => {
                  const isChecked = vehicleTypes.includes(v.id);
                  return (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => toggleVehicle(v.id)}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-colors flex items-center justify-between ${
                        isChecked
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-1 ring-indigo-600'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{v.label}</span>
                      {isChecked && <CheckCircle className="w-4 h-4 text-indigo-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 flex justify-between items-center border-t">
              <Link to="/mechanic/nid" className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> Manage NID Verification
              </Link>
              <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 min-w-[120px]">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MechanicProfile;
