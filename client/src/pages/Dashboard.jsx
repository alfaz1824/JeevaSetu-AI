import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Ambulance,
  Bell,
  Clock3,
  Gauge,
  Hospital,
  LogIn,
  LocateFixed,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  UserPlus,
  Volume2,
} from "lucide-react";

import AnalyticsCharts from "../components/AnalyticsCharts";
import EmergencyAlert from "../components/EmergencyAlert";
import LiveMap from "../components/LiveMap";
import SignalCard from "../components/SignalCard";
import { sendNearbyAlert } from "../services/alertService";
import { getAIResponse } from "../services/aiService";

const patientLocations = [
  {
    name: "Koramangala 5th Block",
    area: "Koramangala",
    coordinates: [77.6205, 12.9352],
  },
  {
    name: "Indiranagar 100 Feet Road",
    area: "Indiranagar",
    coordinates: [77.6408, 12.9784],
  },
  {
    name: "Whitefield Main Road",
    area: "Whitefield",
    coordinates: [77.7499, 12.9698],
  },
  {
    name: "MG Road Metro",
    area: "Central Bangalore",
    coordinates: [77.6101, 12.9756],
  },
  {
    name: "BTM Layout 2nd Stage",
    area: "BTM Layout",
    coordinates: [77.6101, 12.9166],
  },
];

const hospitals = [
  {
    name: "Manipal Hospital",
    specialty: "Cardiac ICU",
    coordinates: [77.5951, 12.9582],
    handoffBay: "ER Gate 3",
  },
  {
    name: "Sakra World Hospital",
    specialty: "Trauma and critical care",
    coordinates: [77.6815, 12.9318],
    handoffBay: "Emergency Bay 1",
  },
  {
    name: "Narayana Multispeciality",
    specialty: "Emergency cardiology",
    coordinates: [77.7281, 12.9822],
    handoffBay: "Ambulance Dock 2",
  },
  {
    name: "Fortis Hospital Bannerghatta",
    specialty: "Critical care",
    coordinates: [77.5995, 12.8965],
    handoffBay: "ER Ramp A",
  },
];

const signals = [
  "Silk Board Junction",
  "BTM Signal",
  "Jayadeva Junction",
  "MG Road Signal",
];

