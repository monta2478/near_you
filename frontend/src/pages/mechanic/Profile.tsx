import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicApi, profileApi } from '../../api/profileApi';
import { DhakaThanaSelect } from '../../components/common/DhakaThanaSelect';
import { normalizeLegacyThanaName } from '../../data/dhakaThanas';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { NidBanner } from '../../components/common/NidBanner';
import { ArrowLeft, Wrench, Shield, CheckCircle, AlertCircle, Loader2, MapPin } from 'lucide-react';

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

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [addressLine, setAddressLine] = useState(user?.address_line || '');
  const [garageName, setGarageName] = useState(profile?.garage_name || '');
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(profile?.vehicle_types || ['bike']);
  const [experienceYears, setExperienceYears] = useState<number>(profile?.experience_years || 0);

  const [selectedThanaName, setSelectedThanaName] = useState(
    normalizeLegacyThanaName(user?.thana_name || user?.area_name)
  );
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(user?.area_id ?? null);
  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLng, setSelectedLng] = useState<number | null>(null);

  const [initialFetching, setInitialFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nidRejectReason, setNidRejectReason] = useState<string | null>(null);

  const hasInitializedLocation = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const loadFreshProfile = async () => {
      try {
        const [meRes, nidRes] = await Promise.all([
          profileApi.getMe(),
          mechanicApi.getNidStatus(),
        ]);
        const freshUser = meRes.data.data;
        const freshNid = nidRes.data.data;
        if (!isMounted || !freshUser) return;

        if (freshNid?.verification?.reject_reason) {
          setNidRejectReason(freshNid.verification.reject_reason);
        }

        if (freshNid?.nid_status && freshUser.mechanic_profile) {
          freshUser.mechanic_profile.nid_status = freshNid.nid_status;
        }

        setUser(freshUser);
        setFullName(freshUser.full_name || '');
        setAddressLine(freshUser.address_line || '');

        if (freshUser.mechanic_profile) {
          setGarageName(freshUser.mechanic_profile.garage_name || '');
          setVehicleTypes(freshUser.mechanic_profile.vehicle_types || ['bike']);
          setExperienceYears(freshUser.mechanic_profile.experience_years ?? 0);
        }

        if (!hasInitializedLocation.current) {
          hasInitializedLocation.current = true;
          setSelectedThanaName(
            normalizeLegacyThanaName(freshUser.thana_name || freshUser.area_name)
          );
          setSelectedAreaId(freshUser.area_id ?? null);
        }
      } catch {
        if (isMounted && !hasInitializedLocation.current) {
          hasInitializedLocation.current = true;
          setSelectedThanaName(
            normalizeLegacyThanaName(user?.thana_name || user?.area_name)
          );
          setSelectedAreaId(user?.area_id ?? null);
        }
      } finally {
        if (isMounted) setInitialFetching(false);
      }
    };

    loadFreshProfile();
    return () => {
      isMounted = false;
    };
  }, [setUser]);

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

    if (!fullName.trim()) {
      setErrorMsg('Full name is required');
      return;
    }

    if (!garageName.trim()) {
      setErrorMsg('Garage name is required');
      return;
    }

    try {
      setLoading(true);
      const [meRes, mechRes] = await Promise.all([
        profileApi.updateMe({
          full_name: fullName.trim(),
          address_line: addressLine.trim(),
          area_id: selectedAreaId ? Number(selectedAreaId) : undefined,
          ...(selectedLat !== null && selectedLng !== null
            ? { latitude: selectedLat, longitude: selectedLng }
            : {}),
        }),
        mechanicApi.updateProfile({
          garage_name: garageName.trim(),
          vehicle_types: vehicleTypes,
          experience_years: Number(experienceYears),
        }),
      ]);

      const updatedUser = meRes.data.data;
      const updatedMechProfile = mechRes.data.data;

      setUser((prev) => {
        const base = prev ? { ...prev, ...updatedUser } : updatedUser;
        return {
          ...base,
          mechanic_profile: {
            ...(base.mechanic_profile || {}),
            ...updatedMechProfile,
          },
        };
      });
      setAddressLine(updatedUser.address_line || '');
      setSuccessMsg('Mechanic profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update garage profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F8FAFC] py-8 px-4 sm:px-6">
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

        <div className="mb-6">
          <NidBanner status={profile?.nid_status || 'not_submitted'} rejectReason={nidRejectReason} />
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
                Update your workshop details, location, and supported vehicle categories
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

          {initialFetching ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#475569] gap-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#047857]" />
              <span className="text-sm">Loading workshop profile...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Mechanic Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user?.phone || ''}
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[#475569] text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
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
                    Experience (Yrs)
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

              {/* Workshop Location Section */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#047857]" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                      Garage / Workshop Location
                    </h3>
                  </div>
                  {user?.area_name && (
                    <span className="text-xs font-medium text-[#047857] bg-[#ECFDF5] border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {user.area_name}, {user.thana_name}, {user.district_name}
                    </span>
                  )}
                </div>

                <div className="mb-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-[#475569]">
                      Dhaka Thana / Area
                    </label>
                    <span className="text-[11px] font-medium text-[#047857]">50 DMP Thanas</span>
                  </div>
                  <DhakaThanaSelect
                    value={selectedThanaName}
                    onChange={({ thanaName, areaId, lat, lng }) => {
                      setSelectedThanaName(thanaName);
                      if (areaId !== null) setSelectedAreaId(areaId);
                      setSelectedLat(lat);
                      setSelectedLng(lng);
                    }}
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Workshop Street Address
                  </label>
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                    placeholder="e.g. Shop 4, Ground Floor, Main Road"
                  />
                </div>

                {user?.latitude && user?.longitude && (
                  <div className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between">
                    <span>Saved Workshop Coordinates</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {Number(user.latitude).toFixed(5)}, {Number(user.longitude).toFixed(5)}
                    </span>
                  </div>
                )}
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
          )}
        </div>
      </div>
    </div>
  );
};

export default MechanicProfile;
