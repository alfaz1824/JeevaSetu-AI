import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";

const defaultRoute = [
  [77.5946, 12.9716],
  [77.596, 12.9725],
  [77.598, 12.974],
  [77.6, 12.976],
  [77.603, 12.978],
  [77.606, 12.98],
];

const LiveMap = ({
  hospital,
  patientLocation,
  routePoints = defaultRoute,
  simulationStarted,
  userLocation,
}) => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const ambulanceMarker = useRef(null);
  const hospitalMarker = useRef(null);
  const patientMarker = useRef(null);
  const userMarker = useRef(null);
  const hasToken = Boolean(import.meta.env.VITE_MAPBOX_TOKEN);

  useEffect(() => {
    if (!hasToken || map.current) return undefined;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [77.5946, 12.9716],
      zoom: 13,
    });

    map.current.on("load", () => {
      map.current.addSource("traffic-heat", {
        type: "geojson",
        data: createTrafficHeat(routePoints, simulationStarted),
      });

      map.current.addLayer({
        id: "traffic-heatmap",
        type: "heatmap",
        source: "traffic-heat",
        maxzoom: 15,
        paint: {
          "heatmap-weight": ["get", "intensity"],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 1, 15, 3],
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(0,255,255,0)",
            0.2,
            "#22d3ee",
            0.4,
            "#34d399",
            0.6,
            "#facc15",
            0.8,
            "#fb923c",
            1,
            "#ef4444",
          ],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 20, 15, 45],
          "heatmap-opacity": simulationStarted ? 0.62 : 0.82,
        },
      });

      map.current.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: { type: "LineString", coordinates: routePoints },
        },
      });

      map.current.addLayer({
        id: "route",
        type: "line",
        source: "route",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#22d3ee",
          "line-width": 6,
          "line-opacity": 0.95,
        },
      });

      const ambulanceElement = document.createElement("div");
      ambulanceElement.className =
        "map-marker-pulse h-8 w-8 rounded-full border-4 border-white bg-red-500 shadow-[0_0_22px_rgba(239,68,68,0.9)]";

      ambulanceMarker.current = new mapboxgl.Marker({ element: ambulanceElement })
        .setLngLat(routePoints[0])
        .addTo(map.current);

      const patientElement = document.createElement("div");
      patientElement.className =
        "h-5 w-5 rounded-full border-2 border-white bg-yellow-400 shadow-[0_0_14px_rgba(250,204,21,0.8)]";

      patientMarker.current = new mapboxgl.Marker({ element: patientElement })
        .setLngLat(routePoints[0])
        .addTo(map.current);

      const hospitalElement = document.createElement("div");
      hospitalElement.className =
        "h-6 w-6 rounded-lg border-2 border-white bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.8)]";

      hospitalMarker.current = new mapboxgl.Marker({ element: hospitalElement })
        .setLngLat(routePoints[routePoints.length - 1])
        .addTo(map.current);

      const userElement = document.createElement("div");
      userElement.className =
        "map-marker-pulse hidden h-7 w-7 rounded-full border-4 border-white bg-blue-500 shadow-[0_0_18px_rgba(59,130,246,0.9)]";

      userMarker.current = new mapboxgl.Marker({ element: userElement })
        .setLngLat(routePoints[0])
        .addTo(map.current);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [hasToken]);

  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;

    const routeSource = map.current.getSource("route");

    routeSource?.setData({
      type: "Feature",
      geometry: { type: "LineString", coordinates: routePoints },
    });

    ambulanceMarker.current?.setLngLat(routePoints[0]);
    patientMarker.current?.setLngLat(routePoints[0]);
    hospitalMarker.current?.setLngLat(routePoints[routePoints.length - 1]);

    const bounds = routePoints.reduce(
      (currentBounds, coordinate) => currentBounds.extend(coordinate),
      new mapboxgl.LngLatBounds(routePoints[0], routePoints[0])
    );

    map.current.fitBounds(bounds, {
      padding: 90,
      duration: 700,
      maxZoom: 13.8,
    });
    const trafficSource = map.current.getSource("traffic-heat");

    trafficSource?.setData(createTrafficHeat(routePoints, simulationStarted));
    if (map.current.getLayer("traffic-heatmap")) {
      map.current.setPaintProperty(
        "traffic-heatmap",
        "heatmap-opacity",
        simulationStarted ? 0.62 : 0.82
      );
    }
  }, [routePoints, simulationStarted]);

  useEffect(() => {
    if (!map.current || !userMarker.current) return;

    const element = userMarker.current.getElement();

    if (!userLocation) {
      element.classList.add("hidden");
      return;
    }

    element.classList.remove("hidden");
    userMarker.current.setLngLat([userLocation.lng, userLocation.lat]);
  }, [userLocation]);

  useEffect(() => {
    if (!simulationStarted || !map.current || !ambulanceMarker.current) {
      return undefined;
    }

    let index = 0;

    const interval = setInterval(() => {
      index = index >= routePoints.length - 1 ? 0 : index + 1;
      ambulanceMarker.current.setLngLat(routePoints[index]);
      map.current.flyTo({
        center: routePoints[index],
        zoom: 14,
        speed: 0.8,
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [routePoints, simulationStarted]);

  if (!hasToken) {
    return (
      <FallbackMap
        hospital={hospital}
        patientLocation={patientLocation}
        routePoints={routePoints}
        simulationStarted={simulationStarted}
        userLocation={userLocation}
      />
    );
  }

  return <div ref={mapContainer} className="h-full min-h-[430px] w-full" />;
};

const FallbackMap = ({
  hospital,
  patientLocation,
  routePoints,
  simulationStarted,
  userLocation,
}) => {
  const userCoordinate = userLocation ? [userLocation.lng, userLocation.lat] : null;
  const projectedRoute = projectRoute(routePoints, userCoordinate);
  const routePath = toSvgPath(projectedRoute);
  const ambulancePoint = simulationStarted
    ? projectedRoute[projectedRoute.length - 1]
    : projectedRoute[0];
  const patientPoint = projectedRoute[0];
  const hospitalPoint = projectedRoute[projectedRoute.length - 1];
  const userPoint = userCoordinate
    ? projectCoordinate(userCoordinate, getBounds([...routePoints, userCoordinate]))
    : null;
  const fallbackHeat = createFallbackHeat(projectedRoute, simulationStarted);

  return (
    <div className="relative h-full min-h-[430px] overflow-hidden bg-slate-950">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:64px_64px]" />
      <div className="absolute left-[12%] top-[18%] h-44 w-44 rounded-full bg-red-500/20 blur-3xl" />
      <div className="absolute right-[10%] top-[28%] h-52 w-52 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="absolute bottom-[12%] left-[35%] h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl" />

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 900 520"
        preserveAspectRatio="none"
        aria-label="Fallback emergency route map"
        role="img"
      >
        <defs>
          <filter id="heatBlur">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>
        {fallbackHeat.map((point) => (
          <circle
            key={point.id}
            cx={point.x}
            cy={point.y}
            r={point.radius}
            fill={point.color}
            filter="url(#heatBlur)"
            opacity={point.opacity}
          />
        ))}
        <path
          d={routePath}
          fill="none"
          stroke="rgba(34,211,238,0.22)"
          strokeWidth="42"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className={simulationStarted ? "route-dash" : ""}
          d={routePath}
          fill="none"
          stroke="#22d3ee"
          strokeDasharray="18 18"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="7"
        />
        <path
          d="M118 88 L236 184 L114 284 L278 430"
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="5"
        />
        <path
          d="M778 430 L628 326 L734 236 L626 94"
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="5"
        />
        <circle cx={patientPoint.x} cy={patientPoint.y} r="10" fill="#facc15" />
        <rect
          x={hospitalPoint.x - 11}
          y={hospitalPoint.y - 11}
          width="22"
          height="22"
          rx="6"
          fill="#34d399"
        />
        {userPoint && (
          <circle
            cx={userPoint.x}
            cy={userPoint.y}
            r="12"
            fill="#3b82f6"
            stroke="#ffffff"
            strokeWidth="5"
          />
        )}
      </svg>

      <div
        className={`absolute h-9 w-9 rounded-full border-4 border-white bg-red-500 shadow-[0_0_28px_rgba(239,68,68,0.95)] transition-all duration-700 ${
          simulationStarted ? "map-marker-pulse" : ""
        }`}
        style={{
          left: `${(ambulancePoint.x / 900) * 100}%`,
          top: `${(ambulancePoint.y / 520) * 100}%`,
          transform: "translate(-50%, -50%)",
        }}
      />

      <div className="absolute left-5 top-5 rounded-2xl border border-white/10 bg-slate-950/80 p-4 backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
          Live Traffic Heatmap
        </p>
        <p className="mt-2 text-sm text-slate-300">
          {patientLocation?.name} to {hospital?.name}
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          Clear
          <span className="ml-2 h-2.5 w-2.5 rounded-full bg-yellow-400" />
          Slow
          <span className="ml-2 h-2.5 w-2.5 rounded-full bg-red-500" />
          Dense
        </div>
      </div>

      <div className="absolute bottom-5 right-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm font-semibold text-emerald-200">
        {userLocation
          ? "Blue marker shows your live location"
          : simulationStarted
            ? "Nearest hospital route active"
            : "Select location and simulate"}
      </div>
    </div>
  );
};

const getBounds = (coordinates) => {
  const lngValues = coordinates.map(([lng]) => lng);
  const latValues = coordinates.map(([, lat]) => lat);

  return {
    minLng: Math.min(...lngValues),
    maxLng: Math.max(...lngValues),
    minLat: Math.min(...latValues),
    maxLat: Math.max(...latValues),
  };
};

const projectRoute = (routePoints, extraCoordinate = null) => {
  const bounds = getBounds(
    extraCoordinate ? [...routePoints, extraCoordinate] : routePoints
  );

  return routePoints.map((coordinate) => projectCoordinate(coordinate, bounds));
};

const projectCoordinate = ([lng, lat], bounds) => {
  const { minLng, maxLng, minLat, maxLat } = bounds;
  const lngSpan = maxLng - minLng || 1;
  const latSpan = maxLat - minLat || 1;

  return {
    x: 90 + ((lng - minLng) / lngSpan) * 720,
    y: 440 - ((lat - minLat) / latSpan) * 360,
  };
};

const createTrafficHeat = (routePoints, simulationStarted) => {
  const routeFeatures = routePoints.flatMap((coordinate, index) => {
    const isEndpoint = index === 0 || index === routePoints.length - 1;
    const baseIntensity = simulationStarted
      ? isEndpoint
        ? 0.42
        : 0.25
      : isEndpoint
        ? 1
        : 0.82;

    return [
      createHeatFeature(coordinate, baseIntensity),
      createHeatFeature(offsetCoordinate(coordinate, 0.0035, -0.0022), simulationStarted ? 0.72 : 0.58),
      createHeatFeature(offsetCoordinate(coordinate, -0.004, 0.0028), simulationStarted ? 0.82 : 0.62),
    ];
  });

  return {
    type: "FeatureCollection",
    features: routeFeatures,
  };
};

const createHeatFeature = (coordinates, intensity) => ({
  type: "Feature",
  properties: { intensity },
  geometry: {
    type: "Point",
    coordinates,
  },
});

const offsetCoordinate = ([lng, lat], lngOffset, latOffset) => [
  lng + lngOffset,
  lat + latOffset,
];

const createFallbackHeat = (projectedRoute, simulationStarted) =>
  projectedRoute.flatMap((point, index) => {
    const isEndpoint = index === 0 || index === projectedRoute.length - 1;
    const corridorColor = simulationStarted
      ? isEndpoint
        ? "#22d3ee"
        : "#34d399"
      : isEndpoint
        ? "#ef4444"
        : "#f97316";

    return [
      {
        id: `route-${index}`,
        x: point.x,
        y: point.y,
        radius: isEndpoint ? 72 : 58,
        color: corridorColor,
        opacity: simulationStarted ? 0.36 : 0.48,
      },
      {
        id: `side-a-${index}`,
        x: Math.min(850, point.x + 72),
        y: Math.max(55, point.y - 48),
        radius: 62,
        color: simulationStarted ? "#f97316" : "#facc15",
        opacity: simulationStarted ? 0.3 : 0.34,
      },
      {
        id: `side-b-${index}`,
        x: Math.max(50, point.x - 82),
        y: Math.min(470, point.y + 54),
        radius: 68,
        color: simulationStarted ? "#ef4444" : "#f97316",
        opacity: simulationStarted ? 0.26 : 0.3,
      },
    ];
  });

const toSvgPath = (points) =>
  points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
    .join(" ");

export default LiveMap;
