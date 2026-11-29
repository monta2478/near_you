import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../api/profileApi';
import useLocations from '../../hooks/useLocations';
import { Button } from '../../components/ui/button';
import { ArrowLeft, User as UserIcon, MapPin, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const CustomerProfile: React.FC = () => {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [addressLine, setAddressLine] = useState(user?.address_line || '');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    districts,
    thanas,
    areas,
    selectedDistrictId,
    selectedThanaId,
    selectedAreaId,
    isLoadingDistricts,
    isLoadingThanas,
    isLoadingAreas,
    handleDistrictChange,
    handleThanaChange,
    handleAreaChange,
  } = useLocations();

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
        address_line: addressLine.trim() || undefined,
        area_id: selectedAreaId ? Number(selectedAreaId) : undefined,
      });

      setUser((prev) => (prev ? { ...prev, ...res.data.data } : null));
      setSuccessMsg('Profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const isLocationLoading = isLoadingDistricts || isLoadingThanas || isLoadingAreas;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/customer" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full">
            Customer Account
          </span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b pb-4 mb-6">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <UserIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Your Profile</h2>
              <p className="text-sm text-slate-500">Manage your personal information and default location</p>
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                disabled
                value={user?.phone || ''}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 text-sm cursor-not-allowed"
              />
              <p className="text-xs text-slate-400 mt-1">Phone number is locked for security.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your full name"
              />
            </div>

            <div className="pt-2 border-t">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Location Details</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">District</label>
                  <select
                    value={selectedDistrictId}
                    onChange={(e) => handleDistrictChange(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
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
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:bg-slate-50"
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
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:bg-slate-50"
                  >
                    <option value="">Select Area</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Street / House Address</label>
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. House 12, Road 4, Sector 3"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={loading || isLocationLoading} className="bg-blue-600 hover:bg-blue-700 min-w-[120px]">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CustomerProfile;
