// mod_offseason.js · 🗓️ the off-season desk steps that come after the provisional divisions (commish 12/11):
// owners' Division Swap requests, the freeze (divisions final, 10-credit swap fees charged), and the 2027 Upper schedule release.
// State lives in script property OFFSEASON (offState_(), logic.js). Rules §4b/§4c and the Division Swap perk (rules v2.2).
// No owner alerts from here: a desk note only (desk notes don't mail anyone).

// The divisions as they stand: the posted alignment with approved swaps applied in the order they were approved.
function effAlign_(st) {
  if (!st.align) return null; if (st.align.final && st.align.final.divs) return st.align.final.divs;
  var d = {}; Object.keys(st.align.divs).forEach(function (k) { d[k] = st.align.divs[k].slice(); });
  (st.swaps || []).filter(function (s) { return s.status === "APPROVED"; }).sort(function (a, b) { return a.at < b.at ? -1 : 1; }).forEach(function (s) {
    var ka = divOf_(d, s.owner), kb = divOf_(d, s["with"]); if (!ka || !kb || ka === kb) return;
    d[ka][d[ka].indexOf(s.owner)] = s["with"]; d[kb][d[kb].indexOf(s["with"])] = s.owner; });
  return d;
}
function divOf_(d, o) { var hit = null; Object.keys(d || {}).forEach(function (k) { if (d[k].indexOf(o) >= 0) hit = k; }); return hit; }
function offSave_(st) { setProp_("OFFSEASON", JSON.stringify(st)); return st; }

// 🔁 An owner's Division Swap request (perk "divswap"): 1-for-1 with a team in another division. Free to change or cancel until
// the freeze; the 10-credit fee is charged at the freeze; one live request per owner; commish approves.
function divSwapReq_(me, b) {
  var st = offState_(); st.swaps = st.swaps || [];
  if (!st.align) return { ok: false, error: "Division Swaps open when the 2027 divisions post" };
  if (st.align.final) return { ok: false, error: "The 2027 divisions are final. Division Swaps are closed." };
  var d = effAlign_(st), mine = st.swaps.filter(function (s) { return s.owner === me.owner && (s.status === "REQUESTED" || s.status === "APPROVED"); });
  if (b.cancel) {
    if (!mine.length) return { ok: false, error: "You don't have a swap request" };
    mine.forEach(function (s) { s.status = "CANCELED"; s.at = new Date().toISOString(); });
    offSave_(st); log_(me.owner, "divswap", mine[0].id, "CANCELED", "", ""); deskPost_("note", "🔁 " + me.owner + " canceled their Division Swap request.", "", "DIVSWAP");
    return { ok: true, off: st };
  }
  var my = divOf_(d, me.owner); if (!my) return { ok: false, error: "Division Swaps are for 2027 Upper-Tier teams" };
  var w = String(b.swapWith || ""), theirs = divOf_(d, w);
  if (!theirs || w === me.owner) return { ok: false, error: "Pick a 2027 Upper team to swap with" };
  if (theirs === my) return { ok: false, error: "Pick a team in another division" };
  var short = creditShort_(me.owner, PERKS.divswap.cost, {}, "you"); if (short) return { ok: false, error: short };
  mine.forEach(function (s) { s.status = "CANCELED"; s.at = new Date().toISOString(); }); // changing it is free until the freeze
  var id = "DS" + Utilities.getUuid().slice(0, 6).toUpperCase();
  st.swaps.push({ id: id, owner: me.owner, "with": w, from: my, to: theirs, ts: new Date().toISOString(), status: "REQUESTED" });
  offSave_(st); log_(me.owner, "divswap", id, "REQUESTED", "", w);
  deskPost_("note", "🔁 " + me.owner + " asked to swap divisions with " + w + " (Division " + my + " ↔ " + theirs + "). Approve or deny on the desk.", "", "DIVSWAP");
  return { ok: true, off: st, id: id };
}

