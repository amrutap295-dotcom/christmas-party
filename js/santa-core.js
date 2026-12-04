/* Secret Santa engine: constrained draw + private-link encoding */
window.SantaCore = (function () {
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * names: ["Anna", ...]
   * rules: [{a, b}] — a and b must not draw each other (both directions)
   * opts.noSwaps: avoid A→B together with B→A
   * Returns { pairs: [[giver, receiver], ...] } or { error }
   */
  function draw(names, rules, opts = {}) {
    const n = names.length;
    if (n < 3) return { error: "You need at least 3 people for a Secret Santa." };
    const key = (a, b) => a + "\u0000" + b;
    const blocked = new Set();
    rules.forEach(({ a, b }) => { blocked.add(key(a, b)); blocked.add(key(b, a)); });

    const options = names.map((g) => names.filter((r) => r !== g && !blocked.has(key(g, r))));
    const stuck = names.filter((_, i) => options[i].length === 0);
    if (stuck.length) return { error: `${stuck.join(", ")} can't be matched with anyone. Remove one of their rules.` };

    // Most-constrained givers first; random tie-break so results vary.
    const order = shuffle(names.map((_, i) => i)).sort((x, y) => options[x].length - options[y].length);
    const assign = new Map();
    const taken = new Set();
    const LIMIT = 400000;
    let steps = 0;

    function bt(k) {
      if (k === n) return true;
      if (++steps > LIMIT) return false;
      const gi = order[k], g = names[gi];
      for (const r of shuffle(options[gi].slice())) {
        if (taken.has(r)) continue;
        if (opts.noSwaps && assign.get(r) === g) continue;
        assign.set(g, r); taken.add(r);
        if (bt(k + 1)) return true;
        assign.delete(g); taken.delete(r);
      }
      return false;
    }

    if (!bt(0)) {
      const hint = opts.noSwaps ? " Try unticking “No two-way swaps”, removing a rule, or adding people." : " Try removing a rule or adding more people.";
      return { error: "There's no way to draw names that follows all these rules." + hint };
    }
    return { pairs: names.map((g) => [g, assign.get(g)]) };
  }

  /* ---------- Link encoding ----------
     The assignment is scrambled into the link's #hash (never sent to a
     server). It's obfuscation, not encryption: it stops anyone (including
     the organizer) from seeing a pairing at a glance. */
  const SECRET = new TextEncoder().encode("jingle-all-the-way");

  function stream(salt, i) {
    return (SECRET[i % SECRET.length] + salt[i % salt.length] * 7 + i * 13) & 255;
  }
  function toB64Url(bytes) {
    let s = "";
    bytes.forEach((b) => (s += String.fromCharCode(b)));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64Url(str) {
    const s = atob(str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4));
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  }

  function encode(obj) {
    const data = new TextEncoder().encode(JSON.stringify(obj));
    const salt = crypto.getRandomValues(new Uint8Array(4));
    const out = new Uint8Array(4 + data.length);
    out.set(salt);
    data.forEach((b, i) => (out[4 + i] = b ^ stream(salt, i)));
    return toB64Url(out);
  }

  function decode(str) {
    try {
      const bytes = fromB64Url(str);
      const salt = bytes.slice(0, 4);
      const data = bytes.slice(4).map((b, i) => b ^ stream(salt, i));
      const obj = JSON.parse(new TextDecoder().decode(data));
      return obj && obj.v === 1 && obj.g && obj.r ? obj : null;
    } catch { return null; }
  }

  return { draw, encode, decode, shuffle };
})();
