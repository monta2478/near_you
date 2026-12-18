import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { useLocations } from '../../hooks/useLocations';
import { Button } from '../../components/ui/button';
import {
  Wrench,
  User,
  Phone,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Warehouse,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

const VEHICLE_OPTIONS = [
  { id: 'bike', label: 'Motorbike' },
  { id: 'car', label: 'Car' },
  { id: 'cng', label: 'CNG' },
  { id: 'microbus', label: 'Microbus' },
  { id: 'truck', label: 'Truck' },
  { id: 'other', label: 'Other Vehicles' },
];

export const RegisterMechanic: React.FC = () => {
  const navigate = useNavigate();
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

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [garageName, setGarageName] = useState('');
  const [experienceYears, setExperienceYears] = useState<number>(1);
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(['bike', 'car']);
  const [addressLine, setAddressLine] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const toggleVehicle = (type: string) => {
    if (vehicleTypes.includes(type)) {
      setVehicleTypes(vehicleTypes.filter((v) => v !== type));
    } else {
      setVehicleTypes([...vehicleTypes, type]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }

    const cleanPhone = phone.trim().replace(/[\s-]/g, '');
    const phoneRegex = /^(\+8801|8801|01)[3-9]\d{8}$/;
    if (!phoneRegex.test(cleanPhone)) {
      setErrorMessage('Please enter a valid 11-digit Bangladeshi mobile number.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMessage('Password must contain at least one letter and one number.');
      return;
    }

    if (garageName.trim().length < 2) {
      setErrorMessage('Please enter your Garage or Workshop name.');
      return;
    }

    if (vehicleTypes.length === 0) {
      setErrorMessage('Please select at least one vehicle type you repair.');
      return;
    }

    if (!selectedAreaId) {
      setErrorMessage('Please select your Area from the dropdowns.');
      return;
    }

    setIsLoading(true);

    try {
      await authApi.register({
        role: 'mechanic',
        full_name: fullName.trim(),
        phone: cleanPhone,
        password,
        area_id: Number(selectedAreaId),
        address_line: addressLine.trim() || undefined,
        garage_name: garageName.trim(),
        vehicle_types: vehicleTypes,
        experience_years: Number(experienceYears),
      });

      setSuccessMessage('Mechanic registration successful! Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err: any) {
      const message =
        err.response?.data?.error?.message ||
        'Registration failed. Please check your information and try again.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dot-grid flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xl shadow-slate-900/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Emerald Accent Panel */}
          <div className="lg:col-span-4 bg-gradient-to-br from-[#047857] via-[#065F46] to-slate-900 p-8 text-white flex flex-col justify-between">
            <div className="space-y-5">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <div className="w-10 h-10 bg-white/15 border border-white/20 rounded-xl flex items-center justify-center text-white">
                  <Wrench className="w-5 h-5" />
                </div>
                <span className="font-display font-extrabold text-2xl tracking-tight text-white">
                  NearYou
                </span>
              </Link>

              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-emerald-100 border border-white/15 mb-3">
                  Verified Garage Network
                </span>
                <h1 className="font-display text-2xl font-extrabold text-white leading-snug">
                  Grow your workshop with local roadside jobs.
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
                  Register your garage, verify your National ID from your dashboard, and receive live dispatch offers from stranded motorists nearby.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-emerald-50">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Encrypted NID verification for safety</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-orange-300 shrink-0" />
                <span>Only nearby requests within 5 km</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-8 p-6 sm:p-10">
            {/* Role Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl mb-6">
              <Link
                to="/register/customer"
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold text-[#475569] hover:text-[#047857] hover:bg-white transition"
              >
                <User className="w-4 h-4" />
                Customer Account
              </Link>
              <Link
                to="/register/mechanic"
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold bg-[#047857] text-white shadow-sm"
              >
                <Wrench className="w-4 h-4" />
                Mechanic Partner
              </Link>
            </div>

            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Join as a Mechanic Partner
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] mt-1">
                Tell us about your workshop and the vehicles you repair.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-700 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-5 p-3.5 bg-[#ECFDF5] border border-emerald-200 rounded-xl flex items-start gap-3 text-[#047857] text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      placeholder="Mechanic name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      placeholder="01XXXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 8 characters (letters & numbers)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#0F172A]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                    Garage / Workshop Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. Uttara Motors & Repair"
                      value={garageName}
                      onChange={(e) => setGarageName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                    Experience (Yrs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                    required
                  />
                </div>
              </div>

              {/* Vehicle Types Checkboxes */}
              <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-2">
                  Vehicles You Can Service
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VEHICLE_OPTIONS.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={vehicleTypes.includes(item.id)}
                        onChange={() => toggleVehicle(item.id)}
                        className="rounded border-slate-300 text-[#047857] accent-[#047857] focus:ring-emerald-600 w-4 h-4"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Cascading Location Dropdowns */}
              <div className="pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#047857]" />
                  Garage / Workshop Location
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={selectedDistrictId}
                    onChange={(e) => handleDistrictChange(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none bg-white"
                    required
                  >
                    <option value="">{isLoadingDistricts ? 'Loading...' : 'Select District'}</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedThanaId}
                    onChange={(e) => handleThanaChange(e.target.value ? Number(e.target.value) : '')}
                    disabled={!selectedDistrictId || isLoadingThanas}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none bg-white disabled:bg-slate-100"
                    required
                  >
                    <option value="">{isLoadingThanas ? 'Loading...' : 'Select Thana'}</option>
                    {thanas.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedAreaId}
                    onChange={(e) => handleAreaChange(e.target.value ? Number(e.target.value) : '')}
                    disabled={!selectedThanaId || isLoadingAreas}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none bg-white disabled:bg-slate-100"
                    required
                  >
                    <option value="">{isLoadingAreas ? 'Loading...' : 'Select Area'}</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1">
                  Workshop Street Address (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shop 4, Ground Floor, Main Road"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl shadow-md shadow-emerald-900/10 mt-2"
              >
                {isLoading ? 'Registering Mechanic...' : 'Join as Mechanic'}
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-[#475569]">
              <span>Already registered? </span>
              <Link to="/login" className="font-semibold text-[#047857] hover:text-[#065F46]">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterMechanic;
