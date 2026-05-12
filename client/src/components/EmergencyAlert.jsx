import { Siren } from "lucide-react";

const EmergencyAlert = () => {
  return (
    <div className="rounded-2xl border border-red-400/40 bg-red-500/15 p-4 shadow-lg shadow-red-500/15">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white">
          <Siren size={22} />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-bold text-red-300">
            Ambulance Nearby
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            Emergency vehicle approaching from rear-right. Move left safely and
            maintain clearance.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white">
              High Priority
            </span>

            <span className="rounded-full bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950">
              AI Alert
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyAlert;
