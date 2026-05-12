const EmergencyTimeline = () => {

  const timeline = [

    {
      time: "08:01",
      event:
        "Emergency request received",
    },

    {
      time: "08:02",
      event:
        "AI route optimization activated",
    },

    {
      time: "08:03",
      event:
        "Nearest ambulance dispatched",
    },

    {
      time: "08:04",
      event:
        "Smart corridor enabled",
    },

    {
      time: "08:05",
      event:
        "Nearby citizens alerted",
    },

  ];

  return (

    <div className="bg-[#081028] border border-cyan-500/20 rounded-3xl p-4">

      <div className="flex items-center justify-between mb-4">

        <div>

          <p className="text-cyan-400 tracking-[0.3em] text-xs uppercase">

            Live Operations

          </p>

          <h2 className="text-2xl font-bold text-white">

            Emergency Timeline

          </h2>

        </div>

        <div className="bg-emerald-500/20 text-emerald-400 text-xs px-3 py-1 rounded-full">

          ACTIVE

        </div>

      </div>

      <div className="space-y-3">

        {timeline.map((item, index) => (

          <div
            key={index}
            className="flex items-start gap-4 bg-slate-900/60 rounded-2xl p-3 border border-slate-800"
          >

            <div className="text-cyan-400 font-semibold text-sm min-w-[60px]">

              {item.time}

            </div>

            <div className="text-slate-200 text-sm">

              {item.event}

            </div>

          </div>

        ))}

      </div>

    </div>

  );

};

export default EmergencyTimeline;