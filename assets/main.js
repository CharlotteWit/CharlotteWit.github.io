// Wit Science Consulting — small site script. No cookies, no tracking.

// Mobile menu
(function () {
  var btn = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".nav");
  if (!btn || !nav) return;
  btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") nav.classList.remove("open");
  });
})();

// Contact form → Web3Forms → wit-scienceconsulting@outlook.com
// The access key is public by design (Web3Forms puts it in client-side HTML);
// it only allows sending to the inbox it was created for.
var WEB3FORMS_ACCESS_KEY = "8f35dcb2-6664-4f77-8c92-a34f6c67182f";

(function () {
  var form = document.getElementById("contact-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var lang = document.documentElement.lang === "de" ? "de" : "en";
  var t = {
    en: {
      sending: "Sending…",
      ok: "Thank you! Your message has been sent. I'll get back to you within two working days.",
      err: "Sorry, your message could not be sent. Please email me directly at wit-scienceconsulting@outlook.com.",
    },
    de: {
      sending: "Wird gesendet…",
      ok: "Vielen Dank! Ihre Nachricht wurde gesendet. Ich melde mich innerhalb von zwei Werktagen.",
      err: "Leider konnte Ihre Nachricht nicht gesendet werden. Bitte schreiben Sie mir direkt an wit-scienceconsulting@outlook.com.",
    },
  }[lang];

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if (data.get("botcheck")) return; // spam trap filled in by a bot
    status.className = "form-status";
    status.textContent = t.sending;
    var button = form.querySelector("button");
    button.disabled = true;

    var payload = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: "Website enquiry from " + (data.get("name") || "a visitor"),
      from_name: "Wit Science Consulting website",
      name: data.get("name"),
      email: data.get("email"),
      organisation: data.get("organisation") || "",
      message: data.get("message"),
      language: lang,
    };

    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.success) {
          status.className = "form-status ok";
          status.textContent = t.ok;
          form.reset();
        } else {
          throw new Error(res && res.message);
        }
      })
      .catch(function () {
        status.className = "form-status err";
        status.textContent = t.err;
      })
      .finally(function () { button.disabled = false; });
  });
})();

// Proposal review page: "Next deadline" block.
// - Hidden automatically once the "book by" date has passed (end of that day, Berlin time).
// - data-slots="0" switches the text to "all slots taken".
(function () {
  var box = document.getElementById("next-deadline");
  if (!box) return;
  var bookBy = box.getAttribute("data-book-by");
  if (bookBy && new Date() > new Date(bookBy + "T23:59:59+01:00")) {
    box.hidden = true;
    return;
  }
  if (box.getAttribute("data-slots") === "0") {
    var open = box.querySelector(".deadline-open");
    var full = box.querySelector(".deadline-full");
    if (open) open.hidden = true;
    if (full) full.hidden = false;
  }
})();

// ---------- Training dates and reservations ----------
// Anything with data-until="YYYY-MM-DD" disappears after that day (Berlin time).
// Date cards (.date-card) use data-date the same way; data-status="full" marks them fully booked.
(function () {
  function passed(day) {
    return day && new Date() > new Date(day + "T23:59:59+01:00");
  }
  document.querySelectorAll("[data-until]").forEach(function (el) {
    if (passed(el.getAttribute("data-until"))) el.hidden = true;
  });

  var form = document.getElementById("reserve-form");
  var cards = document.querySelectorAll(".date-card[data-date]");
  if (!cards.length) return;
  var open = 0;
  cards.forEach(function (card) {
    var day = card.getAttribute("data-date");
    var radio = form ? form.querySelector('input[name="training_date"][value="' + day + '"]') : null;
    if (passed(day)) {
      card.hidden = true;
      if (radio) radio.closest("label").hidden = true, radio.disabled = true;
      return;
    }
    if (card.getAttribute("data-status") === "full") {
      var btn = card.querySelector(".btn"), note = card.querySelector(".full-note");
      if (btn) btn.hidden = true;
      if (note) note.hidden = false;
      if (radio) { radio.disabled = true; radio.closest("label").classList.add("is-full"); }
      return;
    }
    open++;
  });
  if (!open) {
    var none = document.querySelector(".no-dates");
    if (none) none.hidden = false;
    if (form) form.closest("section").hidden = true;
  }
  document.querySelectorAll("[data-pick]").forEach(function (a) {
    a.addEventListener("click", function () {
      var r = form && form.querySelector('input[name="training_date"][value="' + a.getAttribute("data-pick") + '"]');
      if (r && !r.disabled) r.checked = true;
    });
  });
})();

(function () {
  var form = document.getElementById("reserve-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var lang = document.documentElement.lang === "de" ? "de" : "en";
  var t = {
    en: {
      sending: "Sending your reservation…",
      ok: function (d) { return "Thank you! Your seat for " + d + " is reserved. I'll send you the invoice by email."; },
      err: "Sorry, your reservation could not be sent. Please email me at wit-scienceconsulting@outlook.com."
    },
    de: {
      sending: "Ihre Reservierung wird gesendet…",
      ok: function (d) { return "Vielen Dank! Ihr Platz ist reserviert. Ich sende Ihnen die Rechnung per E-Mail."; },
      err: "Leider konnte Ihre Reservierung nicht gesendet werden. Bitte schreiben Sie mir an wit-scienceconsulting@outlook.com."
    }
  }[lang];

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if (data.get("botcheck")) return;
    var picked = form.querySelector('input[name="training_date"]:checked');
    var dateLabel = picked ? picked.getAttribute("data-label") : "";
    status.className = "form-status";
    status.textContent = t.sending;
    var button = form.querySelector("button");
    button.disabled = true;

    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: "Training reservation: " + dateLabel + " – " + (data.get("name") || ""),
        from_name: "Wit Science Consulting website",
        training: "Using AI for Horizon Europe proposals",
        training_date: dateLabel,
        name: data.get("name"),
        email: data.get("email"),
        organisation: data.get("organisation") || "",
        reservation_confirmed: "yes (seat confirmed on payment of the invoice)",
        early_start_request: data.get("early_start") ? "YES: expressly requested start within the 14-day withdrawal period and confirmed loss of withdrawal right on full performance (" + new Date().toISOString() + ")" : "not given",
        updates_opt_in: data.get("updates_opt_in") ? "YES: wants information about new trainings" : "no",
        language: lang
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.success) {
          status.className = "form-status ok";
          status.textContent = t.ok(dateLabel);
          form.reset();
        } else { throw new Error(res && res.message); }
      })
      .catch(function () {
        status.className = "form-status err";
        status.textContent = t.err;
      })
      .finally(function () { button.disabled = false; });
  });
})();

// Open an expandable section when a link points to it (e.g. the right of withdrawal).
(function () {
  function openId(id) {
    var d = document.getElementById(id);
    if (d && d.tagName === "DETAILS") d.open = true;
  }
  document.querySelectorAll("[data-open]").forEach(function (a) {
    a.addEventListener("click", function () { openId(a.getAttribute("data-open")); });
  });
  if (location.hash) openId(location.hash.slice(1));
})();
