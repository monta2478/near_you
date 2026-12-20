import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../api/profileApi';
import { DhakaThanaSelect } from '../../components/common/DhakaThanaSelect';
import { normalizeLegacyThanaName } from '../../data/dhakaThanas';
import { Button } from '../../components/ui/button';
import { ArrowLeft, User as UserIcon, MapPin, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const CustomerProfile: React.FC = () => {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [addressLine, setAddressLine] = useState(user?.address_line || '');
  const [selectedThanaName, setSelectedThanaName] = useState(
    normalizeLegacyThanaName(user?.thana_name || user?.area_name)
  );
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(user?.area_id ?? null);
  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLng, setSelectedLng] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialFetching, setInitialFetching] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasInitializedLocation = useRef(false);

  // Fetch fresh user profile from backend on mount
  useEffect(() => {
    let isMounted = true;
    const loadFreshProfile = async () => {
      try {
        const res = await profileApi.getMe();
        const freshUser = res.data.data;
        if (!isMounted || !freshUser) return;

        setUser(freshUser);
        setFullName(freshUser.full_name || '');
        setAddressLine(freshUser.address_line || '');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('Full name cannot be empty');
      return;
    }

    try {
      setLoading(true);
      const res = await profileApi.updateMe({
        full_name: fullName.trim(),
        address_line: addressLine.trim(),
        area_id: selectedAreaId ? Number(selectedAreaId) : undefined,
        ...(selectedLat !== null && selectedLng !== null
          ? { latitude: selectedLat, longitude: selectedLng }
          : {}),
      });

      const updatedUser = res.data.data;
      setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
      setAddressLine(updatedUser.address_line || '');
      setSuccessMsg('Profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F8FAFC] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/customer"
            className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#047857] font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-3 py-1 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-full">
            Customer Account
          </span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-6 sm:p-8">
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5 mb-6">
            <div className="p-3 bg-[#ECFDF5] text-[#047857] border border-emerald-200 rounded-2xl">
              <UserIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">Your Profile</h2>
              <p className="text-xs sm:text-sm text-[#475569]">
                Manage your personal information and default location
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
              <span className="text-sm">Loading profile details...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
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
                <p className="text-xs text-[#475569] mt-1">Phone number is locked for security.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#0F172A] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                  placeholder="Your full name"
                />
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#047857]" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                      Location Details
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
                    Street / House Address
                  </label>
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition"
                    placeholder="e.g. House 12, Road 4, Sector 3"
                  />
                </div>

                {user?.latitude && user?.longitude && (
                  <div className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between">
                    <span>Saved Map Coordinates</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {Number(user.latitude).toFixed(5)}, {Number(user.longitude).toFixed(5)}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4 flex justify-end">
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

export default CustomerProfile;
