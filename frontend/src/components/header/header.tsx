import Navigation from "./navigation";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-slate-200">
      <Navigation />
    </header>
  );
}
