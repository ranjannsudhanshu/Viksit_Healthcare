import React, { useEffect, useMemo, useState } from "react";

const API_URL = "http://localhost:5000/api";

const BLOOD_GROUPS = [
  { group: "A+", minimum: 10 },
  { group: "A-", minimum: 5 },
  { group: "B+", minimum: 10 },
  { group: "B-", minimum: 5 },
  { group: "AB+", minimum: 5 },
  { group: "AB-", minimum: 3 },
  { group: "O+", minimum: 15 },
  { group: "O-", minimum: 5 },
];

const WEEKDAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday",
];

const APPOINTMENT_STATUSES = [
  "Pending", "Confirmed", "Completed", "Cancelled", "Rejected",
];

const emptyDoctor = {
  name: "",
  specialization: "",
  qualification: "",
  experience: "",
  fee: "",
  availableDays: "Mon-Sat",
  startTime: "09:00",
  endTime: "17:00",
};

const emptyBedForm = {
  bedId: "",
  patientName: "",
  patientId: "",
};

const getAvailableDays = (value) => {
  if (Array.isArray(value)) return value;
  if (value === "Mon-Sat") return WEEKDAYS.slice(0, 6);
  if (value === "Mon-Fri") return WEEKDAYS.slice(0, 5);
  if (value === "All Days") return WEEKDAYS;
  return value ? value.split(",").map((day) => day.trim()) : WEEKDAYS.slice(0, 6);
};

const formatAvailableDays = (days) => {
  if (!Array.isArray(days)) return "Mon-Sat";
  if (days.length === 7) return "All Days";

  if (
    days.length === 6 &&
    WEEKDAYS.slice(0, 6).every((day) => days.includes(day))
  ) return "Mon-Sat";

  if (
    days.length === 5 &&
    WEEKDAYS.slice(0, 5).every((day) => days.includes(day))
  ) return "Mon-Fri";

  return days.join(", ");
};

