import { useEffect, useState } from "react";
import "./OperationsPanel.css";

const API = "http://localhost:5000/api";

async function call(path, options = {}) {
  let token = "";

  try {
    const session = JSON.parse(
      sessionStorage.getItem("vht_session") || "null"
    );
    token = session?.token || "";
  } catch {
    token = "";
  }

  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

const card = {
  background: "#fff",
  border: "1px solid #e3ece7",
  borderRadius: 12,
  padding: 18
};

const field = {
  width: "100%",
  boxSizing: "border-box",
  padding: 11,
  border: "1px solid #d8e5df",
  borderRadius: 7,
  minWidth: 0,
  background: "#fff",
  color: "#173f45"
};

const primaryButton = {
  background: "#147b68",
  color: "#fff",
  border: 0,
  borderRadius: 7,
  padding: "11px 17px",
  cursor: "pointer",
  fontWeight: 700
};

const tabs = [
  "overview",
  "doctors",
  "pharmacy",
  "ambulance",
  "finance"
];

export default function OperationsPanel() {
  const [tab, setTab] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [finance, setFinance] = useState(null);
  const [financeRecords, setFinanceRecords] = useState([]);
  const [expenses, setExpenses] = useState([]);

  const [doctors, setDoctors] = useState([]);
  const [items, setItems] = useState([]);
  const [sales, setSales] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [doctorAccount, setDoctorAccount] = useState({
    doctorId: "",
    loginId: "",
    password: ""
  });

  const [medicine, setMedicine] = useState({
    name: "",
    category: "General",
    quantity: "",
    price: "",
    expiryDate: ""
  });

  const [sale, setSale] = useState({
    medicineId: "",
    quantity: 1,
    paymentStatus: "Paid",
    paymentMethod: "Cash"
  });

  const [payment, setPayment] = useState({
    type: "Appointment",
    description: "",
    amount: "",
    paymentStatus: "Paid",
    paymentMethod: "Cash",
    referenceId: ""
  });

  const [assignments, setAssignments] = useState({});

  // --------------------------------------------------
  // LOAD ALL ADMIN DATA
  // --------------------------------------------------

  async function load() {
    setLoading(true);
    setMessage("");

    try {
      const results = await Promise.all([
        call("/dashboard"),
        call("/finance"),
        call("/doctors"),
        call("/pharmacy"),
        call("/pharmacy/sales"),
        call("/ambulances")
      ]);

      const [dashboardData, financeData, doctorData, pharmacyData, salesData, ambulanceData] = results;

      setOverview(dashboardData.dashboard || {});
      setFinance(financeData.summary || {});
      setFinanceRecords(financeData.records || []);
      setExpenses(financeData.expenses || []);

      setDoctors(doctorData.doctors || []);
      setItems(pharmacyData.medicines || []);
      setSales(salesData.sales || []);
      setBookings(ambulanceData.ambulances || []);

    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // --------------------------------------------------
  // COMMON ACTION HANDLER
  // --------------------------------------------------

  async function run(action, successMessage = "Saved successfully.") {
    setMessage("");

    try {
      await action();
      await load();

      setMessage(successMessage);
      setMessageType("success");

    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    }
  }

  // --------------------------------------------------
  // DOCTOR LOGIN ACCOUNT
  // --------------------------------------------------

  async function createDoctorAccount(e) {
    e.preventDefault();

    if (!doctorAccount.doctorId) {
      setMessage("Please select an existing doctor.");
      setMessageType("error");
      return;
    }

    await run(async () => {
      await call("/auth/doctor/create", {
        method: "POST",
        body: JSON.stringify(doctorAccount)
      });

      setDoctorAccount({
        doctorId: "",
        loginId: "",
        password: ""
      });
    }, "Doctor login account created successfully.");
  }

  // --------------------------------------------------
  // ADD PHARMACY MEDICINE
  // --------------------------------------------------

  async function addMedicine(e) {
    e.preventDefault();

    await run(async () => {
      await call("/pharmacy", {
        method: "POST",
        body: JSON.stringify({
          name: medicine.name.trim(),
          category: medicine.category,
          quantity: Number(medicine.quantity),
          price: Number(medicine.price),
          expiryDate: medicine.expiryDate
        })
      });

      setMedicine({
        name: "",
        category: "General",
        quantity: "",
        price: "",
        expiryDate: ""
      });
    }, "Medicine added successfully.");
  }

  // --------------------------------------------------
  // UPDATE MEDICINE
  // --------------------------------------------------

  async function deleteMedicine(id) {
    if (!window.confirm("Are you sure you want to delete this medicine?")) {
      return;
    }

    await run(async () => {
      await call(`/pharmacy/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    }, "Medicine deleted successfully.");
  }

  // --------------------------------------------------
  // RECORD PHARMACY SALE
  // --------------------------------------------------

  async function recordSale(e) {
    e.preventDefault();

    await run(async () => {
      await call("/pharmacy/sale", {
        method: "POST",
        body: JSON.stringify({
          medicineId: sale.medicineId,
          quantity: Number(sale.quantity),
          paymentStatus: sale.paymentStatus,
          paymentMethod: sale.paymentStatus === "Paid"
            ? sale.paymentMethod
            : ""
        })
      });

      setSale({
        medicineId: "",
        quantity: 1,
        paymentStatus: "Paid",
        paymentMethod: "Cash"
      });
    }, "Pharmacy sale recorded successfully.");
  }

  // --------------------------------------------------
  // AMBULANCE ASSIGNMENT
  // --------------------------------------------------

  async function updateAmbulance(ambulance) {
    const current = assignments[ambulance.id] || {};

    await run(async () => {
      const vehicleNumber =
        current.vehicleNumber ?? ambulance.assignedVehicle ?? "";

      const driverName =
        current.driverName ?? ambulance.assignedDriver ?? "";

      const driverPhone =
        current.driverPhone ?? ambulance.driverPhone ?? "";

      const status = current.status ?? ambulance.status;

      if (
        (vehicleNumber.trim() || driverName.trim()) &&
        (!vehicleNumber.trim() || !driverName.trim())
      ) {
        throw new Error("Enter both vehicle number and driver name.");
      }

      if (vehicleNumber.trim() && driverName.trim()) {
        await call(
          `/ambulances/${encodeURIComponent(ambulance.id)}/assign`,
          {
            method: "PATCH",
            body: JSON.stringify({
              vehicleNumber,
              driverName,
              driverPhone
            })
          }
        );
      }

      if (status !== (vehicleNumber && driverName ? "Assigned" : ambulance.status)) {
        await call(
          `/ambulances/${encodeURIComponent(ambulance.id)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ status })
          }
        );
      }

      setAssignments(prev => {
        const updated = { ...prev };
        delete updated[ambulance.id];
        return updated;
      });

    }, "Ambulance information updated successfully.");
  }

  // --------------------------------------------------
  // RECORD FINANCE PAYMENT
  // --------------------------------------------------

  async function recordPayment(e) {
    e.preventDefault();

    await run(async () => {
      await call("/finance", {
        method: "POST",
        body: JSON.stringify({
          ...payment,
          amount: Number(payment.amount)
        })
      });

      setPayment({
        type: "Appointment",
        description: "",
        amount: "",
        paymentStatus: "Paid",
        paymentMethod: "Cash",
        referenceId: ""
      });
    }, "Finance record saved successfully.");
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <section className="operations-shell"
      style={{
        padding: "30px clamp(16px,5vw,70px)",
        background: "#f2f7f4",
        color: "#173f45"
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>

        {/* HEADER */}

        <div style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap"
        }}>
          <div>
            <div style={{
              fontSize: 11,
              letterSpacing: 2,
              color: "#16866e",
              fontWeight: 800
            }}>
              HOSPITAL OPERATIONS
            </div>

            <h2 style={{ fontSize: 28, margin: "8px 0" }}>
              Management & Analytics
            </h2>
          </div>

          <button
            onClick={load}
            disabled={loading}
            style={{ ...field, width: "auto", cursor: "pointer" }}
          >
            {loading ? "Loading..." : "↻ Refresh Data"}
          </button>
        </div>

        {/* TABS */}

        <div style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          margin: "18px 0"
        }}>
          {tabs.map(t => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setMessage("");
              }}
              style={{
                ...field,
                width: "auto",
                background: tab === t ? "#147b68" : "#fff",
                color: tab === t ? "#fff" : "#315d55",
                textTransform: "capitalize",
                cursor: "pointer"
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* MESSAGE */}

        {message && (
          <div
            role="status"
            style={{
              padding: 12,
              marginBottom: 15,
              borderRadius: 8,
              background: messageType === "error" ? "#fdeaea" : "#e8f5ed",
              color: messageType === "error" ? "#a12626" : "#176b45"
            }}
          >
            {message}
          </div>
        )}

        {/* OVERVIEW */}

        {tab === "overview" && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
            gap: 12
          }}>
            {[
              ["Patients", overview?.totalPatients],
              ["Doctors", overview?.totalDoctors],
              ["Appointments", overview?.totalAppointments],
              ["Pending Appointments", overview?.pendingAppointments],
              ["Total Beds", overview?.totalBeds],
              ["Occupied Beds", overview?.occupiedBeds],
              ["Available Beds", overview?.availableBeds],
              ["Blood Units", overview?.totalBloodUnits],
              ["Medicines", overview?.totalMedicines],
              ["Low Stock Medicines", overview?.lowStockMedicines],
              ["Ambulance Requests", overview?.pendingAmbulances],
              ["Total Revenue", `₹${overview?.totalRevenue ?? 0}`],
              ["Unpaid Amount", `₹${overview?.unpaidAmount ?? 0}`]
            ].map(([label, value]) => (
              <div key={label} style={card}>
                <div style={{ fontSize: 12, color: "#6e8980" }}>
                  {label}
                </div>
                <strong style={{
                  display: "block",
                  fontSize: 25,
                  marginTop: 8
                }}>
                  {value ?? "—"}
                </strong>
              </div>
            ))}
          </div>
        )}

        {/* DOCTORS */}

        {tab === "doctors" && (
          <div style={{ display: "grid", gap: 16 }}>

            <form style={card} onSubmit={createDoctorAccount}>
              <h3>Create Doctor Login Account</h3>

              <p style={{ fontSize: 13, color: "#718780" }}>
                Select one of your existing doctor profiles and create
                a separate username and password for that doctor.
                This will not create a duplicate doctor profile.
              </p>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
                gap: 12,
                marginTop: 15
              }}>
                <label>
                  Select Existing Doctor
                  <select
                    style={{ ...field, marginTop: 5 }}
                    value={doctorAccount.doctorId}
                    onChange={e => setDoctorAccount({
                      ...doctorAccount,
                      doctorId: e.target.value
                    })}
                    required
                  >
                    <option value="">Choose Doctor</option>

                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Login Username
                  <input
                    style={{ ...field, marginTop: 5 }}
                    value={doctorAccount.loginId}
                    onChange={e => setDoctorAccount({
                      ...doctorAccount,
                      loginId: e.target.value
                    })}
                    placeholder="Create username"
                    required
                  />
                </label>

                <label>
                  Temporary Password
                  <input
                    style={{ ...field, marginTop: 5 }}
                    type="password"
                    minLength={6}
                    value={doctorAccount.password}
                    onChange={e => setDoctorAccount({
                      ...doctorAccount,
                      password: e.target.value
                    })}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </label>
              </div>

              <button
                type="submit"
                style={{ ...primaryButton, marginTop: 15 }}
                disabled={!doctors.length}
              >
                Create Doctor Login
              </button>

              {!doctors.length && (
                <p style={{ color: "#a12626", fontSize: 13 }}>
                  No doctor profiles found. Please add a doctor profile first.
                </p>
              )}
            </form>

            <div style={card}>
              <h3>Existing Doctor Profiles ({doctors.length})</h3>

              {doctors.length ? doctors.map(doctor => (
                <div
                  key={doctor.id}
                  style={{
                    borderTop: "1px solid #e7efea",
                    padding: "13px 0"
                  }}
                >
                  <strong>{doctor.name}</strong>
                  <p style={{ margin: "5px 0" }}>
                    {doctor.specialization}
                  </p>
                  <small>
                    Doctor ID: {doctor.id}
                  </small>
                  <br />
                  <small>
                    Qualification: {doctor.qualification || "Not specified"}
                  </small>
                </div>
              )) : (
                <p>No doctor profiles found.</p>
              )}
            </div>
          </div>
        )}

        {/* PHARMACY */}

        {tab === "pharmacy" && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
            gap: 16
          }}>
            <form style={card} onSubmit={addMedicine}>
              <h3>Add Medicine / Inventory</h3>

              <label style={{ display: "block", marginTop: 12 }}>
                Medicine Name
                <input
                  style={{ ...field, marginTop: 5 }}
                  value={medicine.name}
                  onChange={e => setMedicine({
                    ...medicine,
                    name: e.target.value
                  })}
                  required
                />
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Category
                <input
                  style={{ ...field, marginTop: 5 }}
                  value={medicine.category}
                  onChange={e => setMedicine({
                    ...medicine,
                    category: e.target.value
                  })}
                />
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Quantity
                <input
                  type="number"
                  min="0"
                  style={{ ...field, marginTop: 5 }}
                  value={medicine.quantity}
                  onChange={e => setMedicine({
                    ...medicine,
                    quantity: e.target.value
                  })}
                  required
                />
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={{ ...field, marginTop: 5 }}
                  value={medicine.price}
                  onChange={e => setMedicine({
                    ...medicine,
                    price: e.target.value
                  })}
                  required
                />
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Expiry Date
                <input
                  type="date"
                  style={{ ...field, marginTop: 5 }}
                  value={medicine.expiryDate}
                  onChange={e => setMedicine({
                    ...medicine,
                    expiryDate: e.target.value
                  })}
                />
              </label>

              <button style={{ ...primaryButton, marginTop: 15 }}>
                Add Medicine
              </button>
            </form>

            <form style={card} onSubmit={recordSale}>
              <h3>Record Pharmacy Sale</h3>

              <label style={{ display: "block", marginTop: 12 }}>
                Select Medicine
                <select
                  style={{ ...field, marginTop: 5 }}
                  value={sale.medicineId}
                  onChange={e => setSale({
                    ...sale,
                    medicineId: e.target.value
                  })}
                  required
                >
                  <option value="">Choose medicine</option>
                  {items.map(x => (
                    <option key={x.id} value={x.id}>
                      {x.name} · Stock: {x.quantity} · ₹{x.price}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Quantity
                <input
                  type="number"
                  min="1"
                  style={{ ...field, marginTop: 5 }}
                  value={sale.quantity}
                  onChange={e => setSale({
                    ...sale,
                    quantity: e.target.value
                  })}
                  required
                />
              </label>

              <label style={{ display: "block", marginTop: 12 }}>
                Payment Status
                <select
                  style={{ ...field, marginTop: 5 }}
                  value={sale.paymentStatus}
                  onChange={e => setSale({
                    ...sale,
                    paymentStatus: e.target.value
                  })}
                >
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </label>

              {sale.paymentStatus === "Paid" && (
                <label style={{ display: "block", marginTop: 12 }}>
                  Payment Method
                  <select
                    style={{ ...field, marginTop: 5 }}
                    value={sale.paymentMethod}
                    onChange={e => setSale({
                      ...sale,
                      paymentMethod: e.target.value
                    })}
                  >
                    <option>Cash</option>
                    <option>UPI</option>
                    <option>Card</option>
                  </select>
                </label>
              )}

              <button style={{ ...primaryButton, marginTop: 15 }}>
                Record Sale
              </button>
            </form>

            <div style={{ ...card, gridColumn: "1/-1" }}>
              <h3>Medicine Inventory ({items.length})</h3>

              {items.length ? items.map(x => (
                <div
                  key={x.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    borderBottom: "1px solid #edf1ee",
                    padding: "12px 0"
                  }}
                >
                  <div>
                    <strong>{x.name}</strong>
                    <p style={{ margin: "4px 0" }}>
                      {x.category} · {x.quantity} units · ₹{x.price}
                    </p>
                    <small>Expiry: {x.expiryDate || "Not specified"}</small>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteMedicine(x.id)}
                    style={{
                      ...field,
                      width: "auto",
                      color: "#a12626",
                      cursor: "pointer"
                    }}
                  >
                    Delete
                  </button>
                </div>
              )) : (
                <p>No medicines added yet.</p>
              )}
            </div>

            <div style={{ ...card, gridColumn: "1/-1" }}>
              <h3>Recent Pharmacy Sales ({sales.length})</h3>
              {sales.length ? sales.slice().reverse().map(s => (
                <p key={s.id} style={{
                  padding: "9px 0",
                  borderBottom: "1px solid #edf1ee"
                }}>
                  {s.medicineName} · {s.quantity} units · ₹{s.totalAmount}
                  {" · "}
                  {s.paymentStatus}
                </p>
              )) : <p>No sales recorded yet.</p>}
            </div>
          </div>
        )}

        {/* AMBULANCE */}

        {tab === "ambulance" && (
          <div style={card}>
            <h3>Ambulance Requests · Manual Dispatch</h3>

            <p style={{ fontSize: 12, color: "#718780" }}>
              Ambulance assignment is managed manually. GPS tracking is not included.
            </p>

            {bookings.length ? bookings.map(b => {
              const current = assignments[b.id] || {};

              return (
                <div
                  key={b.id}
                  style={{
                    borderTop: "1px solid #e7efea",
                    padding: "15px 0",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
                    gap: 10,
                    alignItems: "center"
                  }}
                >
                  <div>
                    <strong>{b.patientName}</strong>
                    <small style={{ display: "block" }}>
                      {b.phone}
                    </small>
                    <small style={{ display: "block" }}>
                      {b.pickupAddress}
                    </small>
                    <small style={{ display: "block" }}>
                      Destination: {b.destination || "Not specified"}
                    </small>
                  </div>

                  <label>
                    Status
                    <select
                      style={{ ...field, marginTop: 5 }}
                      value={current.status ?? b.status}
                      onChange={e => setAssignments({
                        ...assignments,
                        [b.id]: {
                          ...current,
                          status: e.target.value
                        }
                      })}
                    >
                      {[
                        "Requested",
                        "Assigned",
                        "On the Way",
                        "Completed",
                        "Cancelled"
                      ].map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Vehicle Number
                    <input
                      style={{ ...field, marginTop: 5 }}
                      placeholder="Vehicle number"
                      value={current.vehicleNumber ?? b.assignedVehicle ?? ""}
                      onChange={e => setAssignments({
                        ...assignments,
                        [b.id]: {
                          ...current,
                          vehicleNumber: e.target.value
                        }
                      })}
                    />
                  </label>

                  <label>
                    Driver Name
                    <input
                      style={{ ...field, marginTop: 5 }}
                      placeholder="Driver name"
                      value={current.driverName ?? b.assignedDriver ?? ""}
                      onChange={e => setAssignments({
                        ...assignments,
                        [b.id]: {
                          ...current,
                          driverName: e.target.value
                        }
                      })}
                    />
                  </label>

                  <label>
                    Driver Phone
                    <input
                      style={{ ...field, marginTop: 5 }}
                      placeholder="Driver phone"
                      value={current.driverPhone ?? b.driverPhone ?? ""}
                      onChange={e => setAssignments({
                        ...assignments,
                        [b.id]: {
                          ...current,
                          driverPhone: e.target.value
                        }
                      })}
                    />
                  </label>

                  <button
                    type="button"
                    style={primaryButton}
                    onClick={() => updateAmbulance(b)}
                  >
                    Save Assignment
                  </button>
                </div>
              );
            }) : (
              <p>No ambulance requests yet.</p>
            )}
          </div>
        )}

        {/* FINANCE */}

        {tab === "finance" && (
          <div style={{ display: "grid", gap: 16 }}>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
              gap: 12
            }}>
              {[
                ["Paid Revenue", finance?.totalRevenue],
                ["Unpaid Amount", finance?.unpaidAmount],
                ["Total Records", finance?.totalRecords],
                ["Expense Records", expenses.length]
              ].map(([label, value]) => (
                <div style={card} key={label}>
                  <small>{label}</small>
                  <h2 style={{ marginBottom: 0 }}>
                    {label.includes("Revenue") || label.includes("Amount")
                      ? `₹${value ?? 0}`
                      : value ?? 0}
                  </h2>
                </div>
              ))}
            </div>

            <form style={card} onSubmit={recordPayment}>
              <h3>Record a Payment</h3>

              <p style={{ fontSize: 12, color: "#718780" }}>
                Only mark a payment as Paid after receiving and verifying it.
                Only Paid records count towards revenue.
              </p>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
                gap: 10,
                marginTop: 14
              }}>
                <label>
                  Payment Type
                  <select
                    style={{ ...field, marginTop: 5 }}
                    value={payment.type}
                    onChange={e => setPayment({
                      ...payment,
                      type: e.target.value
                    })}
                  >
                    <option>Appointment</option>
                    <option>Bed</option>
                    <option>Pharmacy</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Description
                  <input
                    style={{ ...field, marginTop: 5 }}
                    value={payment.description}
                    onChange={e => setPayment({
                      ...payment,
                      description: e.target.value
                    })}
                    placeholder="Payment description"
                  />
                </label>

                <label>
                  Amount (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    style={{ ...field, marginTop: 5 }}
                    value={payment.amount}
                    onChange={e => setPayment({
                      ...payment,
                      amount: e.target.value
                    })}
                    required
                  />
                </label>

                <label>
                  Payment Status
                  <select
                    style={{ ...field, marginTop: 5 }}
                    value={payment.paymentStatus}
                    onChange={e => setPayment({
                      ...payment,
                      paymentStatus: e.target.value
                    })}
                  >
                    <option>Paid</option>
                    <option>Unpaid</option>
                  </select>
                </label>

                {payment.paymentStatus === "Paid" && (
                  <label>
                    Payment Method
                    <select
                      style={{ ...field, marginTop: 5 }}
                      value={payment.paymentMethod}
                      onChange={e => setPayment({
                        ...payment,
                        paymentMethod: e.target.value
                      })}
                    >
                      <option>Cash</option>
                      <option>UPI</option>
                      <option>Card</option>
                    </select>
                  </label>
                )}

                <label>
                  Reference ID
                  <input
                    style={{ ...field, marginTop: 5 }}
                    value={payment.referenceId}
                    onChange={e => setPayment({
                      ...payment,
                      referenceId: e.target.value
                    })}
                    placeholder="Optional"
                  />
                </label>
              </div>

              <button style={{ ...primaryButton, marginTop: 15 }}>
                Save Payment Record
              </button>
            </form>

            <div style={card}>
              <h3>Finance Records ({financeRecords.length})</h3>

              {financeRecords.length ? financeRecords.slice().reverse().map(record => (
                <div
                  key={record.id}
                  style={{
                    padding: "12px 0",
                    borderBottom: "1px solid #edf1ee"
                  }}
                >
                  <strong>{record.type}</strong>
                  <p style={{ margin: "5px 0" }}>
                    {record.description || "No description"}
                  </p>
                  <span>₹{record.amount}</span>
                  {" · "}
                  <span>{record.paymentStatus}</span>
                  {record.paymentMethod && ` · ${record.paymentMethod}`}
                </div>
              )) : (
                <p>No finance records yet.</p>
              )}
            </div>

            <div style={card}>
              <h3>Existing Expense Records ({expenses.length})</h3>

              {expenses.length ? expenses.map((expense, index) => (
                <p key={expense.id || index}>
                  {expense.description || expense.category} · ₹{expense.amount}
                </p>
              )) : (
                <p>No expense records available.</p>
              )}

              <small style={{ color: "#718780" }}>
                Expense creation is not yet supported by the current backend API.
              </small>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}