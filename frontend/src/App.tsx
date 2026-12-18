import "./App.css";
import { Link } from "react-router-dom";
import Header from "./components/header/header";
import { Button } from "./components/ui/button";
import { useAuth } from "./context/AuthContext";
import { getRoleHomePath } from "./routes/PublicRoute";
import {
  Car,
  Bike,
  BatteryCharging,
  Truck,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  AlertCircle,
  Wrench,
  CheckCircle2,
  PhoneCall,
  Radar,
} from "lucide-react";

const simulatedMechanics = [
  {
    name: "Dhaka Metro Auto Care",
    specialty: "Car • Engine & Battery",
    distance: "0.8 km",
    eta: "4 min",
    rating: "Verified NID",
  },
  {
    name: "Mirpur Express Garage",
    specialty: "Bike & CNG • Tyre / Brake",
    distance: "1.9 km",
    eta: "9 min",
    rating: "Verified NID",
  },
];

function App() {
  const { user } = useAuth();
  const primaryLink = user ? getRoleHomePath(user.role) : "/register/customer";
  const mechanicLink = user ? getRoleHomePath(user.role) : "/register/mechanic";

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#475569]">
      <Header />

      <main className="flex-1">
        {/* Split-Screen Hero with Subtle Dot Texture */}
        <section className="relative overflow-hidden bg-dot-grid border-b border-slate-200">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-200/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-orange-200/25 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857] border border-emerald-200 shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#047857] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#047857]" />
                  </span>
                  <span>Live 24/7 Dispatch • NID Verified Mechanics</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0F172A] leading-[1.1]">
                  Vehicle breakdown? Help is{" "}
                  <span className="text-[#047857]">5 km away.</span>
                </h1>

                <p className="text-base sm:text-lg text-[#475569] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  NearYou matches stranded drivers with the nearest NID-verified garage mechanic in real time. Share your pin, set your offered charge, and get direct support fast.
                </p>

                {/* Dual CTAs */}
                <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start pt-1">
                  <Link to={primaryLink}>
                    <Button
                      size="lg"
                      className="w-full sm:w-auto h-12 px-7 text-sm sm:text-base bg-[#047857] hover:bg-[#065F46] text-white font-semibold gap-2 rounded-xl shadow-md shadow-emerald-900/10"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Find Nearby Mechanics</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link to={primaryLink}>
                    <Button
                      size="lg"
                      className="w-full sm:w-auto h-12 px-7 text-sm sm:text-base bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold gap-2 rounded-xl shadow-md shadow-orange-600/15"
                    >
                      <AlertCircle className="w-4 h-4" />
                      <span>Emergency SOS Request</span>
                    </Button>
                  </Link>
                </div>

                {/* Compact Stats Strip */}
                <div className="pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-4 max-w-xl mx-auto lg:mx-0">
                  <div>
                    <div className="font-display font-bold text-xl sm:text-2xl text-[#0F172A]">
                      5 km
                    </div>
                    <p className="text-xs text-[#475569] mt-0.5">GPS Match Radius</p>
                  </div>
                  <div>
                    <div className="font-display font-bold text-xl sm:text-2xl text-[#047857]">
                      90 sec
                    </div>
                    <p className="text-xs text-[#475569] mt-0.5">Sequential Dispatch</p>
                  </div>
                  <div>
                    <div className="font-display font-bold text-xl sm:text-2xl text-[#0F172A]">
                      100% NID
                    </div>
                    <p className="text-xs text-[#475569] mt-0.5">Admin Verified Garages</p>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Roadside Dispatch Visual Card */}
              <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xl shadow-slate-900/5 p-5 sm:p-6 space-y-5">
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-[#ECFDF5] text-[#047857] border border-emerald-200">
                        <Radar className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-[#0F172A]">
                          Live Roadside Dispatch
                        </p>
                        <p className="text-xs text-[#475569]">Scanning 5 km radius</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF7ED] text-[#EA580C] border border-orange-200">
                      <Clock className="w-3.5 h-3.5" />
                      ETA ~12 min
                    </span>
                  </div>

                  {/* Simulated 5km Radar Ring Visual */}
                  <div className="relative h-44 rounded-xl bg-[#F8FAFC] border border-slate-200 overflow-hidden flex items-center justify-center">
                    <div className="absolute w-52 h-52 rounded-full border border-dashed border-emerald-300/80" />
                    <div className="absolute w-32 h-32 rounded-full border border-emerald-400/50 bg-emerald-50/40" />

                    {/* Center Customer SOS Pin */}
                    <div className="relative z-10 flex flex-col items-center">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F97316] text-white shadow-lg shadow-orange-500/30 ring-4 ring-[#FFF7ED]">
                        <MapPin className="w-5 h-5" />
                      </span>
                      <span className="mt-1.5 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-[#0F172A] shadow-sm">
                        Your Location
                      </span>
                    </div>

                    {/* Nearby Mechanic Pin 1 */}
                    <div className="absolute top-5 left-7 sm:left-10 flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-emerald-200 shadow-sm">
                      <span className="h-2 w-2 rounded-full bg-[#047857] animate-pulse" />
                      <span className="text-[11px] font-semibold text-[#0F172A]">0.8 km</span>
                    </div>

                    {/* Nearby Mechanic Pin 2 */}
                    <div className="absolute bottom-5 right-6 sm:right-9 flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-emerald-200 shadow-sm">
                      <span className="h-2 w-2 rounded-full bg-[#047857]" />
                      <span className="text-[11px] font-semibold text-[#0F172A]">1.9 km</span>
                    </div>
                  </div>

                  {/* Nearby Verified Mechanics List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                      <span>Nearest Verified Workshops</span>
                      <span className="text-[#047857]">2 Online</span>
                    </div>

                    {simulatedMechanics.map((mech, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 hover:border-emerald-300 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                            <Wrench className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-[#0F172A]">{mech.name}</p>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />
                            </div>
                            <p className="text-[11px] text-[#475569]">{mech.specialty}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#047857] text-[11px] font-bold">
                            {mech.eta}
                          </span>
                          <p className="text-[10px] text-[#475569] mt-0.5">{mech.distance}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid Feature & Services Section */}
        <section id="services" className="py-16 md:py-20 px-4 sm:px-6 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#047857] bg-[#ECFDF5] px-3 py-1 rounded-full border border-emerald-200">
                Built for Real Emergencies
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] mt-3">
                Complete Roadside Support & Safety
              </h2>
            </div>
            <p className="text-sm text-[#475569] max-w-md">
              From sudden tyre punctures to dead batteries, get matched with verified nearby garages without middleman delays.
            </p>
          </div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {/* Large Bento Card 1 */}
            <div className="md:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-7 shadow-sm hover:border-emerald-300 transition flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mb-4">
                  <Car className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  Car, Microbus & Truck Diagnostics
                </h3>
                <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                  On-spot mechanical diagnostics for overheating engines, brake faults, fuel delivery, and electrical stalls wherever you break down.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                {["Engine", "Brake", "Electrical", "Fuel"].map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#F8FAFC] border border-slate-200 text-[#475569]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Large Bento Card 2 */}
            <div className="md:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-7 shadow-sm hover:border-orange-300 transition flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center mb-4">
                  <Bike className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  Bike & CNG Quick Response
                </h3>
                <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                  Fast dispatch for two-wheelers and three-wheelers—flat tyre fixes, chain snapping, spark plugs, and emergency clutch repairs.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                {["Punctured Tyre", "Battery", "Spark Plug", "Quick Fix"].map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#FFF7ED] border border-orange-200 text-[#EA580C]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Compact Bento Card 3 */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:border-emerald-300 transition">
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mb-4">
                <BatteryCharging className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">Battery Jump-Start</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                Emergency battery jump-starts and alternator checks right in your parking spot or highway shoulder.
              </p>
            </div>

            {/* Compact Bento Card 4 */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:border-emerald-300 transition">
              <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center mb-4">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">Towing Support</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                Request recovery towing when your vehicle needs workshop-grade lifting equipment.
              </p>
            </div>

            {/* Compact Bento Card 5 */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:border-emerald-300 transition">
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">Privacy-First Calls</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                Phone numbers stay hidden until a verified mechanic accepts your job—then connect with one tap.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-14 px-4 sm:px-6 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto">
            <div className="bg-[#0F172A] rounded-3xl p-8 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  For Workshop Owners & Mechanics
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Run a trusted garage? Receive nearby breakdown jobs.
                </h2>
                <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
                  Verify your National ID once, toggle yourself online when free, and receive nearest customer offers with transparent service charges.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link to={mechanicLink}>
                    <Button className="bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl gap-2">
                      <Wrench className="w-4 h-4" />
                      Join as a Mechanic
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      variant="outline"
                      className="border-slate-600 bg-transparent text-white hover:bg-slate-800 hover:text-white rounded-xl gap-2"
                    >
                      <PhoneCall className="w-4 h-4 text-[#F97316]" />
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {[
                  { step: "01", title: "Submit & Verify NID", desc: "Admin-reviewed identity badge builds driver trust." },
                  { step: "02", title: "Receive Closest Offers", desc: "Nearest mechanics within 5 km get priority." },
                  { step: "03", title: "Accept & Connect", desc: "Direct phone access unlocks immediately after accept." },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80"
                  >
                    <span className="font-display text-xs font-bold px-2 py-1 rounded-lg bg-[#047857] text-white shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 px-6 bg-white text-center text-xs sm:text-sm text-[#475569]">
        <p>© 2026 NearYou — Web-Based Roadside Support Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
