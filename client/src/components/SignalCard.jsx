import { RadioTower } from "lucide-react";

const SignalCard = ({ signal, active }) => {
  return (
    <div
      className={`rounded-xl border p-3 transition-all duration-500 ${
        active
          ? "border-emerald-400/60 bg-emerald-400/15 shadow-lg shadow-emerald-500/20"
          : "border-white/10 bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-white">
            {signal}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            {active ? "Green corridor active" : "Awaiting priority"}
          </p>
        </div>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            active ? "bg-emerald-400 text-slate-950" : "bg-red-500/20 text-red-300"
          }`}
        >
          <RadioTower size={18} />
        </div>
      </div>
    </div>
  );
};

export default SignalCard;