export default function AdminDashboard({ onLogout }) {
  const [activePage, setActivePage] = useState("overview");

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [beds, setBeds] = useState([]);

  const [bloodStock, setBloodStock] = useState(
    BLOOD_GROUPS.map((item) => ({
      ...item,
      units: 0,
    }))
  );

  const [bedData, setBedData] = useState({
    totalBeds: 0,
    occupiedBeds: 0,
    availableBeds: 0,
    general: { total: 0, occupied: 0, available: 0 },
    icu: { total: 0, occupied: 0, available: 0 },
  });

  const [bedForm, setBedForm] = useState(emptyBedForm);
  const [bedFilter, setBedFilter] = useState("All");
  const [bedSubmitting, setBedSubmitting] = useState(false);

  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [doctorLoginForm, setDoctorLoginForm] = useState({ loginId: "", password: "" });
  const [loginTargetDoctor, setLoginTargetDoctor] = useState(null);
  const [loginCredentials, setLoginCredentials] = useState({ loginId: "", password: "" });
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [bloodForm, setBloodForm] = useState({
    group: "O+",
    units: "",
  });
  const [bloodType, setBloodType] = useState("Add");
  const [bloodSubmitting, setBloodSubmitting] = useState(false);

  const [doctorSearch, setDoctorSearch] = useState("");
  const [appointmentSearch, setAppointmentSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ---------------- API REQUEST ----------------

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || data.error || `Request failed (${response.status})`
      );
    }

    return data;
  };

  // ---------------- MESSAGES ----------------

  const showMessage = (text) => {
    setMessage(text);
    setError("");
  };

  // ---------------- LOAD DASHBOARD DATA ----------------

  const loadData = async (showPageLoader = true) => {
    if (showPageLoader) setLoading(true);
    else setRefreshing(true);

    setError("");
    setMessage("");

    try {
      const [
        bedResponse,
        doctorResponse,
        appointmentResponse,
        bloodResponse,
      ] = await Promise.all([
        request("/beds"),
        request("/doctors"),
        request("/appointments"),
        request("/blood-bank"),
      ]);

      // Beds
      const bedList = Array.isArray(bedResponse)
        ? bedResponse
        : bedResponse.beds || [];

      setBeds(bedList);

      const generalBeds = bedList.filter(
        (bed) => bed.type === "General"
      );

      const icuBeds = bedList.filter(
        (bed) => bed.type === "ICU"
      );

      const occupied = (list) =>
        list.filter((bed) => bed.status === "Occupied").length;

      const available = (list) =>
        list.filter((bed) => bed.status === "Available").length;

      setBedData({
        totalBeds: bedList.length,
        occupiedBeds: occupied(bedList),
        availableBeds: available(bedList),
        general: {
          total: generalBeds.length,
          occupied: occupied(generalBeds),
          available: available(generalBeds),
        },
        icu: {
          total: icuBeds.length,
          occupied: occupied(icuBeds),
          available: available(icuBeds),
        },
      });

      // Doctors
      setDoctors(
        Array.isArray(doctorResponse)
          ? doctorResponse
          : doctorResponse.doctors || []
      );

      // Appointments
      setAppointments(
        Array.isArray(appointmentResponse)
          ? appointmentResponse
          : appointmentResponse.appointments || []
      );

      // Blood Bank: backend returns { success, bloodBank }
      const actualBlood = bloodResponse.bloodBank || [];

      setBloodStock(
        BLOOD_GROUPS.map((initial) => {
          const actual = actualBlood.find(
            (item) => item.group === initial.group
          );

          return {
            ...initial,
            units: Number(actual?.units || 0),
          };
        })
      );
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---------------- DOCTOR MANAGEMENT ----------------

  const submitDoctorLogin = async (event, doctor = loginTargetDoctor, credentials = loginCredentials) => {
    event?.preventDefault?.();
    if (!doctor?.id) return;

    const loginId = String(credentials.loginId || "").trim();
    const password = String(credentials.password || "");
    if (!loginId || password.length < 8) {
      showMessage("Enter a username and a password with at least 8 characters.");
      return;
    }

    setLoginSubmitting(true);
    try {
      await request("/auth/doctor/create", {
        method: "POST",
        body: JSON.stringify({ doctorId: doctor.id, loginId, password }),
      });
      setLoginTargetDoctor(null);
      setLoginCredentials({ loginId: "", password: "" });
      setDoctorLoginForm({ loginId: "", password: "" });
      showMessage("Doctor login created successfully. Share the username and temporary password securely with the doctor.");
    } catch (err) {
      showMessage(err.message || "Unable to create doctor login.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const saveDoctor = async (event) => {
    event.preventDefault();

    const payload = {
      name: doctorForm.name.trim(),
      specialization: doctorForm.specialization.trim(),
      qualification: doctorForm.qualification.trim(),
      experience: Number(doctorForm.experience),
      consultationFee: Number(doctorForm.fee),
      availableDays: getAvailableDays(doctorForm.availableDays),
      startTime: doctorForm.startTime,
      endTime: doctorForm.endTime,
    };

    if (
      !payload.name ||
      !payload.specialization ||
      !payload.qualification ||
      !Number.isInteger(payload.experience) ||
      payload.experience < 0 ||
      !Number.isFinite(payload.consultationFee) ||
      payload.consultationFee < 0 ||
      !payload.availableDays.length ||
      payload.startTime >= payload.endTime
    ) {
      showMessage("Please enter valid doctor details.");
      return;
    }

    if (!editingDoctorId && (
      !doctorLoginForm.loginId.trim() ||
      doctorLoginForm.password.length < 8
    )) {
      showMessage("Set a doctor username and a temporary password of at least 8 characters.");
      return;
    }

    try {
      let successText = "Doctor updated successfully.";
      if (editingDoctorId) {
        await request(
          `/doctors/${encodeURIComponent(editingDoctorId)}`,
          { method: "PUT", body: JSON.stringify(payload) }
        );
      } else {
        const created = await request("/doctors", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        if (!created.doctor?.id) {
          throw new Error("Doctor profile was saved, but the new doctor ID was not returned. Refresh and create the login from the doctor list.");
        }

        try {
          await request("/auth/doctor/create", {
            method: "POST",
            body: JSON.stringify({
              doctorId: created.doctor.id,
              loginId: doctorLoginForm.loginId.trim(),
              password: doctorLoginForm.password,
            }),
          });
          successText = "Doctor profile and login created successfully. Share the username and temporary password securely with the doctor.";
        } catch (loginError) {
          setLoginTargetDoctor(created.doctor);
          setLoginCredentials(doctorLoginForm);
          successText = `Doctor profile saved, but login setup needs one more step: ${loginError.message}. Use the Create Login panel below.`;
        }
      }

      setDoctorForm(emptyDoctor);
      setDoctorLoginForm({ loginId: "", password: "" });
      setEditingDoctorId(null);
      await loadData(false);
      showMessage(successText);
    } catch (err) {
      showMessage(err.message || "Unable to save doctor.");
    }
  };

  const editDoctor = (doctor) => {
    setDoctorForm({
      name: doctor.name || "",
      specialization: doctor.specialization || "",
      qualification: doctor.qualification || "",
      experience: doctor.experience ?? "",
      fee: doctor.consultationFee ?? "",
      availableDays: formatAvailableDays(doctor.availableDays),
      startTime: doctor.startTime || "09:00",
      endTime: doctor.endTime || "17:00",
    });

    setEditingDoctorId(doctor.id);
    setActivePage("doctors");
  };

  const cancelDoctorEdit = () => {
    setEditingDoctorId(null);
    setDoctorForm(emptyDoctor);
  };

  const toggleDoctorAvailability = async (doctor) => {
    try {
      await request(
        `/doctors/${encodeURIComponent(doctor.id)}`,
        {
          method: "PUT",
          body: JSON.stringify({
            ...doctor,
            available: !doctor.available,
          }),
        }
      );

      await loadData(false);
      showMessage("Doctor availability updated.");
    } catch (err) {
      showMessage(err.message);
    }
  };

  const deleteDoctor = async (doctor) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${doctor.name}?`
    );

    if (!confirmed) return;

    try {
      await request(
        `/doctors/${encodeURIComponent(doctor.id)}`,
        { method: "DELETE" }
      );

      if (editingDoctorId === doctor.id) {
        cancelDoctorEdit();
      }

      await loadData(false);
      showMessage("Doctor deleted successfully.");
    } catch (err) {
      showMessage(err.message);
    }
  };

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) =>
      `${doctor.name || ""} ${doctor.specialization || ""}`
        .toLowerCase()
        .includes(doctorSearch.toLowerCase())
    );
  }, [doctors, doctorSearch]);

  // ---------------- APPOINTMENTS ----------------

  const updateAppointmentStatus = async (appointment, status) => {
    try {
      await request(
        `/appointments/${encodeURIComponent(appointment.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      await loadData(false);
      showMessage(`Appointment marked ${status}.`);
    } catch (err) {
      showMessage(err.message);
    }
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) =>
      `${appointment.patientName || ""} ${
        appointment.doctorName || ""
      } ${appointment.id || ""}`
        .toLowerCase()
        .includes(appointmentSearch.toLowerCase())
    );
  }, [appointments, appointmentSearch]);

  // ---------------- BLOOD BANK ----------------

  const totalAvailableBlood = bloodStock.reduce(
    (sum, item) => sum + item.units,
    0
  );

  const lowStockGroups = bloodStock.filter(
    (item) => item.units < item.minimum
  );

  const submitBloodTransaction = async (event) => {
    event.preventDefault();

    const units = Number(bloodForm.units);

    if (!Number.isInteger(units) || units <= 0 || units > 100) {
      showMessage("Please enter valid units (1 to 100).");
      return;
    }

    setBloodSubmitting(true);

    try {
      const group = encodeURIComponent(bloodForm.group);

      if (bloodType === "Add") {
        await request(`/blood-bank/${group}/add`, {
          method: "POST",
          body: JSON.stringify({ units }),
        });

        showMessage(`${units} units added to ${bloodForm.group}.`);
      } else {
        await request(`/blood-bank/${group}/remove`, {
          method: "POST",
          body: JSON.stringify({ units }),
        });

        showMessage(`${units} units issued from ${bloodForm.group}.`);
      }

      setBloodForm({
        group: "O+",
        units: "",
      });

      await loadData(false);
    } catch (err) {
      showMessage(err.message);
    } finally {
      setBloodSubmitting(false);
    }
  };

  const downloadBloodReport = () => {
    const headers = [
      "Blood Group",
      "Available Units",
      "Minimum Required",
      "Stock Status",
    ];

    const rows = bloodStock.map((item) => [
      item.group,
      item.units,
      item.minimum,
      item.units < item.minimum ? "Low Stock" : "Sufficient",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Viksit-Healthcare-Blood-Report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // ---------------- BEDS & ICU ----------------

  const availableBeds = beds.filter(
    (bed) => bed.status === "Available"
  );

  const filteredBeds = beds.filter((bed) => {
    if (bedFilter === "All") return true;
    if (bedFilter === "General") return bed.type === "General";
    if (bedFilter === "ICU") return bed.type === "ICU";
    if (bedFilter === "Available") return bed.status === "Available";
    if (bedFilter === "Occupied") return bed.status === "Occupied";
    return true;
  });

  const assignBed = async (event) => {
    event.preventDefault();

    if (!bedForm.bedId || !bedForm.patientName.trim()) {
      showMessage("Please select a bed and enter patient name.");
      return;
    }

    setBedSubmitting(true);

    try {
      await request("/beds/assign", {
        method: "POST",
        body: JSON.stringify({
          bedId: bedForm.bedId,
          patientName: bedForm.patientName.trim(),
          patientId: bedForm.patientId.trim(),
        }),
      });

      setBedForm(emptyBedForm);
      await loadData(false);
      showMessage("Bed assigned successfully.");
    } catch (err) {
      showMessage(err.message);
    } finally {
      setBedSubmitting(false);
    }
  };

  const dischargePatient = async (bed) => {
    const confirmed = window.confirm(
      `Discharge ${bed.patientName} from ${bed.bedNumber}?`
    );

    if (!confirmed) return;

    try {
      await request(
        `/beds/${encodeURIComponent(bed.id)}/discharge`,
        { method: "PATCH" }
      );

      await loadData(false);
      showMessage("Patient discharged and bed released.");
    } catch (err) {
      showMessage(err.message);
    }
  };

  // ---------------- PATIENT RECORDS ----------------

  const patientRecords = useMemo(() => {
    return appointments;
  }, [appointments]);

  // ---------------- UI HELPERS ----------------

  const navItems = [
    ["overview", "Overview", "⌂"],
    ["doctors", "Doctors", "⚕"],
    ["appointments", "Appointments", "▣"],
    ["patients", "Patients", "♙"],
    ["beds", "Beds & ICU", "▤"],
    ["blood", "Blood Bank", "♥"],
    ["reports", "Reports", "▥"],
  ];

  const Card = ({ title, value, note }) => (
    <div className="sc-card">
      <div className="sc-muted">{title}</div>
      <div className="sc-number">{value}</div>
      {note && <div className="sc-muted">{note}</div>}
    </div>
  );

  const Empty = ({ text }) => (
    <div className="sc-empty">{text}</div>
  );

  if (loading) {
    return (
      <div className="sc-loading">
        <div className="sc-spinner" />
        <h3>Loading Viksit Healthcare Technologies Admin Dashboard...</h3>
        {error && <p className="sc-alert">{error}</p>}
        <button
          className="sc-btn secondary"
          onClick={onLogout}
          type="button"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="sc-admin">
      <style>{`
        * { box-sizing: border-box; }

        .sc-login-setup { grid-column: 1 / -1; padding: 17px; border: 1px solid #e6e0fb; border-radius: 14px; background: linear-gradient(135deg,#faf8ff,#fff); }
        .sc-login-setup strong { display:block; color:#392d70; margin-bottom:5px; }
        .sc-login-setup p { margin:0 0 13px; color:#7b7894; font-size:12px; }
        .sc-login-setup small { display:block; margin-top:10px; color:#7b7894; font-size:11px; }
        .sc-login-panel { border-color:#dcd4fa; background:linear-gradient(135deg,#fbfaff,#fff); }

        .sc-admin {
          min-height: 100vh; color: #17324d;
          background: radial-gradient(circle at 85% 0%, #e1f7f3 0, transparent 28%), #f3f8fb;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .sc-topbar {
          position: sticky; top: 0; z-index: 20; display: flex; justify-content: space-between;
          align-items: center; gap: 16px; flex-wrap: wrap; padding: 19px clamp(18px,3vw,42px);
          color: #fff; background: linear-gradient(112deg,#103b5b 0%,#087f83 58%,#13a18b 100%);
          box-shadow: 0 12px 32px #123b6824;
        }
        .sc-topbar h2 { margin: 0 0 4px; font-size: clamp(19px,2vw,25px); letter-spacing: -.5px; }
        .sc-topbar small { color: #d5f3ee; }
        .sc-layout { display: grid; grid-template-columns: 258px minmax(0,1fr); min-height: calc(100vh - 78px); }
        .sc-sidebar { padding: 22px 15px; background: #fff; border-right: 1px solid #e1edf0; box-shadow: 8px 0 30px #17465a08; }
        .sc-nav { display:flex; align-items:center; width:100%; border:1px solid transparent; padding:13px 15px; margin:5px 0; border-radius:12px; text-align:left; background:transparent; cursor:pointer; font-size:14px; font-weight:650; color:#587184; transition:all .18s ease; }
        .sc-nav:hover { background:#eef8f7; color:#087f83; transform:translateX(2px); }
        .sc-nav.active { background:linear-gradient(100deg,#e4f7f3,#edf7fc); border-color:#ccebe5; color:#087f83; box-shadow:inset 3px 0 #0b9489; }
        .sc-main { padding: clamp(18px,3vw,38px); min-width:0; max-width:1600px; width:100%; }
        .sc-heading { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:22px; }
        .sc-heading h2 { margin:0; color:#143b56; font-size:clamp(22px,2vw,29px); letter-spacing:-.7px; }
        .sc-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:17px; margin-bottom:24px; }
        .sc-card,.sc-panel { background:#fff; border:1px solid #e2edf0; border-radius:18px; padding:21px; box-shadow:0 8px 26px #17465a0b; margin-bottom:18px; }
        .sc-card { transition:transform .18s ease,box-shadow .18s ease; }
        .sc-card:hover { transform:translateY(-3px); box-shadow:0 14px 32px #17465a15; }
        .sc-number { font-size:31px; font-weight:800; margin:10px 0; color:#087f83; letter-spacing:-1px; }
        .sc-muted { color:#78909d; font-size:13px; }
        .sc-panel h3 { margin:0 0 16px; color:#173f58; font-size:18px; }
        .sc-form { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:14px; }
        .sc-field label { display:block; font-size:13px; margin-bottom:7px; font-weight:700; color:#496477; }
        .sc-field input,.sc-field select,.sc-main input,.sc-main select { width:100%; padding:12px 13px; border:1px solid #d5e4e9; border-radius:10px; background:#fbfdfe; color:#173f58; min-width:0; font-size:14px; }
        .sc-field input:focus,.sc-field select:focus,.sc-main input:focus,.sc-main select:focus { outline:3px solid #bcece5; border-color:#0b9489; background:#fff; }
        .sc-btn { border:0; background:linear-gradient(110deg,#087f83,#13a18b); color:#fff; padding:11px 17px; border-radius:10px; cursor:pointer; font-weight:750; box-shadow:0 5px 12px #087f8322; transition:transform .18s ease,filter .18s ease; }
        .sc-btn:hover { filter:brightness(1.06); transform:translateY(-1px); }
        .sc-btn:disabled { opacity:.55; cursor:not-allowed; transform:none; }
        .sc-btn.secondary { background:#eaf3f7; color:#315b70; box-shadow:none; }
        .sc-btn.danger { background:#c94d58; box-shadow:none; }
        .sc-btn.success { background:#0d967b; }
        .sc-actions { display:flex; gap:9px; flex-wrap:wrap; align-items:center; }
        .sc-table-wrap { overflow-x:auto; border:1px solid #e6eff2; border-radius:12px; }
        .sc-table { width:100%; border-collapse:collapse; min-width:650px; background:white; }
        .sc-table th,.sc-table td { padding:14px; text-align:left; border-bottom:1px solid #edf2f4; font-size:13px; }
        .sc-table th { background:#eff8f8; color:#315c70; font-weight:750; }
        .sc-table tr:hover td { background:#f8fcfc; }
        .sc-input-search { width:100%; max-width:340px; padding:12px 14px; border:1px solid #d5e4e9; border-radius:11px; margin-bottom:15px; }
        .sc-alert,.sc-success { padding:13px 16px; border-radius:12px; margin-bottom:16px; border:1px solid transparent; }
        .sc-alert { background:#fff1f0; color:#a32d25; border-color:#ffd8d4; }
        .sc-success { background:#e9f8f2; color:#147456; border-color:#ccefe1; }
        .sc-empty { padding:26px; text-align:center; color:#78909d; background:#f8fbfc; border-radius:12px; }
        .sc-loading { min-height:70vh; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:12px; color:#416477; }
        .sc-spinner { width:38px; height:38px; border:4px solid #d8eeeb; border-top-color:#0b9489; border-radius:50%; animation:scspin .8s linear infinite; }
        @keyframes scspin { to { transform:rotate(360deg); } }
        .sc-pill { display:inline-block; padding:5px 10px; border-radius:20px; background:#eaf5f5; color:#287a79; font-size:12px; font-weight:700; }
        .sc-warning { color:#b7791f; font-weight:750; }
        .sc-green { color:#0b8b70; font-weight:750; }
        .sc-bed-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(155px,1fr)); gap:14px; }
        .sc-bed { padding:16px; border:1px solid #dfebee; border-radius:14px; background:linear-gradient(145deg,#fff,#f8fcfc); }
        .sc-bed.available { border-left:5px solid #13a18b; }
        .sc-bed.occupied { border-left:5px solid #dc6872; }
        .sc-bed strong { display:block; margin-bottom:8px; color:#173f58; }
        .sc-bed small { color:#78909d; display:block; margin-top:6px; }
        .sc-back-btn { background:#fff; color:#126b70; border:1px solid #d4eae7; border-radius:10px; padding:10px 14px; font-weight:750; cursor:pointer; }
        .sc-back-btn:hover { background:#e7f7f4; }
        @media(max-width:850px) {
          .sc-layout { grid-template-columns:1fr; }
          .sc-sidebar { display:flex; overflow-x:auto; gap:6px; padding:12px; border-right:0; border-bottom:1px solid #e1edf0; }
          .sc-nav { white-space:nowrap; width:auto; margin:0; }
          .sc-nav:hover { transform:none; }
          .sc-main { padding:18px; }
        }
        @media(max-width:520px) { .sc-topbar { position:static; } .sc-topbar .sc-actions { width:100%; } .sc-card,.sc-panel { padding:16px; border-radius:14px; } }
`}</style>

      {/* TOP BAR */}
      <header className="sc-topbar">
        <div>
          <h2>Viksit Healthcare Technologies Admin</h2>
          <small>Hospital Management Dashboard</small>
        </div>

        <div className="sc-actions">
          <button
            className="sc-back-btn"
            type="button"
            onClick={onLogout}
          >
            Back to Home
          </button>

          <button
            className="sc-btn secondary"
            type="button"
            onClick={() => loadData(false)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <span>Hospital Admin</span>
        </div>
      </header>

      <div className="sc-layout">
        {/* SIDEBAR */}
        <aside className="sc-sidebar">
          {navItems.map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              className={`sc-nav ${activePage === id ? "active" : ""}`}
              onClick={() => setActivePage(id)}
            >
              {icon} &nbsp; {label}
            </button>
          ))}
        </aside>

        <main className="sc-main">
          {error && <div className="sc-alert">{error}</div>}
          {message && <div className="sc-success">{message}</div>}

          {/* OVERVIEW */}
          {activePage === "overview" && (
            <>
              <div className="sc-heading">
                <h2>Dashboard Overview</h2>
                <span className="sc-muted">
                  Viksit Healthcare Technologies Hospital
                </span>
              </div>

              <div className="sc-grid">
                <Card title="Total Doctors" value={doctors.length} />
                <Card title="Total Appointments" value={appointments.length} />

                <Card
                  title="Completed Appointments"
                  value={appointments.filter((a) => a.status === "Completed").length}
                />

                <Card
                  title="Pending Appointments"
                  value={appointments.filter((a) => a.status === "Pending").length}
                />

                <Card
                  title="Available Blood Units"
                  value={totalAvailableBlood}
                />

                <Card title="Available Beds" value={bedData.availableBeds} />
              </div>

              <div className="sc-panel">
                <h3>Hospital Summary</h3>
                <p>Doctors registered: <b>{doctors.length}</b></p>
                <p>Total appointments: <b>{appointments.length}</b></p>
                <p>Available blood units: <b>{totalAvailableBlood}</b></p>
                <p>General beds available: <b>{bedData.general.available}</b></p>
                <p>ICU beds available: <b>{bedData.icu.available}</b></p>
              </div>

              <div className="sc-panel">
                <h3>Low Blood Stock Alerts</h3>

                {lowStockGroups.length === 0 ? (
                  <p className="sc-green">All blood groups have sufficient stock.</p>
                ) : (
                  lowStockGroups.map((item) => (
                    <p key={item.group} className="sc-warning">
                      {item.group}: {item.units} available
                      (minimum {item.minimum})
                    </p>
                  ))
                )}
              </div>
            </>
          )}

          {/* DOCTORS */}
          {activePage === "doctors" && (
            <>
              <div className="sc-heading">
                <h2>Doctor Management</h2>
                <span className="sc-muted">
                  {doctors.length} registered doctors
                </span>
              </div>

              <div className="sc-panel">
                <h3>{editingDoctorId ? "Edit Doctor" : "Add New Doctor"}</h3>

                <form onSubmit={saveDoctor} className="sc-form">
                  {[
                    ["name", "Doctor Name", "text"],
                    ["specialization", "Specialization", "text"],
                    ["qualification", "Qualification", "text"],
                    ["experience", "Experience (years)", "number"],
                    ["fee", "Consultation Fee (₹)", "number"],
                  ].map(([key, label, type]) => (
                    <div className="sc-field" key={key}>
                      <label>{label}</label>
                      <input
                        type={type}
                        required
                        min={type === "number" ? "0" : undefined}
                        value={doctorForm[key]}
                        onChange={(e) =>
                          setDoctorForm({
                            ...doctorForm,
                            [key]: e.target.value,
                          })
                        }
                      />
                    </div>
                  ))}

                  <div className="sc-field">
                    <label>Available Days</label>
                    <select
                      value={doctorForm.availableDays}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          availableDays: e.target.value,
                        })
                      }
                    >
                      <option value="Mon-Sat">Monday - Saturday</option>
                      <option value="Mon-Fri">Monday - Friday</option>
                      <option value="All Days">All Days</option>
                    </select>
                  </div>

                  <div className="sc-field">
                    <label>Start Time</label>
                    <input
                      type="time"
                      required
                      value={doctorForm.startTime}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          startTime: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sc-field">
                    <label>End Time</label>
                    <input
                      type="time"
                      required
                      value={doctorForm.endTime}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          endTime: e.target.value,
                        })
                      }
                    />
                  </div>

                  {!editingDoctorId && (
                    <div className="sc-login-setup">
                      <div>
                        <strong>Doctor Login Credentials</strong>
                        <p>Create the username and temporary password the doctor will use to sign in.</p>
                      </div>
                      <div className="sc-form">
                        <div className="sc-field">
                          <label>Doctor Username</label>
                          <input
                            autoComplete="off"
                            value={doctorLoginForm.loginId}
                            onChange={(e) => setDoctorLoginForm({ ...doctorLoginForm, loginId: e.target.value })}
                            placeholder="e.g. dr.rahul"
                            required
                          />
                        </div>
                        <div className="sc-field">
                          <label>Temporary Password (min. 8 characters)</label>
                          <input
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={doctorLoginForm.password}
                            onChange={(e) => setDoctorLoginForm({ ...doctorLoginForm, password: e.target.value })}
                            placeholder="Set initial password"
                            required
                          />
                        </div>
                      </div>
                      <small>Password is securely hashed by the backend and is not stored in the doctor profile.</small>
                    </div>
                  )}

                  <div className="sc-actions" style={{ alignItems: "end" }}>
                    <button className="sc-btn" type="submit">
                      {editingDoctorId ? "Update Doctor" : "Add Doctor + Create Login"}
                    </button>

                    {editingDoctorId && (
                      <button
                        type="button"
                        className="sc-btn secondary"
                        onClick={cancelDoctorEdit}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {loginTargetDoctor && (
                <div className="sc-panel sc-login-panel">
                  <div className="sc-heading">
                    <div>
                      <h3>Create Login for {loginTargetDoctor.name}</h3>
                      <span className="sc-muted">Doctor ID: {loginTargetDoctor.id}</span>
                    </div>
                    <button type="button" className="sc-btn secondary" onClick={() => setLoginTargetDoctor(null)}>Close</button>
                  </div>
                  <form className="sc-form" onSubmit={(event) => submitDoctorLogin(event)}>
                    <div className="sc-field">
                      <label>Doctor Username</label>
                      <input value={loginCredentials.loginId} autoComplete="off" onChange={(e) => setLoginCredentials({ ...loginCredentials, loginId: e.target.value })} placeholder="Create a unique username" required />
                    </div>
                    <div className="sc-field">
                      <label>Temporary Password (min. 8 characters)</label>
                      <input type="password" minLength={8} autoComplete="new-password" value={loginCredentials.password} onChange={(e) => setLoginCredentials({ ...loginCredentials, password: e.target.value })} placeholder="Set initial password" required />
                    </div>
                    <div className="sc-actions">
                      <button className="sc-btn" type="submit" disabled={loginSubmitting}>{loginSubmitting ? "Creating..." : "Create Doctor Login"}</button>
                    </div>
                  </form>
                </div>
              )}

              <div className="sc-panel">
                <h3>Registered Doctors</h3>

                <input
                  className="sc-input-search"
                  placeholder="Search doctor or specialization..."
                  value={doctorSearch}
                  onChange={(e) => setDoctorSearch(e.target.value)}
                />

                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Specialization</th>
                        <th>Experience</th>
                        <th>Fee</th>
                        <th>Availability</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredDoctors.map((doctor) => (
                        <tr key={doctor.id}>
                          <td>{doctor.name}</td>
                          <td>{doctor.specialization}</td>
                          <td>{doctor.experience} years</td>
                          <td>₹{doctor.consultationFee ?? 0}</td>
                          <td>
                            <span className="sc-pill">
                              {doctor.available ? "Available" : "Unavailable"}
                            </span>
                          </td>
                          <td>
                            <div className="sc-actions">
                              <button
                                type="button"
                                className="sc-btn"
                                onClick={() => editDoctor(doctor)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="sc-btn secondary"
                                onClick={() => {
                                  setLoginTargetDoctor(doctor);
                                  setLoginCredentials({ loginId: "", password: "" });
                                }}
                              >
                                Create Login
                              </button>

                              <button
                                type="button"
                                className="sc-btn secondary"
                                onClick={() => toggleDoctorAvailability(doctor)}
                              >
                                Toggle
                              </button>

                              <button
                                type="button"
                                className="sc-btn danger"
                                onClick={() => deleteDoctor(doctor)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredDoctors.length === 0 && (
                    <Empty text="No doctors found." />
                  )}
                </div>
              </div>
            </>
          )}

          {/* APPOINTMENTS */}
          {activePage === "appointments" && (
            <>
              <div className="sc-heading">
                <h2>Appointment Management</h2>
                <span>{appointments.length} appointments</span>
              </div>

              <div className="sc-panel">
                <input
                  className="sc-input-search"
                  placeholder="Search patient, doctor or appointment ID..."
                  value={appointmentSearch}
                  onChange={(e) => setAppointmentSearch(e.target.value)}
                />

                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Appointment ID</th>
                        <th>Status</th>
                        <th>Update Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAppointments.map((appointment) => (
                        <tr key={appointment.id}>
                          <td>{appointment.patientName || "—"}</td>
                          <td>{appointment.doctorName || "—"}</td>
                          <td>{appointment.date || "—"}</td>
                          <td>{appointment.time || "—"}</td>
                          <td>{appointment.id || "—"}</td>
                          <td>
                            <span className="sc-pill">
                              {appointment.status || "Pending"}
                            </span>
                          </td>
                          <td>
                            <select
                              value={appointment.status || "Pending"}
                              onChange={(e) =>
                                updateAppointmentStatus(
                                  appointment,
                                  e.target.value
                                )
                              }
                            >
                              {APPOINTMENT_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredAppointments.length === 0 && (
                    <Empty text="No appointments found." />
                  )}
                </div>
              </div>
            </>
          )}

          {/* PATIENTS */}
          {activePage === "patients" && (
            <>
              <div className="sc-heading">
                <h2>Patient Records</h2>
              </div>

              <div className="sc-panel">
                <p className="sc-muted">
                  Patient records are currently displayed from appointment
                  data. A separate patient records API is not connected here.
                </p>

                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th>Patient Name</th>
                        <th>Phone</th>
                        <th>Doctor</th>
                        <th>Department</th>
                        <th>Appointment Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {patientRecords.map((item, index) => (
                        <tr key={item.id || index}>
                          <td>{item.patientName || "—"}</td>
                          <td>{item.patientPhone || "—"}</td>
                          <td>{item.doctorName || "—"}</td>
                          <td>{item.department || "—"}</td>
                          <td>{item.date || "—"}</td>
                          <td>{item.status || "Pending"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {patientRecords.length === 0 && (
                    <Empty text="No patient records available." />
                  )}
                </div>
              </div>
            </>
          )}

          {/* BEDS & ICU */}
          {activePage === "beds" && (
            <>
              <div className="sc-heading">
                <h2>Beds & ICU Management</h2>
                <span className="sc-muted">Live backend data</span>
              </div>

              <div className="sc-grid">
                <Card title="Total Beds" value={bedData.totalBeds} />
                <Card title="Occupied Beds" value={bedData.occupiedBeds} />
                <Card title="Available Beds" value={bedData.availableBeds} />

                <Card
                  title="General Beds Available"
                  value={bedData.general.available}
                  note={`Total: ${bedData.general.total}`}
                />

                <Card
                  title="ICU Beds Available"
                  value={bedData.icu.available}
                  note={`Total: ${bedData.icu.total}`}
                />
              </div>

              <div className="sc-panel">
                <h3>Bed Occupancy Summary</h3>

                <p>
                  General Beds: <b>{bedData.general.occupied}</b> occupied /
                  {" "}{bedData.general.total} total
                </p>

                <p>
                  ICU Beds: <b>{bedData.icu.occupied}</b> occupied /
                  {" "}{bedData.icu.total} total
                </p>

                <p className="sc-green">
                  Total available beds: {bedData.availableBeds}
                </p>
              </div>

              <div className="sc-panel">
                <h3>Assign Bed to Patient</h3>

                <form onSubmit={assignBed} className="sc-form">
                  <div className="sc-field">
                    <label>Select Available Bed</label>
                    <select
                      required
                      value={bedForm.bedId}
                      onChange={(e) =>
                        setBedForm({
                          ...bedForm,
                          bedId: e.target.value,
                        })
                      }
                    >
                      <option value="">Select a bed</option>

                      {availableBeds.map((bed) => (
                        <option key={bed.id} value={bed.id}>
                          {bed.bedNumber} - {bed.type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sc-field">
                    <label>Patient Name</label>
                    <input
                      required
                      value={bedForm.patientName}
                      placeholder="Enter patient name"
                      onChange={(e) =>
                        setBedForm({
                          ...bedForm,
                          patientName: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sc-field">
                    <label>Patient ID (Optional)</label>
                    <input
                      value={bedForm.patientId}
                      placeholder="Enter patient ID"
                      onChange={(e) =>
                        setBedForm({
                          ...bedForm,
                          patientId: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sc-actions" style={{ alignItems: "end" }}>
                    <button
                      type="submit"
                      className="sc-btn success"
                      disabled={bedSubmitting || availableBeds.length === 0}
                    >
                      {bedSubmitting ? "Assigning..." : "Assign Bed"}
                    </button>
                  </div>
                </form>

                {availableBeds.length === 0 && (
                  <p className="sc-warning">
                    No beds are currently available.
                  </p>
                )}
              </div>

              <div className="sc-panel">
                <div className="sc-heading">
                  <h3>Bed Records</h3>

                  <select
                    value={bedFilter}
                    onChange={(e) => setBedFilter(e.target.value)}
                  >
                    <option value="All">All Beds</option>
                    <option value="General">General</option>
                    <option value="ICU">ICU</option>
                    <option value="Available">Available</option>
                    <option value="Occupied">Occupied</option>
                  </select>
                </div>

                <div className="sc-bed-grid">
                  {filteredBeds.map((bed) => (
                    <div
                      key={bed.id}
                      className={`sc-bed ${
                        bed.status === "Occupied" ? "occupied" : "available"
                      }`}
                    >
                      <strong>{bed.bedNumber}</strong>
                      <span className="sc-pill">{bed.type}</span>

                      <small>
                        Status: <b>{bed.status}</b>
                      </small>

                      {bed.status === "Occupied" ? (
                        <>
                          <small>Patient: {bed.patientName || "—"}</small>
                          <small>Patient ID: {bed.patientId || "—"}</small>

                          <button
                            type="button"
                            className="sc-btn danger"
                            style={{ marginTop: 10, width: "100%" }}
                            onClick={() => dischargePatient(bed)}
                          >
                            Discharge
                          </button>
                        </>
                      ) : (
                        <small className="sc-green">Ready for patient</small>
                      )}
                    </div>
                  ))}
                </div>

                {filteredBeds.length === 0 && (
                  <Empty text="No beds found for this filter." />
                )}
              </div>
            </>
          )}

          {/* BLOOD BANK */}
          {activePage === "blood" && (
            <>
              <div className="sc-heading">
                <h2>Blood Bank Management</h2>
                <span className="sc-muted">Live backend data</span>
              </div>

              <div className="sc-grid">
                <Card
                  title="Available Blood Units"
                  value={totalAvailableBlood}
                />
                <Card
                  title="Blood Groups"
                  value={bloodStock.length}
                />
                <Card
                  title="Low Stock Groups"
                  value={lowStockGroups.length}
                />
              </div>

              <div className="sc-panel">
                <h3>Blood Stock Summary</h3>

                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th>Blood Group</th>
                        <th>Available Units</th>
                        <th>Minimum Required</th>
                        <th>Stock Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {bloodStock.map((item) => (
                        <tr key={item.group}>
                          <td><b>{item.group}</b></td>
                          <td>{item.units}</td>
                          <td>{item.minimum}</td>
                          <td>
                            {item.units < item.minimum ? (
                              <span className="sc-warning">Low Stock</span>
                            ) : (
                              <span className="sc-green">Sufficient</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="sc-panel">
                <h3>Manage Blood Units</h3>

                <div
                  className="sc-field"
                  style={{ maxWidth: 250, marginBottom: 15 }}
                >
                  <label>Transaction Type</label>
                  <select
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value)}
                  >
                    <option value="Add">Add Blood Units</option>
                    <option value="Issue">Issue Blood Units</option>
                  </select>
                </div>

                <form onSubmit={submitBloodTransaction} className="sc-form">
                  <div className="sc-field">
                    <label>Blood Group</label>
                    <select
                      value={bloodForm.group}
                      onChange={(e) =>
                        setBloodForm({
                          ...bloodForm,
                          group: e.target.value,
                        })
                      }
                    >
                      {BLOOD_GROUPS.map((item) => (
                        <option key={item.group} value={item.group}>
                          {item.group}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sc-field">
                    <label>Units</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      step="1"
                      required
                      value={bloodForm.units}
                      onChange={(e) =>
                        setBloodForm({
                          ...bloodForm,
                          units: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sc-actions" style={{ alignItems: "end" }}>
                    <button
                      className="sc-btn"
                      type="submit"
                      disabled={bloodSubmitting}
                    >
                      {bloodSubmitting
                        ? "Processing..."
                        : bloodType === "Add"
                          ? "Add Units"
                          : "Issue Units"}
                    </button>
                  </div>
                </form>

                <p className="sc-muted">
                  Note: This version updates total stock only. Donor records,
                  expiry dates, screening and transaction history are not
                  currently supported by the backend APIs.
                </p>
              </div>
            </>
          )}

          {/* REPORTS */}
          {activePage === "reports" && (
            <>
              <div className="sc-heading">
                <h2>Reports & Analytics</h2>
              </div>

              <div className="sc-grid">
                <Card title="Total Doctors" value={doctors.length} />

                <Card
                  title="Total Appointments"
                  value={appointments.length}
                />

                <Card
                  title="Available Blood Units"
                  value={totalAvailableBlood}
                />

                <Card title="Total Beds" value={bedData.totalBeds} />

                <Card
                  title="Occupied Beds"
                  value={bedData.occupiedBeds}
                />

                <Card
                  title="Available Beds"
                  value={bedData.availableBeds}
                />
              </div>

              <div className="sc-panel">
                <h3>Blood Bank Report</h3>
                <p>Available units: <b>{totalAvailableBlood}</b></p>
                <p>Low stock groups: <b>{lowStockGroups.length}</b></p>

                <button
                  type="button"
                  className="sc-btn"
                  onClick={downloadBloodReport}
                >
                  Download Blood Report (CSV)
                </button>
              </div>

              <div className="sc-panel">
                <h3>Bed Occupancy Report</h3>

                <p>
                  General beds: {bedData.general.occupied} occupied /
                  {` ${bedData.general.total} total`}
                </p>

                <p>
                  ICU beds: {bedData.icu.occupied} occupied /
                  {` ${bedData.icu.total} total`}
                </p>

                <p>
                  Available beds: <b>{bedData.availableBeds}</b>
                </p>
              </div>

              <div className="sc-panel">
                <h3>Appointment Status Report</h3>

                {APPOINTMENT_STATUSES.map((status) => (
                  <p key={status}>
                    {status}:{" "}
                    <b>
                      {
                        appointments.filter((a) => a.status === status).length
                      }
                    </b>
                  </p>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}