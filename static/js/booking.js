(() => {
  function todayInIndia() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts();
    const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${date.year}-${date.month}-${date.day}`;
  }

  function waUrl(base, message) {
    return `${base}?text=${encodeURIComponent(message)}`;
  }

  function attachBooking(form) {
    const read = (id) => form.elements.namedItem(id).value.trim();
    const submit = form.querySelector("button[type=submit]");
    const date = form.elements.namedItem("appointment-date");
    const result = form.querySelector(".form-result");
    let submitting = false;

    const query = new URLSearchParams(location.search);
    for (const [param, name] of [["service", "preferred-service"], ["type", "xray-type"], ["area", "area"]]) {
      const field = form.elements.namedItem(name);
      const value = query.get(param);
      const options = field.options ?? document.getElementById(field.getAttribute("list"))?.options ?? [];
      if (value && Array.from(options).some((option) => option.value === value)) {
        field.value = value;
        const details = field.closest("details");
        if (details) details.open = true;
      }
    }

    function report(id, message) {
      const field = form.elements.namedItem(id);
      const error = form.querySelector(`#${id}-error`);
      if (message) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
      error.textContent = message;
    }

    function validate() {
      const mobile = read("mobile").replace(/[ ()-]/g, "");
      const pincode = read("pincode");
      date.min = todayInIndia();
      return {
        "customer-name": read("customer-name") ? "" : "Enter your name.",
        mobile: /^(?:\+91|91|0)?[6-9][0-9]{9}$/.test(mobile) ? "" : "Enter a valid 10-digit Indian mobile number.",
        "preferred-service": read("preferred-service") ? "" : "Select a preferred service.",
        area: read("area") ? "" : "Enter or select your service area.",
        pincode: !pincode || /^[1-9][0-9]{5}$/.test(pincode) ? "" : "Enter a valid 6-digit Indian pincode.",
        "appointment-date": date.validity.badInput ? "Enter a valid appointment date." :
          read("appointment-date") && !date.validity.valid ? "Choose today or a future date in India." : "",
        consent: form.elements.namedItem("consent").checked ? "" : "Please agree before opening WhatsApp.",
      };
    }

    date.min = todayInIndia();
    form.addEventListener("input", (event) => {
      const id = event.target.id;
      if (event.target.hasAttribute("aria-invalid")) report(id, validate()[id]);
      result.hidden = true;
      result.querySelector("a").href = form.dataset.whatsapp;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (submitting) return;
      const errors = Object.entries(validate());
      for (const [id, message] of errors) report(id, message);
      const invalid = errors.find(([, message]) => message);
      if (invalid) {
        const field = form.elements.namedItem(invalid[0]);
        const details = field.closest("details");
        if (details) details.open = true;
        field.focus();
        return;
      }

      const details = [
        ["Name", "customer-name"], ["Mobile Number", "mobile"], ["Preferred Service", "preferred-service"],
        ["X-Ray Type", "xray-type"], ["Service Area", "area"], ["Pincode", "pincode"],
        ["Preferred Date", "appointment-date"], ["Preferred Time", "appointment-time"], ["Additional Message", "message"],
      ].map(([label, id]) => [label, read(id)]).filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`);
      const text = [
        `Hello ${form.dataset.business},`, "I would like to request a home X-ray appointment.",
        "APPOINTMENT REQUEST", ...details, "Please confirm your availability and appointment details.", "Thank you.",
      ].join("\n\n");
      const destination = waUrl(form.dataset.whatsapp, text);

      submitting = true;
      submit.setAttribute("aria-disabled", "true");
      const fallback = result.querySelector("a");
      fallback.href = destination;
      result.querySelector("p").textContent = "Your appointment request is ready in WhatsApp. Please send the message to our team. Your appointment will be confirmed after our team responds.";
      result.hidden = false;
      window.open(destination, "_blank", "noopener,noreferrer");
      window.setTimeout(() => {
        submitting = false;
        submit.removeAttribute("aria-disabled");
      }, 1600);
    });

    submit.disabled = false;
  }

  document.querySelectorAll("[data-booking]").forEach(attachBooking);
  document.querySelectorAll("[data-area-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const area = form.elements.area.value;
      const pincode = form.elements.pincode.value.trim();
      const locality = pincode ? `${area} (pincode ${pincode})` : area;
      const message = `Hello ${form.dataset.business}, I would like to check home X-ray service availability in ${locality}. Please share the details.`;
      window.location.assign(waUrl(form.dataset.whatsapp, message));
    });
    form.querySelector("button[type=submit]").disabled = false;
  });
})();
