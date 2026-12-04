(function () {
  const P = window.PARTY;
  const S = P.secretSanta || {};
  const { $, esc, copy, toast } = window.XM;
  const STORE = "xmas-santa-organizer-v1";

  /* ---------- State (saved in this browser) ---------- */
  function load() {
    try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && Array.isArray(s.names)) return s; } catch {}
    return {
      names: [...(S.participants || [])],
      rules: (S.exclusions || []).map(([a, b, rel]) => ({ a, b, rel: rel || "Other" })),
      noSwaps: true,
      budget: S.budget || "",
      exchange: S.exchange || "",
      results: null,
      stale: false
    };
  }
  let state = load();
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }

  /* ---------- Private setup link: santa.html#setup=<base64url JSON> ----------
     Loads names + rules into this browser without putting them in the public files. */
  (function loadSetupLink() {
    const m = location.hash.match(/^#setup=([\w-]+)$/);
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    let setup;
    try {
      const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));
      setup = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(setup.names)) throw 0;
    } catch { setTimeout(() => toast("That setup link looks broken"), 300); return; }
    if (state.results && !confirm("Load the guest list from this link? It replaces your current list and clears the previous draw.")) return;
    state.names = setup.names.map(String);
    state.rules = (setup.rules || []).map(([a, b, rel]) => ({ a, b, rel: rel || "Other" }));
    state.results = null;
    state.stale = false;
    save();
    setTimeout(() => toast(`Loaded ${state.names.length} people and ${state.rules.length} rules 🎄`), 300);
  })();

  /* ---------- Renames from config (old → new) ----------
     Updates the saved list in place without touching the draw: links already
     sent still decode to the old name, and reveal.html shows the new one. */
  (function applyRenames() {
    const map = S.renames || {};
    let touched = false;
    const fix = (n) => { const m = map[n]; if (m && m !== n) { touched = true; return m; } return n; };
    state.names = state.names.map(fix);
    state.rules.forEach((r) => { r.a = fix(r.a); r.b = fix(r.b); });
    (state.results || []).forEach((r) => { r.giver = fix(r.giver); });
    if (touched) save();
  })();
  function changed() { if (state.results) state.stale = true; save(); render(); }

  const sameName = (x, y) => x.toLowerCase() === y.toLowerCase();

  /* ---------- People ---------- */
  $("#addForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#nameInput");
    const incoming = input.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    const dupes = [];
    incoming.forEach((n) => {
      if (state.names.some((x) => sameName(x, n))) dupes.push(n);
      else state.names.push(n);
    });
    if (dupes.length) toast(`Already added: ${dupes.join(", ")}`);
    input.value = "";
    input.focus();
    changed();
  });
  $("#nameInput").addEventListener("paste", (e) => {
    const t = (e.clipboardData || window.clipboardData).getData("text");
    if (/[\n,]/.test(t)) { e.preventDefault(); $("#nameInput").value = t; $("#addForm").requestSubmit(); }
  });

  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    const name = state.names[+b.dataset.i];
    state.names.splice(+b.dataset.i, 1);
    state.rules = state.rules.filter((r) => r.a !== name && r.b !== name);
    changed();
  });

  /* ---------- Rules ---------- */
  $("#ruleForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const a = $("#ruleA").value, b = $("#ruleB").value, rel = $("#ruleRel").value;
    if (!a || !b) return toast("Add some people first");
    if (a === b) return toast("Pick two different people");
    if (state.rules.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))) return toast("That rule already exists");
    state.rules.push({ a, b, rel });
    changed();
  });
  $("#rules").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    state.rules.splice(+b.dataset.i, 1);
    changed();
  });
  $("#noSwaps").addEventListener("change", (e) => { state.noSwaps = e.target.checked; changed(); });

  /* ---------- Info ---------- */
  $("#budget").addEventListener("input", (e) => { state.budget = e.target.value; changed(); });
  $("#exchange").addEventListener("input", (e) => { state.exchange = e.target.value; changed(); });

  /* ---------- Draw ---------- */
  $("#drawBtn").addEventListener("click", () => {
    if (state.results && !state.stale &&
        !confirm("Draw again? Links you've already sent will no longer match — you'd need to send everyone their new link.")) return;

    const res = window.SantaCore.draw(state.names, state.rules, { noSwaps: state.noSwaps });
    if (res.error) {
      $("#drawMsg").innerHTML = `<div class="notice err">${esc(res.error)}</div>`;
      return;
    }
    const base = new URL("reveal.html", location.href).href;
    state.results = res.pairs.map(([g, r]) => ({
      giver: g,
      url: `${base}#${window.SantaCore.encode({ v: 1, g, r, b: state.budget, x: state.exchange, t: P.title })}`,
      sent: false
    }));
    state.stale = false;
    state.drawnAt = new Date().toISOString();
    save();
    render();
    $("#drawPanel").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function messageFor(r) {
    // No emoji here: WhatsApp Desktop garbles emoji passed in via wa.me links
    return `Hi ${r.giver}! Your *Secret Santa* name for ${P.title} is ready.\n\nOpen your private link (don't share it with anyone!):\n${r.url}`;
  }

  $("#results").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const r = state.results[+b.dataset.i];
    if (b.dataset.act === "copy") {
      if (await copy(messageFor(r))) toast(`Copied ${r.giver}'s message 📋`);
    } else if (b.dataset.act === "wa") {
      window.open(`https://wa.me/?text=${encodeURIComponent(messageFor(r))}`, "_blank", "noopener");
    }
    r.sent = true; save(); render();
  });

  $("#copyAll").addEventListener("click", async () => {
    const txt = state.results.map((r) => `${r.giver}: ${r.url}`).join("\n");
    if (await copy(txt)) toast("All links copied — keep them private!");
  });

  /* ---------- Render ---------- */
  function render() {
    $("#chips").innerHTML = state.names
      .map((n, i) => `<span class="chip">${esc(n)}<button type="button" data-i="${i}" aria-label="Remove ${esc(n)}">×</button></span>`)
      .join("");
    const k = state.names.length;
    $("#count").textContent = k ? `${k} ${k === 1 ? "person" : "people"}` : "No one added yet.";

    const opts = state.names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("");
    ["#ruleA", "#ruleB"].forEach((sel, idx) => {
      const el = $(sel), prev = el.value;
      el.innerHTML = opts;
      if (state.names.includes(prev)) el.value = prev;
      else if (idx === 1 && state.names[1]) el.value = state.names[1];
    });

    $("#rules").innerHTML = state.rules.length
      ? state.rules.map((r, i) =>
          `<li><span class="who">${esc(r.a)} <span style="color:var(--muted)">↔</span> ${esc(r.b)}</span><span class="tag">${esc(r.rel)}</span><button type="button" data-i="${i}" aria-label="Remove rule">×</button></li>`).join("")
      : `<p class="empty">No rules yet — anyone can draw anyone.</p>`;

    $("#noSwaps").checked = state.noSwaps;
    if (document.activeElement !== $("#budget")) $("#budget").value = state.budget;
    if (document.activeElement !== $("#exchange")) $("#exchange").value = state.exchange;

    const wrap = $("#resultsWrap");
    if (!state.results) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const sentCount = state.results.filter((r) => r.sent).length;
    $("#drawMsg").innerHTML = state.stale
      ? `<div class="notice warn">You've changed the people, rules or details since this draw. Draw again before sending links.</div>`
      : `<div class="notice ok">✅ ${state.results.length} names drawn — every rule respected. ${sentCount}/${state.results.length} links sent.</div>`;
    $("#results").innerHTML = state.results
      .map((r, i) => `<li class="${r.sent ? "sent" : ""}">
          <span class="who">${esc(r.giver)}</span>
          <span class="actions">
            <button class="btn btn-ghost btn-tiny" data-act="copy" data-i="${i}" type="button">Copy</button>
            <button class="btn btn-tiny" data-act="wa" data-i="${i}" type="button">WhatsApp</button>
          </span>
        </li>`).join("");
  }

  render();
})();