// Desk ops: swapact (approve / deny), alignfreeze (on / off), schedpost, schedclear.
function offDesk_(me, b) {
  var st = offState_(); st.swaps = st.swaps || [];
  if (b.op === "swapact") {
    var s = st.swaps.filter(function (x) { return x.id === b.id; })[0];
    if (!s || s.status !== "REQUESTED") return { ok: false, error: "That request isn't open" };
    if (st.align && st.align.final) return { ok: false, error: "The 2027 divisions are frozen" };
    if (b.decision === "approve") {
      var d = effAlign_(st), ka = divOf_(d, s.owner), kb = divOf_(d, s["with"]);
      if (!ka || !kb || ka === kb) return { ok: false, error: s.owner + " and " + s["with"] + " are in the same division now. Deny it." };
      var short = creditShort_(s.owner, PERKS.divswap.cost, {}, s.owner); if (short) return { ok: false, error: short + " Deny it, or wait for their balance." };
    } else if (b.decision !== "deny") return { ok: false, error: "Approve or deny" };
    s.status = b.decision === "approve" ? "APPROVED" : "DENIED"; s.at = new Date().toISOString();
    offSave_(st); log_(me.owner, "divswap", s.id, s.status, "", s.owner + " ↔ " + s["with"]);
    return { ok: true, off: st };
  }
  if (b.op === "alignfreeze") { // 🔒 freeze day (Sun Aug 22, two weeks before the draft): divisions final, swap fees charged; on:false undoes it
    var on = b.on !== false && b.on !== "false"; if (!st.align) return { ok: false, error: "Post the 2027 divisions first" };
    if (on) {
      if (st.align.final) return { ok: true, off: st };
      var divs = effAlign_(st), all = [].concat(divs.A, divs.B, divs.C, divs.D), ranks = (b.ranks || []).map(String);
      if (ranks.length !== 12 || ranks.some(function (o) { return all.indexOf(o) < 0; }) || all.some(function (o) { return ranks.indexOf(o) < 0; })) return { ok: false, error: "Credit ranks don't match the 2027 Upper teams" };
      var paid = st.swaps.filter(function (x) { return x.status === "APPROVED"; }), shortAll = [];
      paid.forEach(function (x) { var sh = creditShort_(x.owner, PERKS.divswap.cost, {}, x.owner); if (sh) shortAll.push(sh); });
      if (shortAll.length) return { ok: false, error: shortAll.join(" ") + " Deny that swap first." };
      var now = new Date(), fees = [];
      paid.forEach(function (x) { var pid = "P" + Utilities.getUuid().slice(0, 8).toUpperCase(); fees.push(pid);
        sheet_("Perks").appendRow(cells_([pid, now, x.owner, "U", "divswap", PERKS.divswap.cost, 1, "", "", "", x["with"], "[]", "Division Swap fee at the " + st.year + " freeze (" + x.id + ")", "APPROVED", now, "", syncMode_()])); });
      st.swaps.forEach(function (x) { if (x.status === "REQUESTED") { x.status = "CLOSED"; x.at = now.toISOString(); } });
      st.align.final = { at: now.toISOString(), by: me.owner, divs: divs, ranks: ranks, fees: fees };
      offSave_(st); log_(me.owner, "align", "freeze", JSON.stringify(divs), fees.join(","), "");
      var sync = fees.length ? pushLedger_() : null;
      deskPost_("note", "🔒 2027 divisions are final. Division Swaps are closed" + (fees.length ? "; " + fees.length + " swap fee" + (fees.length === 1 ? "" : "s") + " of 10 credits charged" : "") + ". Next: release the 2027 Upper schedule.", "", "ALIGN");
      return { ok: true, off: st, sync: sync };
    }
    if (!st.align.final) return { ok: true, off: st };
    if (st.sched) return { ok: false, error: "Take the 2027 schedule down first" };
    var undo = st.align.final.fees || [];
    if (undo.length) rows_("Perks").forEach(function (r) { if (undo.indexOf(String(r.perk_id)) >= 0) { setCell_("Perks", r._row, "status", "CANCELED"); setCell_("Perks", r._row, "updated_ts", new Date()); } });
    st.swaps.forEach(function (x) { if (x.status === "CLOSED") x.status = "REQUESTED"; });
    delete st.align.final; offSave_(st); log_(me.owner, "align", "unfreeze", undo.join(","), "", "");
    var sync2 = undo.length ? pushLedger_() : null;
    deskPost_("note", "🔓 2027 divisions unfrozen. Division Swaps are open again" + (undo.length ? "; the swap fees were taken back" : "") + ".", "", "ALIGN");
    return { ok: true, off: st, sync: sync2 };
  }
  if (b.op === "schedpost") { // 🗓️ the 2027 Upper schedule (built in the app from the final divisions and credit ranks), released to owners
    if (!st.align || !st.align.final) return { ok: false, error: "Freeze the 2027 divisions first" };
    var fd = st.align.final.divs, own = [].concat(fd.A, fd.B, fd.C, fd.D), wk = b.weeks, seen = {}, bad = "";
    if (!Array.isArray(wk) || wk.length !== 14) return { ok: false, error: "The schedule needs 14 weeks" };
    wk.forEach(function (w, i) { var hit = {};
      if (!Array.isArray(w) || w.length !== 6) { bad = bad || "Week " + (i + 1) + " needs 6 games"; return; }
      w.forEach(function (g) { if (!Array.isArray(g) || g.length !== 2) { bad = bad || "Week " + (i + 1) + " has a bad game"; return; }
        g.forEach(function (o) { if (own.indexOf(o) < 0) bad = bad || "Week " + (i + 1) + ": " + o + " isn't a 2027 Upper team"; else if (hit[o]) bad = bad || "Week " + (i + 1) + ": " + o + " plays twice"; hit[o] = 1; });
        var k = [g[0], g[1]].sort().join("|"); seen[k] = (seen[k] || 0) + 1; }); });
    if (bad) return { ok: false, error: bad };
    if (Object.keys(seen).some(function (k) { return seen[k] > 2; })) return { ok: false, error: "No pair can meet more than twice" };
    st.sched = { weeks: wk.map(function (w) { return w.map(function (g) { return [String(g[0]), String(g[1])]; }); }), at: new Date().toISOString(), by: me.owner, seed: Number(b.seed) || 0 };
    offSave_(st); log_(me.owner, "sched2027", "post", "", "", "");
    deskPost_("note", "🗓️ 2027 Upper schedule released. Owners see theirs on Match → Next season. It goes into ESPN once the 2027 league is renewed.", "", "SCHED");
    return { ok: true, off: st };
  }
  if (b.op === "schedclear") { delete st.sched; offSave_(st); log_(me.owner, "sched2027", "clear", "", "", ""); deskPost_("note", "🗓️ 2027 Upper schedule taken down.", "", "SCHED"); return { ok: true, off: st }; }
  return { ok: false, error: "Unknown off-season step" };
}
