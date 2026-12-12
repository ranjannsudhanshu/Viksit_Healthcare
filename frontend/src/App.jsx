import { useEffect, useState } from "react";
import PatientDashboard from "./PatientDashboard";
import DoctorDashboard from "./DoctorDashboard";
import AdminDashboard from "./AdminDashboard";
import OperationsPanel from "./OperationsPanel";
import AmbulanceRequest from "./AmbulanceRequest";
import "./App.css";
import "./Homepage.css";

const API = "http://localhost:5000/api";

const services = [
  ["🩺", "Doctor Consultation", "Connect with qualified doctors and book a convenient appointment."],
  ["📅", "Easy Appointments", "Choose a doctor, date and available time slot online."],
  ["🛏️", "Bed Availability", "View general and ICU bed availability at the hospital."],
  ["💊", "Digital Prescriptions", "Access prescriptions provided by your consulting doctor."],
  ["🩸", "Blood Bank", "Hospital blood-stock coordination and availability information."],
  ["🚑", "Ambulance Booking", "Request ambulance assistance through the hospital desk."]
];

function App() {
  const [role, setRole] = useState("Patient");
  const [mode, setMode] = useState("login");
  const [activeView, setActiveView] = useState("home");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [patientName, setPatientName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [phone, setPhone] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recoveryResult, setRecoveryResult] = useState("");
  const [session, setSession] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // ---------------- RESTORE SESSION ----------------

  useEffect(() => {
    const saved = sessionStorage.getItem("vht_session");

    if (saved) {
      try {
        setSession(JSON.parse(saved));
      } catch {
        sessionStorage.removeItem("vht_session");
      }
    }
  }, []);

  // ---------------- AUTHORIZATION TOKEN ----------------

  useEffect(() => {
    if (window.__vhtFetchPatched) return;

    const originalFetch = window.fetch.bind(window);

    window.fetch = (resource, options = {}) => {
      const url =
        typeof resource === "string"
          ? resource
          : resource?.url || "";

      if (url.startsWith("http://localhost:5000/api/")) {
        const saved = sessionStorage.getItem("vht_session");

        let token = "";

        try {
          token = saved ? JSON.parse(saved).token : "";
        } catch {}

        if (token) {
          const headers = new Headers(
            options.headers ||
            (resource instanceof Request ? resource.headers : undefined)
          );

          headers.set("Authorization", `Bearer ${token}`);

          options = {
            ...options,
            headers
          };
        }
      }

      return originalFetch(resource, options);
    };

    window.__vhtFetchPatched = true;
  }, []);

  // ---------------- GO TO LOGIN ----------------

  const goLogin = (selected = "Patient") => {
    setRole(selected);
    setMode("login");
    setMessage("");

    setActiveView("portal");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------------- LOGIN AND REGISTRATION ----------------

  async function submitAuth(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      let endpoint = "";
      let body = {};

      // PATIENT REGISTRATION
      if (mode === "register") {
        endpoint = "/auth/register";

        body = {
          name: patientName,
          username: username.trim().toLowerCase(),
          email,
          phone,
          dob,
          password,
          recoveryKey
        };
      }

      // HOSPITAL ADMIN LOGIN
      else if (role === "Hospital Admin") {
        endpoint = "/auth/admin/login";

        body = {
          loginId: identifier,
          password
        };
      }

      // DOCTOR LOGIN
      else if (role === "Doctor") {
        endpoint = "/auth/doctor/login";

        body = {
          loginId: identifier,
          password
        };
      }

      // PATIENT LOGIN
      else {
        endpoint = "/auth/login";

        body = {
          phone: identifier,
          password
        };
      }

      const response = await fetch(API + endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to login.");
      }

      const next = {
        token: data.token,
        user: {
          ...data.user,
          role:
            data.user.role === "admin"
              ? "Hospital Admin"
              : data.user.role === "doctor"
              ? "Doctor"
              : "Patient"
        }
      };

      sessionStorage.setItem(
        "vht_session",
        JSON.stringify(next)
      );

      setSession(next);

    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ---------------- PATIENT PASSWORD RECOVERY ----------------

  async function submitRecovery(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(
        API + "/auth/patient/recover",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            phone: identifier,
            dob,
            recoveryKey,
            newPassword
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Password reset failed."
        );
      }

      setMessage(
        data.message || "Password reset successfully."
      );

      setMode("login");
      setPassword("");
      setRecoveryKey("");
      setNewPassword("");

    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ---------------- LOGOUT ----------------

  const logout = () => {
    sessionStorage.removeItem("vht_session");

    setSession(null);
    setPassword("");
    setIdentifier("");
  };

  // ---------------- DASHBOARD ROUTING ----------------

  if (session?.user?.role === "Hospital Admin") {
    return (
      <>
        <AdminDashboard onLogout={logout} />
        <OperationsPanel />
      </>
    );
  }

  if (session?.user?.role === "Doctor") {
    return <DoctorDashboard user={session.user} onLogout={logout} />;
  }

  if (session?.user?.role === "Patient") {
    return (
      <PatientDashboard onLogout={logout}>
        <AmbulanceRequest patient={session.user} />
      </PatientDashboard>
    );
  }

  // ---------------- MAIN WEBSITE ----------------

  return (
    <div className="vht-site">

      {/* NAVBAR */}

      <header className="site-nav">
        <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setActiveView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <span className="brand-mark">✚</span>

          <span>
            Viksit <b>Healthcare</b>
            <small>TECHNOLOGIES</small>
          </span>
        </a>

        <nav className="nav-icon-menu" aria-label="Main navigation">
          {[
            ["home", "M12 2.5 20 5.5v6.2c0 5-3.3 8.4-8 10.1-4.7-1.7-8-5.1-8-10.1V5.5z M9 12l2 2 4-4", "Home"],
            ["about", "M8 5 3 12l5 7 M16 5l5 7-5 7 M14 4l-4 16", "About"],
            ["services", "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M12 7l-5 5 5 5 5-5z M7 12h10", "Services"],
            ["contact", "M4 5h16v11H9l-5 4z M8 9h8 M8 12h5", "Contact"]
          ].map(([view, iconPath, label]) => (
            <button
              key={view}
              className={activeView === view ? "nav-icon-button active" : "nav-icon-button"}
              title={label}
              aria-label={label}
              aria-current={activeView === view ? "page" : undefined}
              onClick={() => { setActiveView(view); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            >
              <span className="nav-icon-glyph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconPath} /></svg></span>
              <small>{label}</small>
            </button>
          ))}
        </nav>

        <button className="nav-cta" onClick={() => goLogin("Patient")}>
          <span className="nav-login-icon">↗</span> Login
        </button>
      </header>

      <main>

        {/* HERO SECTION */}

        {activeView === "home" && (
          <section className="hero-section" id="home">
          <div className="hero-copy">

            <div className="eyebrow">
              <i /> CARE THAT CONNECTS
            </div>

            <h1>
              Better care.
              <br />
              <em>Smarter health.</em>
            </h1>

            <p className="hero-lead">
              Healthcare services made more accessible through
              thoughtful technology and a patient-first approach.
            </p>

            <div className="hero-actions">
              <button
                className="button-primary"
                onClick={() => goLogin("Patient")}
              >
                Book an appointment <span>→</span>
              </button>

              <a className="text-link" href="#services">
                Explore services ↗
              </a>
            </div>

            <div className="hero-trust">
              <span>✓ Patient-focused care</span>
              <span>✓ Connected services</span>
              <span>✓ Simple online access</span>
            </div>
          </div>

          <div className="hero-art" aria-label="Healthcare illustration">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-cross">✚</div>

            <div className="art-card card-top">
              <b>Care, connected.</b>
              <small>Appointments • Records • Support</small>
            </div>

            <div className="art-card card-bottom">
              <span className="pulse">♥</span>
              <div>
                <b>Your health matters</b>
                <small>Every step of the way</small>
              </div>
            </div>

            <div className="art-circle">
              <span>✚</span>
            </div>
          </div>

          <div className="hero-bottom">
            <span>VIKSIT HEALTHCARE TECHNOLOGIES</span>
            <span>BATHINDA · PUNJAB · INDIA</span>
          </div>
        </section>
        )}

        {/* ABOUT SECTION */}

        {activeView === "about" && (
          <section className="about-page" id="about">
            <div className="about-hero">
              <div className="about-copy">
                <div className="eyebrow"><i /> ABOUT THE PROJECT</div>
                <p className="about-kicker">A DIGITAL HEALTHCARE EXPERIENCE BY <b>SR CYBERLAB</b></p>
                <h2>Technology that brings <em>care closer.</em></h2>
                <p className="about-lead">
                  Viksit Healthcare is a patient-focused digital hospital platform concept
                  designed to make everyday healthcare interactions simpler, clearer and
                  more connected for patients, doctors and hospital teams.
                </p>
                <button className="about-cta" onClick={() => goLogin("Patient")}>
                  Get started <span>↗</span>
                </button>
              </div>
              <div className="about-visual" aria-label="Connected healthcare platform illustration">
                <div className="about-visual-glow" />
                <div className="about-orbit orbit-a" />
                <div className="about-orbit orbit-b" />
                <div className="about-center-mark">✚</div>
                <div className="about-float about-float-one"><span>♡</span><b>Patient-first</b><small>Care experience</small></div>
                <div className="about-float about-float-two"><span>⌁</span><b>Connected</b><small>Digital services</small></div>
                <div className="about-float about-float-three"><span>✦</span><b>Simple access</b><small>One platform</small></div>
              </div>
            </div>

            <div className="about-purpose">
              <div className="about-section-label">OUR PURPOSE</div>
              <div>
                <h3>One platform. <em>Many ways to support care.</em></h3>
                <p>
                  From appointment access to digital patient services, the goal is to
                  bring useful hospital interactions into a more organised online
                  experience. The platform is being shaped around usability, clarity
                  and responsible handling of patient access.
                </p>
              </div>
            </div>

            <div className="about-feature-grid">
              <article className="about-feature-card">
                <span>01</span><div className="about-feature-icon">♡</div>
                <h3>People before process</h3>
                <p>Keep the patient journey clear, welcoming and easy to understand.</p>
              </article>
              <article className="about-feature-card">
                <span>02</span><div className="about-feature-icon">⌘</div>
                <h3>Connected services</h3>
                <p>Bring appointments, records, prescriptions and support into one digital experience.</p>
              </article>
              <article className="about-feature-card">
                <span>03</span><div className="about-feature-icon">◇</div>
                <h3>Thoughtful technology</h3>
                <p>Use practical digital tools to support smoother coordination and access.</p>
              </article>
            </div>

            <div className="about-bottom-band">
              <div><span>BUILT WITH A CLEAR PURPOSE</span><h3>Making digital healthcare feel <em>more human.</em></h3></div>
              <button onClick={() => setActiveView("services")}>Explore platform services <span>→</span></button>
            </div>
          </section>
        )}

        {/* SERVICES SECTION */}

        {activeView === "services" && (
          <section className="services-section" id="services">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <i /> OUR SERVICES
              </div>

              <h2>
                Healthcare, made <em>simpler.</em>
              </h2>
            </div>

            <p>
              Explore the services available through our hospital platform.
            </p>
          </div>

          <div className="service-grid">
            {services.map(([icon, title, desc]) => (
              <article className="service-tile" key={title}>
                <span className="service-icon">{icon}</span>

                <h3>{title}</h3>

                <p>{desc}</p>

                <button onClick={() => goLogin("Patient")}>
                  Access service ↗
                </button>
              </article>
            ))}
          </div>
        </section>
        )}

        {/* LOGIN AND REGISTRATION PORTAL */}

        {activeView === "portal" && (
          <section className="portal-section" id="portal">

          <div className="portal-aside">
            <div className="eyebrow">
              <i /> SECURE ACCESS
            </div>

            <h2>
              Your care team,
              <br />
              <em>one portal.</em>
            </h2>

            <p>
              Choose your portal to continue. Patients can create
              an account, while doctor and hospital-admin access
              is provided by the hospital.
            </p>

            <div className="portal-note">
              <span>✦</span>
              For emergencies, contact local emergency services directly.
            </div>
          </div>

          <div className={`auth-card ${role === "Patient" ? "patient-auth-card" : ""}`}>

            {/* ROLE TABS */}

            <div className="auth-tabs">
              {["Patient", "Doctor", "Hospital Admin"].map((r) => (
                <button
                  key={r}
                  className={role === r ? "active" : ""}
                  onClick={() => {
                    setRole(r);
                    setMode("login");
                    setMessage("");
                    setRecoveryKey("");
                  }}
                >
                  {r === "Hospital Admin" ? "Admin" : r}
                </button>
              ))}
            </div>

            <h3>
              {mode === "register"
                ? "Create patient account"
                : mode === "recover"
                ? "Recover your password"
                : `${role} sign in`}
            </h3>

            <p className="auth-sub">
              {mode === "register"
                ? "Create your own username and password to access your patient account."
                : mode === "recover"
                ? "Recover your account using DOB and Secret Recovery Key."
                : role === "Doctor"
                ? "Use the username and temporary password provided by your Hospital Admin."
                : role === "Hospital Admin"
                ? "Sign in with your hospital administrator credentials."
                : "Enter your registered mobile number and password."}
            </p>

            <form
              onSubmit={
                mode === "recover"
                  ? submitRecovery
                  : submitAuth
              }
            >

              {/* PASSWORD RECOVERY FORM */}

              {mode === "recover" ? (
                <>
                  <label>
                    Mobile number
                    <input
                      type="tel"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Registered 10-digit mobile number"
                      pattern="[0-9]{10}"
                      required
                    />
                  </label>

                  <label>
                    Date of birth
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Secret Recovery Key
                    <input
                      type="password"
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="Enter your recovery key"
                      required
                      autoComplete="off"
                    />
                  </label>

                  <label>
                    New password
                    <input
                      type="password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create new password"
                      required
                    />
                  </label>
                </>
              ) : mode === "register" ? (

                /* PATIENT REGISTRATION FORM */

                <>
                  <label>
                    Full name
                    <input
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </label>

                  <label>
                    Username
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
                      placeholder="Create a username (4–20 characters)"
                      minLength={4}
                      maxLength={20}
                      pattern="[A-Za-z0-9._-]{4,20}"
                      autoComplete="username"
                      required
                    />
                    <small className="username-help">Use letters, numbers, dot, underscore or hyphen.</small>
                  </label>

                  <label>
                    Email address
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </label>

                  <label>
                    Mobile number
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      pattern="[0-9]{10}"
                      required
                    />
                  </label>

                  <label>
                    Date of birth
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      required
                    />
                  </label>

                  {/* NEW SECRET RECOVERY KEY FIELD */}

                  <label>
                    Secret Recovery Key
                    <input
                      type="password"
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="Create your secret recovery key"
                      required
                      autoComplete="off"
                    />
                  </label>
                </>
              ) : (

                /* LOGIN FORM */

                <>
                  <label>
                    {role === "Patient"
                      ? "Patient Username / Registered Mobile Number"
                      : role === "Doctor"
                      ? "Doctor ID / Username"
                      : "Admin username"}

                    <input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={
                        role === "Patient"
                          ? "Enter username or 10-digit mobile number"
                          : "Enter your login ID"
                      }
                      required
                      autoComplete="username"
                    />
                  </label>
                </>
              )}

              {/* PASSWORD FIELD */}

              {mode !== "recover" && (
                <label>
                  Password

                  <div className="password-field">
                    <input
                      type={
                        showPassword ? "text" : "password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                      minLength={8}
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </label>
              )}

              {/* SUBMIT BUTTON */}

              <button
                className="button-primary auth-submit"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Please wait…"
                  : mode === "register"
                  ? "Create account"
                  : mode === "recover"
                  ? "Reset password"
                  : "Sign in securely"}

                <span>→</span>
              </button>
            </form>

            {/* MESSAGE */}

            {message && (
              <div className="auth-message" role="status">
                {message}
              </div>
            )}

            {recoveryResult && (
              <div
                className="auth-message"
                style={{
                  whiteSpace: "pre-line",
                  background: "#fff8e8",
                  color: "#6b4a12"
                }}
              >
                {recoveryResult}

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(recoveryResult);
                  }}
                  style={{
                    display: "block",
                    marginTop: 8
                  }}
                >
                  Copy recovery details
                </button>

                <button
                  type="button"
                  onClick={() => setRecoveryResult("")}
                  style={{
                    display: "block",
                    marginTop: 6
                  }}
                >
                  I have saved it
                </button>
              </div>
            )}

            {/* REGISTER / LOGIN SWITCH */}

            {role === "Patient" && mode !== "recover" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode(
                    mode === "register" ? "login" : "register"
                  );

                  setMessage("");
                }}
              >
                {mode === "register"
                  ? "Already registered? Sign in"
                  : "New patient? Create an account"}
              </button>
            )}

            {/* FORGOT PASSWORD */}

            {mode !== "recover" && role === "Patient" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode("recover");
                  setMessage("");
                }}
              >
                Forgot password? Recover with DOB + Secret Key
              </button>
            )}

            {mode === "recover" && (
              <button
                className="mode-switch"
                onClick={() => {
                  setMode("login");
                  setMessage("");
                }}
              >
                Back to sign in
              </button>
            )}

            {role !== "Patient" && (
              <p className="admin-hint">
                Accounts for doctors and hospital administrators
                must be created by the hospital administrator.
              </p>
            )}
          </div>
        </section>
        )}

        {/* CONTACT SECTION */}

        {activeView === "contact" && (
          <section className="contact-page" id="contact">
            <div className="contact-hero">
              <div className="eyebrow"><i /> CONTACT & SUPPORT</div>
              <h2>Let’s make care <em>more connected.</em></h2>
              <p>Have a question about the Viksit Healthcare platform? Reach out through the contact details below.</p>
              <div className="contact-brand-line"><span className="contact-brand-mark">✚</span><span><b>Viksit Healthcare</b><small> A digital healthcare project by SR CyberLab</small></span></div>
            </div>
            <div className="contact-card-grid">
              <article className="contact-card">
                <span className="contact-card-icon">⌖</span><small>OUR LOCATION</small>
                <h3>Bathinda, Punjab</h3><p>India</p>
              </article>
              <article className="contact-card">
                <span className="contact-card-icon">☎</span><small>PHONE SUPPORT</small>
                <h3>Talk to our team</h3><a href="tel:9798035295">+91 97980 35295</a>
              </article>
              <article className="contact-card">
                <span className="contact-card-icon">✉</span><small>EMAIL SUPPORT</small>
                <h3>Sudhanshu Ranjan</h3><a href="mailto:ranjansudhanshu734@gmail.com">ranjansudhanshu734@gmail.com</a>
              </article>
            </div>
            <div className="contact-bottom">
              <div><b>Need to access the platform?</b><span>Sign in to continue to your healthcare portal.</span></div>
              <button onClick={() => goLogin("Patient")}>Go to Login <span>↗</span></button>
            </div>
          </section>
        )}

      </main>

      {/* FOOTER */}

      <footer className="site-footer">
        <div className="footer-main">
          <a className="brand footer-brand" href="#home" onClick={(e) => { e.preventDefault(); setActiveView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <span className="brand-mark">✚</span>
            <span>Viksit <b>Healthcare</b><small>TECHNOLOGIES</small></span>
          </a>
          <div className="footer-project">
            <small>PROJECT DESIGNED & DEVELOPED BY</small>
            <strong>SR <em>CyberLab</em></strong>
            <span>Building thoughtful digital experiences.</span>
          </div>
          <div className="footer-tagline">Care, clarity<br />and connection.</div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Viksit Healthcare Technologies</span>
          <span>Powered by <b>SR CyberLab</b></span>
        </div>
      </footer>

    </div>
  );
}

export default App;