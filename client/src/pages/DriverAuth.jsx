import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Ambulance,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import driverReady from "../assets/driver-ready.svg";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  license: "",
  ambulanceId: "",
  hospital: "",
  password: "",
};

const DriverAuth = ({ mode }) => {
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");

  const title = isRegister ? "Driver Registration" : "Driver Login";
  const subtitle = isRegister
    ? "Create a verified ambulance-driver profile for dispatch access."
    : "Sign in to receive emergency corridor assignments.";

  const requiredFields = useMemo(
    () =>
      isRegister
        ? ["name", "email", "phone", "license", "ambulanceId", "hospital", "password"]
        : ["email", "password"],
    [isRegister]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const missingField = requiredFields.find((field) => !form[field].trim());

    if (missingField) {
      setMessage("Please complete all required driver details.");
      return;
    }

    if (isRegister) {
      localStorage.setItem(
        "lifelaneDriver",
        JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          license: form.license,
          ambulanceId: form.ambulanceId,
          hospital: form.hospital,
        })
      );

      setMessage("Driver profile created. Redirecting to dashboard...");
    } else {
      const savedDriver = JSON.parse(localStorage.getItem("lifelaneDriver") || "null");
      const driverName = savedDriver?.name || "Ambulance Driver";

      localStorage.setItem(
        "lifelaneDriverSession",
        JSON.stringify({
          email: form.email,
          name: driverName,
          signedInAt: new Date().toISOString(),
        })
      );

      setMessage("Login successful. Opening command dashboard...");
    }

    window.setTimeout(() => navigate("/"), 650);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="grid min-h-screen lg:grid-cols-[1fr_480px]">
        <section className="relative flex items-center overflow-hidden px-6 py-10 sm:px-10 lg:px-14">
          <img
            src={driverReady}
            alt="Ambulance driver dispatch console"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(34,211,238,0.24),transparent_30%),linear-gradient(90deg,rgba(2,6,23,0.98),rgba(2,6,23,0.7))]" />

          <div className="relative max-w-2xl">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-200"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>

            <div className="mt-12 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/30">
              <Ambulance size={30} />
            </div>

            <h1 className="mt-8 max-w-xl text-4xl font-black leading-tight text-white sm:text-5xl">
              JeevaSetu Driver Operations
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">
              Verified drivers get dispatch details, route priority, hospital
              handoff data, and corridor clearance updates in one focused console.
            </p>

            <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
              {["Verified ID", "Live Dispatch", "Hospital Sync"].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] p-4"
                >
                  <BadgeCheck className="text-emerald-300" size={22} />
                  <p className="mt-3 text-sm font-semibold text-slate-100">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center bg-slate-950 px-6 py-10 sm:px-10">
          <form
            onSubmit={handleSubmit}
            className="w-full rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/30"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300">
                Ambulance Access
              </p>
              <h2 className="mt-3 text-3xl font-bold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{subtitle}</p>
            </div>

            <div className="mt-7 grid gap-4">
              {isRegister && (
                <>
                  <Field
                    icon={User}
                    label="Full name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Driver name"
                  />
                  <Field
                    icon={Phone}
                    label="Mobile number"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                  />
                </>
              )}

              <Field
                icon={Mail}
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="driver@jeevasetu.ai"
              />

              {isRegister && (
                <>
                  <Field
                    icon={ShieldCheck}
                    label="Driving license ID"
                    name="license"
                    value={form.license}
                    onChange={handleChange}
                    placeholder="KA-EMS-2048"
                  />
                  <Field
                    icon={Ambulance}
                    label="Ambulance unit ID"
                    name="ambulanceId"
                    value={form.ambulanceId}
                    onChange={handleChange}
                    placeholder="AMB-BLR-112"
                  />
                  <Field
                    icon={Building2}
                    label="Assigned hospital"
                    name="hospital"
                    value={form.hospital}
                    onChange={handleChange}
                    placeholder="Manipal Hospital"
                  />
                </>
              )}

              <Field
                icon={Lock}
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
              />
            </div>

            {message && (
              <p className="mt-5 rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 shadow-lg shadow-cyan-400/25 transition hover:bg-cyan-300"
            >
              {isRegister ? "Register Driver" : "Login Driver"}
            </button>

            <p className="mt-5 text-center text-sm text-slate-400">
              {isRegister ? "Already registered?" : "New ambulance driver?"}{" "}
              <Link
                to={isRegister ? "/driver/login" : "/driver/register"}
                className="font-semibold text-cyan-300 hover:text-cyan-200"
              >
                {isRegister ? "Login" : "Create account"}
              </Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
};

const Field = ({
  icon: Icon,
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
}) => (
  <label className="block">
    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
      {label}
    </span>

    <span className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 transition focus-within:border-cyan-300/50">
      <Icon className="shrink-0 text-cyan-300" size={18} />
      <input
        className="w-full bg-transparent text-sm outline-none placeholder:text-slate-600"
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </span>
  </label>
);

export default DriverAuth;
