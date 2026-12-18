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
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/mechanic"
            className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#047857] font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <StatusBadge status={profile?.nid_status || 'not_submitted'} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-6 sm:p-8">
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5 mb-6">
            <div className="p-3 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-2xl">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Garage & Expertise Profile
              </h2>
              <p className="text-xs sm:text-sm text-[#475569]">
                Update your workshop details and supported vehicle categories
              </p>
            </div>
          </div>

          {successMsg && (
            <div className="mb-6 p-4 bg-[#ECFDF5] border border-emerald-200 text-[#047857] rounded-xl flex items-center gap-2.5 text-sm">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2.5 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                Mechanic Name & Phone
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  disabled
                  value={user?.full_name || ''}
                  className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[#475569] text-sm cursor-not-allowed"
                />
                <input
                  type="text"
                  disabled
                  value={user?.phone || ''}
                  className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[#475569] text-sm cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                Garage / Workshop Name
              </label>
              <input
                type="text"
                required
                value={garageName}
                onChange={(e) => setGarageName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                placeholder="e.g. Bhai Bhai Auto Care"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                Years of Experience
              </label>
              <input
                type="number"
                min="0"
                max="60"
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-2">
                Supported Vehicle Types
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ALL_VEHICLE_TYPES.map((v) => {
                  const isChecked = vehicleTypes.includes(v.id);
                  return (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => toggleVehicle(v.id)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between ${
                        isChecked
                          ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]'
                          : 'border-slate-200 text-[#475569] hover:bg-slate-50'
                      }`}
                    >
                      <span>{v.label}</span>
                      {isChecked && <CheckCircle className="w-4 h-4 text-[#047857] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 flex flex-wrap justify-between items-center gap-3 border-t border-slate-100">
              <Link
                to="/mechanic/nid"
                className="text-sm font-semibold text-[#047857] hover:text-[#065F46] flex items-center gap-1.5"
              >
                <Shield className="w-4 h-4" /> Manage NID Verification
              </Link>
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#047857] hover:bg-[#065F46] text-white min-w-[140px] rounded-xl shadow-sm"
              >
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
