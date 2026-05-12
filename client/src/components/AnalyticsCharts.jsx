const chartData = [
  { label: "08:00", congestion: 92, response: 18 },
  { label: "09:00", congestion: 78, response: 15 },
  { label: "10:00", congestion: 64, response: 12 },
  { label: "11:00", congestion: 49, response: 10 },
  { label: "12:00", congestion: 33, response: 8 },
  { label: "Live", congestion: 24, response: 6 },
];

const AnalyticsCharts = ({ simulationStarted }) => {
  const activeData = simulationStarted
    ? chartData
    : chartData.map((item) => ({
        ...item,
        congestion: 12,
        response: 4,
      }));

  const points = activeData
    .map((item, index) => {
      const x = (index / (activeData.length - 1)) * 100;
      const y = 100 - item.congestion;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section className="h-full rounded-2xl border border-white/10 bg-slate-950/75 p-4 shadow-xl shadow-cyan-950/20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
            Live Analytics
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Congestion Reduction
          </h2>
        </div>

        <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          {simulationStarted ? "Optimizing" : "Standby"}
        </div>
      </div>

      <div className="mt-4 grid h-[calc(100%-72px)] grid-cols-[1fr_118px] gap-4">
        <div className="relative min-h-[140px] rounded-xl border border-white/10 bg-black/20 p-3">
          <svg
            className="h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label="Congestion trend chart"
          >
            <defs>
              <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[20, 40, 60, 80].map((line) => (
              <line
                key={line}
                x1="0"
                x2="100"
                y1={line}
                y2={line}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="0.6"
              />
            ))}

            <polygon
              points={`0,100 ${points} 100,100`}
              fill="url(#chartFill)"
            />

            <polyline
              points={points}
              fill="none"
              stroke="#22d3ee"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="absolute inset-x-4 bottom-3 flex justify-between text-[11px] text-slate-400">
            {activeData.map((item) => (
              <span key={item.label}>{item.label}</span>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-400">Congestion</p>
            <p className="mt-1 text-2xl font-bold text-cyan-300">
              {simulationStarted ? "24%" : "--"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-slate-400">Avg response</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">
              {simulationStarted ? "6m" : "--"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AnalyticsCharts;
