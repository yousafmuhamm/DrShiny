"use client";

import { useState } from "react";
import { Send } from "lucide-react";

const email = "drshinycarwash@gmail.com";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  function handleSubmit(formData: FormData) {
    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const vehicle = String(formData.get("vehicle") || "").trim();
    const packageName = String(formData.get("package") || "").trim();
    const area = String(formData.get("area") || "").trim();
    const message = String(formData.get("message") || "").trim();

    const body = [
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Vehicle: ${vehicle}`,
      `Package: ${packageName}`,
      `Service area: ${area}`,
      "",
      "Message:",
      message,
    ].join("\n");

    const href = `mailto:${email}?subject=${encodeURIComponent(
      "Dr. Shiny booking request",
    )}&body=${encodeURIComponent(body)}`;

    setSent(true);
    window.location.href = href;
  }

  return (
    <form className="contact-form" action={handleSubmit}>
      <div className="form-row">
        <label>
          Name
          <input name="name" required type="text" autoComplete="name" />
        </label>
        <label>
          Phone
          <input name="phone" required type="tel" autoComplete="tel" />
        </label>
      </div>
      <div className="form-row">
        <label>
          Vehicle
          <input
            name="vehicle"
            required
            type="text"
            placeholder="Sedan, SUV, truck..."
          />
        </label>
        <label>
          Package
          <select name="package" defaultValue="Deluxe Detailing">
            <option>Basic Detailing</option>
            <option>Deluxe Detailing</option>
            <option>Aloha Package</option>
            <option>Add-ons / quote</option>
          </select>
        </label>
      </div>
      <label>
        Service area
        <input
          name="area"
          required
          type="text"
          placeholder="Calgary, Airdrie, Cochrane..."
        />
      </label>
      <label>
        What should we know?
        <textarea
          name="message"
          rows={5}
          placeholder="Tell us about stains, pet hair, salt buildup, preferred date, or parking details."
        />
      </label>
      <button className="button button-primary" type="submit">
        <Send size={19} aria-hidden="true" />
        Send booking request
      </button>
      <p className="form-note" aria-live="polite">
        {sent
          ? "Opening your email app with the booking request."
          : "This opens a prefilled email so you can review before sending."}
      </p>
    </form>
  );
}
