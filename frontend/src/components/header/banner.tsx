import { AlertTriangle } from "lucide-react";

export default function Banner() {
  return (
    <div className="px-4 py-2 bg-[#FFF7ED] border-b border-orange-200/80 text-orange-950 text-xs font-medium">
      <div className="flex flex-row justify-center items-center gap-2 max-w-7xl mx-auto text-center">
        <span className="inline-flex h-2 w-2 rounded-full bg-[#F97316] animate-pulse shrink-0" />
        <AlertTriangle className="w-3.5 h-3.5 text-[#EA580C] shrink-0 hidden sm:inline" />
        <span>
          Stranded on the road? NearYou dispatches verified mechanics within 5 km in under 90 seconds.
        </span>
      </div>
    </div>
  );
}
