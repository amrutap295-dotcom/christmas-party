(function () {
  const P = window.PARTY;
  const { $, esc, copy, toast } = window.XM;
  const hasTime = P.start.includes("T");
  const start = new Date(hasTime ? P.start : P.start + "T00:00");
  const end = new Date(P.end || (hasTime ? P.start : P.start + "T23:59"));
  const TBA = "Time to be announced";

  const fmtDate = (d) => d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fmtTime = (d) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  /* ---------- Hero ---------- */
  // Put the last word of the title in gold italics, e.g. "Christmas Party <2026>"
  const words = P.title.split(" ");
  const last = words.pop();
  $("#heroTitle").innerHTML = `${esc(words.join(" "))} <span class="accent">${esc(last)}</span>`;
  $("#heroDate").textContent = `${fmtDate(start)} · ${hasTime ? fmtTime(start) : TBA}`;

  const cd = $("#countdown");
  const units = [["days", 86400000], ["hours", 3600000], ["mins", 60000], ["secs", 1000]];
  cd.innerHTML = units.map(([u]) => `<div class="unit"><span class="num" data-u="${u}">0</span><span class="lbl">${u}</span></div>`).join("");
  function tick() {
    const now = Date.now();
    if (now >= end.getTime() && end > start) { cd.innerHTML = `<p class="countdown-msg">Thanks for celebrating with us! ✨</p>`; return; }
    if (now >= start.getTime()) { cd.innerHTML = `<p class="countdown-msg">It's party time! 🎉</p>`; return; }
    let diff = start.getTime() - now;
    for (const [u, ms] of units) {
      const v = Math.floor(diff / ms);
      diff -= v * ms;
      cd.querySelector(`[data-u="${u}"]`).textContent = u === "days" ? v : String(v).padStart(2, "0");
    }
    setTimeout(tick, 1000);
  }
  tick();

  /* ---------- Details ---------- */
  $("#whenDate").textContent = fmtDate(start);
  $("#whenTime").textContent = !hasTime ? TBA : P.end ? `${fmtTime(start)} – ${fmtTime(end)}` : `From ${fmtTime(start)}`;

  const sched = P.schedule || [];
  if (sched.length) {
    $("#schedule").innerHTML = sched.map((s) => `<li><time>${esc(s.time)}</time><span>${esc(s.what)}</span></li>`).join("");
  } else {
    $("#scheduleCard").hidden = true;
  }

  // Calendar links (floating local time)
  const pad = (n) => String(n).padStart(2, "0");
  const dayStamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const calStamp = (d) => `${dayStamp(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const nextDay = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  // Timed event, or an all-day event while the time is still TBA
  const calEnd = hasTime && !P.end ? new Date(start.getTime() + 4 * 3600000) : end;
  const gDates = hasTime ? `${calStamp(start)}/${calStamp(calEnd)}` : `${dayStamp(start)}/${dayStamp(nextDay)}`;
  const icsTimes = hasTime
    ? [`DTSTART:${calStamp(start)}`, `DTEND:${calStamp(calEnd)}`]
    : [`DTSTART;VALUE=DATE:${dayStamp(start)}`, `DTEND;VALUE=DATE:${dayStamp(nextDay)}`];
  const where = [P.venue.name, P.venue.address].filter(Boolean).join(", ");
  const details = `${P.tagline}\n\nRSVP & details: ${location.href.split("#")[0]}`;
  $("#gcal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(P.title)}&dates=${gDates}` +
    `&location=${encodeURIComponent(where)}&details=${encodeURIComponent(details)}`;
  $("#ics").addEventListener("click", () => {
    const icsEsc = (s) => String(s).replace(/[\\,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Christmas Party//EN", "BEGIN:VEVENT",
      `UID:${calStamp(start)}-xmas-party`, `DTSTAMP:${calStamp(new Date())}`,
      ...icsTimes,
      `SUMMARY:${icsEsc(P.title)}`, `LOCATION:${icsEsc(where)}`, `DESCRIPTION:${icsEsc(details)}`,
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "christmas-party.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---------- Location ---------- */
  const q = encodeURIComponent(P.venue.mapQuery || P.venue.address);
  $("#map").src = `https://maps.google.com/maps?q=${q}&z=15&output=embed`;
  $("#directions").href = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  $("#venueNotes").innerHTML = (P.venue.notes || []).map((n) => `<li>${esc(n)}</li>`).join("");
  $("#copyAddr").addEventListener("click", async () => {
    if (await copy(P.venue.address)) toast("Address copied 📋");
  });

  /* ---------- RSVP ---------- */
  const R = P.rsvp || {};
  if (R.deadline) {
    const d = new Date(R.deadline + "T12:00");
    $("#rsvpDeadline").textContent = `Please let us know by ${d.toLocaleDateString(undefined, { day: "numeric", month: "long" })}.`;
  }

  const form = $("#rsvpForm");
  const status = $("#rsvpStatus");
  const comingFields = $("#comingFields");
  form.addEventListener("change", () => {
    comingFields.hidden = form.attending.value === "No";
  });

  function show(type, html) {
    status.className = `form-status show ${type}`;
    status.innerHTML = html;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = $("#guestName");
    const name = nameInput.value.trim();
    if (!name) { show("err", "Please tell us your name 🙂"); nameInput.focus(); return; }

    const attending = form.attending.value;
    const coming = attending !== "No";
    const data = {
      name,
      attending,
      guests: coming ? form.guests.value : "0",
      secretSanta: coming ? (form.santa.checked ? "Yes" : "No") : "No",
      dietary: coming ? form.diet.value.trim() : "",
      message: form.message.value.trim()
    };
    const lines = [
      // No emoji here: WhatsApp Desktop garbles emoji passed in via wa.me links
      `*RSVP: ${P.title}*`,
      `Name: ${data.name}`,
      `Coming: ${data.attending}`,
      coming && `Guests: ${data.guests}`,
      coming && `Secret Santa: ${data.secretSanta}`,
      data.dietary && `Dietary: ${data.dietary}`,
      data.message && `Message: ${data.message}`
    ].filter(Boolean).join("\n");

    const thanks = attending === "No"
      ? `We'll miss you, ${esc(name)}! Thanks for letting us know. 💚`
      : `Thank you, ${esc(name)}! We can't wait to see you. 🎉`;

    const btn = $("#rsvpBtn");
    if (R.formspreeId) {
      btn.disabled = true; btn.textContent = "Sending…";
      try {
        const res = await fetch(`https://formspree.io/f/${encodeURIComponent(R.formspreeId)}`, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, _subject: `RSVP: ${data.name} (${data.attending})` })
        });
        if (!res.ok) throw new Error(res.status);
        show("ok", thanks);
        form.reset(); comingFields.hidden = false;
      } catch {
        show("err", "Hmm, that didn't send. Please try again, or message the hosts directly.");
      } finally {
        btn.disabled = false; btn.textContent = "Send RSVP";
      }
      return;
    }

    if (R.whatsapp) {
      window.open(`https://wa.me/${R.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(lines)}`, "_blank", "noopener");
      show("ok", `${thanks}<br><small>WhatsApp should open with your RSVP ready — just hit send.</small>`);
      return;
    }

    if (R.email) {
      location.href = `mailto:${R.email}?subject=${encodeURIComponent(`RSVP: ${data.name}`)}&body=${encodeURIComponent(lines)}`;
      show("ok", `${thanks}<br><small>Your email app should open with your RSVP ready — just hit send.</small>`);
      return;
    }

    show("err", "Online RSVP isn't open just yet. Please reply in the party group chat for now! 💚");
  });
})();
