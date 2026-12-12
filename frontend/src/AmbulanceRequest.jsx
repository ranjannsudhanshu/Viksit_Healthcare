import { useState } from "react";

export default function AmbulanceRequest({ patient }) {
  const [form, setForm] = useState({
    patientName: patient?.name || "",
    phone: patient?.phone || "",
    pickupAddress: "",
    reason: ""
  });

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [isError, setIsError] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      const session = JSON.parse(
        sessionStorage.getItem("vht_session") || "{}"
      );

      const patientId =
        patient?.id ||
        patient?._id ||
        patient?.patientId ||
        "";

      const res = await fetch(
        "http://localhost:5000/api/ambulances",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token || ""}`
          },
          body: JSON.stringify({
            ...form,
            patientId
          })
        }
      );

      const data = await res.json();

      if (!res.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to submit ambulance request."
        );
      }

      // Safely read the booking reference from the response
      const booking =
        data.booking ||
        data.request ||
        data.ambulance ||
        data.data ||
        data;

      const reference =
        booking?.id ||
        booking?._id ||
        booking?.bookingId ||
        booking?.reference ||
        "";

      setMessage(
        reference
          ? `Ambulance request submitted successfully. Reference: ${reference}`
          : data.message || "Ambulance request submitted successfully. The hospital team will review it."
      );

      setIsError(false);

      setForm((prev) => ({
        ...prev,
        pickupAddress: "",
        reason: ""
      }));

    } catch (err) {
      setMessage(err.message || "Unable to submit request.");
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ambulance-request-page">
      <form className="ambulance-request-card" onSubmit={submit}>
        <div className="ambulance-request-heading">
          <span className="ambulance-request-icon" aria-hidden="true">🚑</span>
          <div>
            <div className="ambulance-request-kicker">EMERGENCY PATIENT SUPPORT</div>
            <h2>Request an ambulance</h2>
            <p>
              Share your pickup details so the hospital team can review your
              request and coordinate dispatch.
            </p>
          </div>
        </div>

        <div className="ambulance-request-notice">
          <strong>Need immediate emergency help?</strong>
          <span>This form does not provide live GPS tracking. Contact local emergency services for urgent assistance.</span>
        </div>

        <div className="ambulance-request-fields">
          {[
            ["patientName", "Patient name"],
            ["phone", "10-digit mobile number"],
            ["pickupAddress", "Pickup address"],
            ["reason", "Reason for request"]
          ].map(([key, label]) => (
            <label className="ambulance-request-field" key={key}>
              <span>{label}</span>
              <input
                name={key}
                type={key === "phone" ? "tel" : "text"}
                value={form[key]}
                onChange={handleChange}
                placeholder={`Enter ${label.toLowerCase()}`}
                required
                {...(key === "phone"
                  ? {
                      pattern: "[0-9]{10}",
                      maxLength: 10,
                      minLength: 10,
                      inputMode: "numeric"
                    }
                  : {})}
              />
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="ambulance-request-submit"
          disabled={busy}
        >
          <span aria-hidden="true">🚑</span>
          {busy ? "Submitting request..." : "Submit ambulance request"}
        </button>

        {message && (
          <p
            className={isError ? "ambulance-request-message error" : "ambulance-request-message success"}
            role="status"
          >
            {message}
          </p>
        )}
      </form>
    </section>
  );
}