const Dashboard = () => {
  const [aiMessage, setAIMessage] = useState(
    "Click Simulate Emergency to activate AI Copilot."
  );
  const [activeSignal, setActiveSignal] = useState(0);
  const [simulationStarted, setSimulationStarted] = useState(false);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [selectedPatientIndex, setSelectedPatientIndex] = useState(0);
  const [hospitalQuery, setHospitalQuery] = useState("");
  const [selectedHospitalName, setSelectedHospitalName] = useState("");
  const [alertStatus, setAlertStatus] = useState("No GPS alerts sent yet.");
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState("Live location not enabled.");
  const locationWatchId = useRef(null);

  const driverSession = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("lifelaneDriverSession") || "null");
    } catch {
      return null;
    }
  }, []);

  const speakAlert = (message) => {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.volume = 1;
    speech.rate = 1;
    speech.pitch = 1;
    window.speechSynthesis.speak(speech);
  };

  const playSiren = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;

    if (!AudioContext) return;

    const audioContext = new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(650, audioContext.currentTime);
    oscillator.frequency.linearRampToValueAtTime(950, audioContext.currentTime + 0.28);
    oscillator.frequency.linearRampToValueAtTime(650, audioContext.currentTime + 0.56);

    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 1.2);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 1.25);
  };

  const getBrowserGps = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const gpsLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };

          setUserLocation(gpsLocation);
          resolve(gpsLocation);
        },
        () => resolve(null),
        {
          enableHighAccuracy: true,
          timeout: 3500,
          maximumAge: 15000,
        }
      );
    });

  const startLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("Geolocation is not supported in this browser.");
      return;
    }

    setLocationStatus("Requesting GPS permission...");

    if (locationWatchId.current) {
      navigator.geolocation.clearWatch(locationWatchId.current);
    }

    locationWatchId.current = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationStatus("Live location active.");
      },
      (error) => {
        setLocationStatus(error.message || "Unable to access live location.");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );
  };

  const dispatchNearbyAlert = async () => {
    setAlertStatus("Locating nearby GPS users...");

    const gpsLocation = await getBrowserGps();
    const result = await sendNearbyAlert({
      message: `Emergency ambulance route active near ${selectedPatient.name}. Please clear the lane toward ${selectedHospital.name}.`,
      patientLocation: selectedPatient,
      hospital: selectedHospital,
      gpsLocation,
    });

    if (result.success) {
      setAlertStatus(
        `${result.notifiedUsers} nearby users notified within ${result.radiusMeters}m${
          result.dryRun ? " (dry run)" : ""
        }.`
      );
    } else {
      setAlertStatus(
        result.error ||
          result.message ||
          "Twilio could not send the nearby user alerts."
      );
    }

    return result;
  };

  const selectedPatient = patientLocations[selectedPatientIndex];
  const nearestHospital = useMemo(
    () => findNearestHospital(selectedPatient, hospitals),
    [selectedPatient]
  );
  const selectedHospital = useMemo(
    () =>
      hospitals.find((hospital) => hospital.name === selectedHospitalName) ||
      nearestHospital,
    [nearestHospital, selectedHospitalName]
  );
  const hospitalResults = useMemo(() => {
    const query = hospitalQuery.trim().toLowerCase();

    if (!query) return hospitals;

    return hospitals.filter(
      (hospital) =>
        hospital.name.toLowerCase().includes(query) ||
        hospital.specialty.toLowerCase().includes(query)
    );
  }, [hospitalQuery]);
  const routePoints = useMemo(
    () => buildRoute(selectedPatient.coordinates, selectedHospital.coordinates),
    [selectedPatient, selectedHospital]
  );
  const routeDistance = getDistanceKm(
    selectedPatient.coordinates,
    selectedHospital.coordinates
  );
  const routeEta = Math.max(4, Math.round(routeDistance * 3.2));

  const startSimulation = async () => {
    if (isLoadingAI) return;

    setSimulationStarted(true);
    setIsLoadingAI(true);
    playSiren();
    speakAlert("Emergency detected. Activating smart emergency corridor.");
    setAIMessage("Analyzing traffic congestion and emergency severity...");
    dispatchNearbyAlert();

    const response = await getAIResponse({
      emergencyType: "Cardiac Arrest",
      trafficLevel: "High",
      patientLocation: `${selectedPatient.name}, Bangalore`,
      hospital: selectedHospital.name,
    });

    setAIMessage(response);
    setIsLoadingAI(false);
    speakAlert("Green corridor activated. Ambulance rerouted successfully.");
  };

  const resetSimulation = () => {
    window.speechSynthesis?.cancel();
    setSimulationStarted(false);
    setActiveSignal(0);
    setIsLoadingAI(false);
    setAIMessage("Click Simulate Emergency to activate AI Copilot.");
  };

  useEffect(() => {
    if (!simulationStarted) return undefined;

    const interval = setInterval(() => {
      setActiveSignal((prev) => (prev === signals.length - 1 ? 0 : prev + 1));
    }, 2600);

    return () => clearInterval(interval);
  }, [simulationStarted]);

  useEffect(
    () => () => {
      if (locationWatchId.current) {
        navigator.geolocation.clearWatch(locationWatchId.current);
      }
    },
    []
  );

  const statusCards = [
    {
      label: "Response ETA",
      value: simulationStarted ? `${routeEta} min` : "--",
      icon: Clock3,
      color: "text-cyan-300",
    },
    {
      label: "Signals Synced",
      value: simulationStarted ? "8" : "--",
      icon: Gauge,
      color: "text-emerald-300",
    },
    {
      label: "Survival Lift",
      value: simulationStarted ? "+34%" : "--",
      icon: Activity,
      color: "text-red-300",
    },
    {
      label: "Citizens Alerted",
      value: simulationStarted ? "248" : "--",
      icon: Bell,
      color: "text-yellow-300",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="min-h-screen bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.15),transparent_32%)]">
        <header className="border-b border-white/10 bg-slate-950/88 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-4 py-4 lg:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/20">
                <Ambulance size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-black text-white">LifeLane AI</h1>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">
                  Emergency Mobility Command
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/driver/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-200"
              >
                <LogIn size={16} />
                Login
              </Link>

              <Link
                to="/driver/register"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15"
              >
                <UserPlus size={16} />
                Register
              </Link>

              <button
                type="button"
                onClick={resetSimulation}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-red-300/50 hover:text-red-200"
              >
                <RotateCcw size={16} />
                Reset
              </button>

              <button
                type="button"
                onClick={startSimulation}
                disabled={isLoadingAI}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2 text-sm font-black text-slate-950 shadow-lg shadow-cyan-400/25 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-70"
              >
                <Play size={17} />
                {isLoadingAI
                  ? "Analyzing"
                  : simulationStarted
                    ? "Run Again"
                    : "Simulate Emergency"}
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-4 py-5 lg:px-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statusCards.map((card) => (
              <MetricCard key={card.label} {...card} active={simulationStarted} />
            ))}
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-[270px_minmax(0,1fr)_320px]">
            <aside className="space-y-4">
              <Panel className="animate-soft-enter">
                <p className="eyebrow">Patient Location</p>
                <label className="mt-3 block">
                  <span className="text-xs font-semibold text-slate-400">
                    Select emergency pickup
                  </span>
                  <select
                    value={selectedPatientIndex}
                    onChange={(event) => {
                      setSelectedPatientIndex(Number(event.target.value));
                      setSimulationStarted(false);
                      setActiveSignal(0);
                      setSelectedHospitalName("");
                      setAIMessage("Click Simulate Emergency to activate AI Copilot.");
                    }}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50"
                  >
                    {patientLocations.map((location, index) => (
                      <option key={location.name} value={index}>
                        {location.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-3 text-xs leading-5 text-slate-400">
                  The route and hospital recommendation update from this pickup point.
                </p>
              </Panel>

              <Panel>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">Your GPS</p>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      Live User Location
                    </h2>
                  </div>
                  <LocateFixed className="text-cyan-300" size={22} />
                </div>

                <button
                  type="button"
                  onClick={startLiveLocation}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-400/20 transition hover:bg-cyan-300"
                >
                  <LocateFixed size={17} />
                  Show My Live Location
                </button>

                <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-5 text-slate-300">
                  <p>{locationStatus}</p>
                  {userLocation && (
                    <p className="mt-2 text-slate-400">
                      {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                      {" "}±{Math.round(userLocation.accuracy || 0)}m
                    </p>
                  )}
                </div>
              </Panel>

              <Panel className="animate-soft-enter">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="eyebrow">Driver Status</p>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      {driverSession?.name || "Guest Operator"}
                    </h2>
                  </div>

                  <ShieldCheck className="text-emerald-300" size={24} />
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {driverSession
                    ? "Verified session active. Dispatch controls are ready."
                    : "Login as an ambulance driver to initialize dispatch identity."}
                </p>
              </Panel>

              {simulationStarted && (
                <div className="animate-soft-enter">
                  <EmergencyAlert />
                </div>
              )}

              <Panel>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-white">Emergency Feed</h2>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      simulationStarted
                        ? "status-pulse bg-red-500/20 text-red-200"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {simulationStarted ? "Active" : "Monitoring"}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <InfoCard
                    title={simulationStarted ? "Cardiac Arrest Detected" : "No active incident"}
                    detail={`${selectedPatient.area}, Bangalore`}
                    tone={simulationStarted ? "red" : "slate"}
                  />
                  <InfoCard
                    title={simulationStarted ? "Ambulance Deployed" : "Awaiting Dispatch"}
                    detail={simulationStarted ? `ETA to hospital: ${routeEta} mins` : "Standing by"}
                    tone={simulationStarted ? "cyan" : "slate"}
                  />
                  <InfoCard
                    title={simulationStarted ? "Citizen Alerts Sent" : "No active alerts"}
                    detail={simulationStarted ? "248 devices notified" : "Notification mesh idle"}
                    tone={simulationStarted ? "emerald" : "slate"}
                  />
                </div>
              </Panel>

              <Panel>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">Hospital Search</p>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      Manual Destination
                    </h2>
                  </div>
                  <Search className="text-cyan-300" size={21} />
                </div>

                <label className="mt-4 block">
                  <span className="text-xs font-semibold text-slate-400">
                    Search hospital or specialty
                  </span>
                  <input
                    value={hospitalQuery}
                    onChange={(event) => setHospitalQuery(event.target.value)}
                    placeholder="e.g. Manipal, trauma, cardiac"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"
                  />
                </label>

                <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
                  {hospitalResults.map((hospital) => (
                    <button
                      key={hospital.name}
                      type="button"
                      onClick={() => {
                        setSelectedHospitalName(hospital.name);
                        setHospitalQuery(hospital.name);
                        setSimulationStarted(false);
                        setActiveSignal(0);
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                        hospital.name === selectedHospital.name
                          ? "border-cyan-300/40 bg-cyan-300/10"
                          : "border-white/10 bg-white/[0.03] hover:border-white/20"
                      }`}
                    >
                      <p className="text-sm font-bold text-white">{hospital.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{hospital.specialty}</p>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedHospitalName("");
                    setHospitalQuery("");
                    setSimulationStarted(false);
                    setActiveSignal(0);
                  }}
                  className="mt-3 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Use nearest hospital automatically
                </button>
              </Panel>

              <Panel>
                <h2 className="text-lg font-bold text-white">Hospital</h2>
                <div className="mt-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                    <Hospital size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">
                      {selectedHospital.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {selectedHospital.specialty}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <RouteFact label="Hospital ETA" value={`${routeEta} min`} />
                  <RouteFact label="Distance" value={`${routeDistance.toFixed(1)} km`} />
                  <RouteFact label="Selection" value={selectedHospitalName ? "Manual" : "Nearest"} />
                  <RouteFact label="Handoff bay" value={selectedHospital.handoffBay} />
                </div>
              </Panel>
            </aside>

            <section className="space-y-4">
              <section className="map-focus-frame animate-map-rise overflow-hidden rounded-[28px] border border-cyan-300/25 bg-slate-900 shadow-2xl shadow-cyan-950/30">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/65 px-5 py-4 backdrop-blur">
                  <div>
                    <p className="eyebrow">Live Emergency Corridor</p>
                    <h2 className="mt-1 text-2xl font-black text-white">
                      {selectedPatient.area} to {selectedHospital.name}
                    </h2>
                  </div>

                  <span
                    className={`rounded-full px-4 py-2 text-sm font-bold ${
                      simulationStarted
                        ? "status-pulse bg-emerald-400/15 text-emerald-200"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {simulationStarted ? "Green corridor active" : "Standby"}
                  </span>
                </div>

                <div className="h-[58vh] min-h-[520px]">
                  <LiveMap
                    hospital={selectedHospital}
                    patientLocation={selectedPatient}
                    routePoints={routePoints}
                    simulationStarted={simulationStarted}
                    userLocation={userLocation}
                  />
                </div>
              </section>

              <div className="h-[260px]">
                <AnalyticsCharts simulationStarted={simulationStarted} />
                <div className="grid gap-4 xl:grid-cols-2">

  {/* DRIVER HANDOFF */}

  <Panel>

    <h2 className="text-lg font-bold text-white">
      Driver Handoff
    </h2>

    <div className="mt-4 space-y-3 text-sm text-slate-300">

      <RouteFact
        label="Patient pickup"
        value={selectedPatient.name}
      />

      <RouteFact
        label="Clearance lane"
        value={
          simulationStarted
            ? "Outer Ring Road"
            : "--"
        }
      />

      <RouteFact
        label="Police support"
        value={
          simulationStarted
            ? "2 units"
            : "--"
        }
      />

    </div>

  </Panel>

  {/* GPS ALERT */}

  <Panel>

    <h2 className="text-lg font-bold text-white">
      Nearby User Alert
    </h2>

    <p className="mt-2 text-sm leading-6 text-slate-400">

      Sends a GPS-based clearance message
      to nearby citizens in the demo
      alert radius.

    </p>

    <div className="mt-4 flex flex-wrap gap-2">

      <button
        type="button"
        onClick={playSiren}
        className="inline-flex items-center gap-2 rounded-xl border border-red-300/20 bg-red-400/10 px-3 py-2 text-sm font-bold text-red-200 transition hover:bg-red-400/15"
      >

        <Volume2 size={16} />

        Siren

      </button>

      <button
        type="button"
        onClick={dispatchNearbyAlert}
        className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/15"
      >

        <Send size={16} />

        Send GPS Alert

      </button>

    </div>

    <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-5 text-slate-300">

      {alertStatus}

    </p>

  </Panel>

</div>
              </div>
            </section>

            <aside className="space-y-4">
              <Panel className="animate-soft-enter">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">AI Copilot</p>
                    <h2 className="mt-1 text-lg font-bold text-white">Dispatch Brief</h2>
                  </div>

                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-200">
                    {isLoadingAI ? "Thinking" : "Ready"}
                  </span>
                </div>

                <div className="mt-4 min-h-[250px] rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                  <p className="whitespace-pre-line text-sm leading-7 text-slate-300">
                    {aiMessage}
                  </p>
                </div>
              </Panel>

              <Panel>
                <h2 className="text-lg font-bold text-white">Smart Signals</h2>

                <div className="mt-4 space-y-3">
                  {signals.map((signal, index) => (
                    <SignalCard
                      key={signal}
                      signal={signal}
                      active={simulationStarted && index === activeSignal}
                    />
                  ))}
                </div>
              </Panel>

              <Panel>
                <h2 className="text-lg font-bold text-white">Driver Handoff</h2>

                <div className="mt-4 space-y-3 text-sm text-slate-300">
                  <RouteFact label="Patient pickup" value={selectedPatient.name} />
                  <RouteFact label="Clearance lane" value={simulationStarted ? "Outer Ring Road" : "--"} />
                  <RouteFact label="Police support" value={simulationStarted ? "2 units" : "--"} />
                </div>
              </Panel>

              <Panel>
                <h2 className="text-lg font-bold text-white">Nearby User Alert</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Sends a GPS-based clearance message to nearby citizens in the
                  demo alert radius.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={playSiren}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-300/20 bg-red-400/10 px-3 py-2 text-sm font-bold text-red-200 transition hover:bg-red-400/15"
                  >
                    <Volume2 size={16} />
                    Siren
                  </button>

                  <button
                    type="button"
                    onClick={dispatchNearbyAlert}
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/15"
                  >
                    <Send size={16} />
                    Send GPS Alert
                  </button>
                </div>

                <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-5 text-slate-300">
                  {alertStatus}
                </p>
              </Panel>
            </aside>
          </section>
        </div>
      </div>
    </main>
  );
};

const Panel = ({ children, className = "" }) => (
  <section className={`rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-xl shadow-black/10 ${className}`}>
    {children}
  </section>
);

const MetricCard = ({ label, value, icon: Icon, color, active }) => (
  <div className={`rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-xl shadow-black/10 ${active ? "animate-soft-enter" : ""}`}>
    <div className="flex items-center justify-between">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      <Icon className={color} size={20} />
    </div>

    <p className={`mt-4 text-3xl font-black ${color}`}>{value}</p>
  </div>
);

const InfoCard = ({ title, detail, tone }) => {
  const toneClasses = {
    cyan: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
    emerald: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
    red: "border-red-300/20 bg-red-300/10 text-red-200",
    slate: "border-white/10 bg-white/[0.04] text-slate-300",
  };

  return (
    <div className={`rounded-xl border p-3 transition-colors duration-500 ${toneClasses[tone]}`}>
      <p className="text-sm font-bold">{title}</p>
      <p className="mt-1 text-xs opacity-80">{detail}</p>
    </div>
  );
};

const RouteFact = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
    <span className="text-slate-400">{label}</span>
    <span className="text-right font-semibold text-white">{value}</span>
  </div>
);

const getDistanceKm = ([lng1, lat1], [lng2, lat2]) => {
  const toRadians = (degree) => (degree * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const findNearestHospital = (patientLocation, hospitalOptions) =>
  hospitalOptions.reduce((nearest, hospital) => {
    const distance = getDistanceKm(patientLocation.coordinates, hospital.coordinates);

    if (!nearest || distance < nearest.distance) {
      return {
        ...hospital,
        distance,
      };
    }

    return nearest;
  }, null);

const buildRoute = (start, end) => {
  const [startLng, startLat] = start;
  const [endLng, endLat] = end;

  return [
    start,
    [
      startLng + (endLng - startLng) * 0.28,
      startLat + (endLat - startLat) * 0.2 + 0.006,
    ],
    [
      startLng + (endLng - startLng) * 0.58,
      startLat + (endLat - startLat) * 0.62 - 0.004,
    ],
    end,
  ];
};

export default Dashboard;
