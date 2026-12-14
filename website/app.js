import {
  normalize,
  parseTime,
  utc,
  seconds,
  FS,
  decimal,
  offsetMetadata,
} from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  states = {
    resolved: "Resolved under this profile",
    temporal_order_rejected: "Reversed or negative interval",
    needs_policy: "Interpretation policy needed",
    schema_rejected: "Schema gate rejected",
  },
  names = {
    all: "All cases",
    precision: "Precision difference",
    reverse: "Reverse interval",
    policy: "Needs policy",
    invalid: "Schema rejected",
  };
let data,
  selected,
  family = "ieee",
  filter = "all",
  page = 0,
  mode = "pair",
  custom = false,
  documentValue,
  resultValue;
const drafts = new Map();
function key() {
  return (
    "interval-relay:v2:" +
    (custom ? JSON.stringify(documentValue) : selected.id)
  );
}
function saved() {
  try {
    return localStorage.getItem(key()) || "";
  } catch {
    return "";
  }
}
function note() {
  return drafts.get(key()) ?? saved();
}
function precision(row) {
  const r = row.result;
  return (
    r.exact?.state === "resolved" &&
    r.microsecond?.state === "resolved" &&
    ["start_fs", "end_fs", "duration_fs"].some(
      (k) => r.exact[k] !== r.microsecond[k],
    )
  );
}
function matches() {
  const text = $("search").value.trim().toLowerCase();
  return data.rows.filter((row) => {
    const accepted = row.result.schema_accept[family],
      state = row.reference.state;
    return (
      (!text ||
        (row.id + " " + JSON.stringify(row.document))
          .toLowerCase()
          .includes(text)) &&
      (filter === "all" ||
        (filter === "precision" && accepted && precision(row)) ||
        (filter === "reverse" &&
          accepted &&
          state === "temporal_order_rejected") ||
        (filter === "policy" && accepted && state === "needs_policy") ||
        (filter === "invalid" && !accepted))
    );
  });
}
function library() {
  const rows = matches(),
    size = 24;
  page = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
  $("count").textContent =
    `${rows.length} matching cases · page ${page + 1}/${Math.max(1, Math.ceil(rows.length / size))}.`;
  $("cases").replaceChildren();
  for (const row of rows.slice(page * size, (page + 1) * size)) {
    const b = document.createElement("button");
    b.setAttribute("aria-pressed", String(row.id === selected.id));
    const strong = document.createElement("span");
    strong.textContent = row.id + " / " + row.kind.replaceAll("_", " ");
    const small = document.createElement("small");
    small.textContent =
      states[
        row.result.schema_accept[family]
          ? row.reference.state
          : "schema_rejected"
      ];
    b.append(strong, small);
    b.onclick = () => {
      selected = row;
      custom = false;
      documentValue = row.document;
      resultValue = row.result.exact;
      render();
      library();
    };
    $("cases").append(b);
  }
  if (!rows.length)
    $("cases").textContent =
      "No matching cases. Reset search to recover the complete library.";
  $("previous").disabled = page === 0;
  $("next").disabled = (page + 1) * size >= rows.length;
}
function render(animate = false) {
  const gate = custom ? null : selected.result.schema_accept[family],
    state =
      gate === false
        ? "schema_rejected"
        : resultValue?.state || "schema_rejected";
  $("case-context").textContent = custom
    ? "Custom profile calculator · full upstream schema validation not run"
    : `${selected.id} · ${family === "omh" ? "Deprecated Open mHealth 1.0" : "Pinned IEEE utility snapshot"} · authored ${selected.kind.replaceAll("_", " ")} fixture`;
  $("case-title").textContent = states[state];
  $("case-state").textContent = custom
    ? "Profile result only. This does not establish schema conformance or clinical validity."
    : `Saved schema gate: ${gate ? "accepted" : "rejected"}. Consumer result: ${states[state]}.`;
  $("source-times").replaceChildren();
  for (const [field, value] of Object.entries(documentValue)) {
    const dt = document.createElement("dt"),
      dd = document.createElement("dd");
    dt.textContent = field.replaceAll("_", " ");
    dd.textContent =
      typeof value === "object" ? JSON.stringify(value) : String(value);
    $("source-times").append(dt, dd);
  }
  $("raw").textContent = JSON.stringify(
    {
      original_document: documentValue,
      saved_schema_accept: custom ? "not_run" : selected.result.schema_accept,
      exact: resultValue,
      microsecond: custom ? "not_run" : selected.result.microsecond,
    },
    null,
    2,
  );
  $("note").value = note();
  diagram(animate);
  tuple();
}
function diagram(animate) {
  const exact = resultValue;
  if (!exact || exact.start_fs === null || exact.end_fs === null) {
    $("diagram").innerHTML =
      '<svg viewBox="0 0 560 160" role="img" aria-label="No precise interval is asserted"><path d="M40 80H220M340 80H520" fill="none" stroke="#947e86" stroke-width="3"/><rect x="240" y="48" width="80" height="64" rx="16" fill="#f6eff0" stroke="#74442f" stroke-width="2"/><text x="280" y="91" text-anchor="middle" font-size="32" fill="#3b2830">?</text></svg>';
    $("explanation").textContent =
      "No precise interval is asserted. Preserve the input and supply the missing policy or correct the rejected source outside this tool.";
    return;
  }
  const micro = custom ? null : selected.result.microsecond,
    W = $("diagram").clientWidth < 600 ? 560 : 900,
    H = 320,
    left = 32,
    right = W - 32,
    start = BigInt(exact.start_fs),
    end = BigInt(exact.end_fs),
    raw = [];
  for (const k of ["start_date_time", "end_date_time"])
    if (documentValue[k]) {
      const s = documentValue[k],
        z = /(Z|[+-]\d{2}:\d{2})$/i.exec(s)?.[0];
      const off =
        !z || z.toLowerCase() === "z"
          ? 0
          : (z[0] === "-" ? -1 : 1) *
            (Number(z.slice(1, 3)) * 60 + Number(z.slice(4, 6)));
      raw.push(parseTime(s) + BigInt(off * 60) * FS);
    }
  const points = [start, end, ...raw];
  let lo = points.reduce((a, b) => (a < b ? a : b)),
    hi = points.reduce((a, b) => (a > b ? a : b));
  if (hi === lo) {
    lo -= 1800n * FS;
    hi += 1800n * FS;
  }
  const pad = (hi - lo) / 10n;
  lo -= pad;
  hi += pad;
  const X = (x) =>
    left +
    (Number(((x - lo) * 1000000n) / (hi - lo)) / 1000000) * (right - left);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Local wall-clock positions, exact UTC instants and microsecond consumer. Subpixel differences are reported in the exact table.">`;
  for (let j = 0; j <= 16; j++) {
    const x = left + (j * (right - left)) / 16;
    s += `<line x1="${x}" x2="${x}" y1="48" y2="285" stroke="#e1d5d9"/>`;
  }
  const tracks = [
    { y: 80, label: "Original local clocks", values: raw, color: "#74442f" },
    { y: 170, label: "Exact UTC", values: [start, end], color: "#496247" },
    {
      y: 260,
      label: custom ? "Comparison not run" : "Microsecond UTC",
      values:
        micro?.start_fs !== null && micro?.start_fs !== undefined
          ? [BigInt(micro.start_fs), BigInt(micro.end_fs)]
          : [],
      color: "#65515a",
    },
  ];
  for (const tr of tracks) {
    s += `<text x="${left}" y="${tr.y - 24}" font-size="24" fill="#3b2830">${tr.label}</text><line x1="${left}" x2="${right}" y1="${tr.y}" y2="${tr.y}" stroke="#947e86"/>`;
    if (tr.values.length === 2)
      s += `<path d="M${X(tr.values[0])} ${tr.y}H${X(tr.values[1])}" pathLength="1000" class="${animate ? "draw" : ""}" fill="none" stroke="${tr.color}" stroke-width="5"/>`;
    for (const [pointIndex, v] of tr.values.entries())
      s += `<circle cx="${X(v)}" cy="${tr.y}" r="7" fill="${(tr.label === "Original local clocks" && !documentValue.start_date_time) || pointIndex === 1 ? "#fcfaf8" : tr.color}" stroke="${tr.color}" stroke-width="3"/>`;
  }
  for (let i = 0; i < raw.length; i++)
    s += `<path d="M${X(raw[i])} 88L${X(documentValue.start_date_time && i === 0 ? start : end)} 162" pathLength="1000" class="${animate ? "draw" : ""}" stroke="#947e86" stroke-dasharray="4 5" fill="none"/>`;
  $("diagram").innerHTML = s + "</svg>";
  $("explanation").textContent =
    `Exact duration: ${seconds(exact.duration_fs)}. Local wall-time positions use the original offsets; UTC positions use the represented instants. Filled marks indicate starts; hollow marks indicate ends. Differences below plot resolution remain visible in the exact table.`;
}
function tuple() {
  const ex = resultValue,
    mi = custom ? null : selected.result.microsecond,
    table = document.createElement("table"),
    cap = document.createElement("caption");
  cap.textContent = "Exact values, with no guessed boundaries";
  table.append(cap);
  const h = document.createElement("tr");
  for (const label of ["Field", "Exact consumer", "Microsecond consumer"]) {
    const th = document.createElement("th");
    th.textContent = label;
    h.append(th);
  }
  table.append(h);
  for (const [label, k] of [
    ["Start UTC", "start_fs"],
    ["End UTC", "end_fs"],
    ["Duration", "duration_fs"],
  ]) {
    const tr = document.createElement("tr");
    for (const text of [
      label,
      ex?.[k] !== null && ex?.[k] !== undefined
        ? k === "duration_fs"
          ? seconds(ex[k])
          : utc(ex[k])
        : "Not asserted",
      mi?.[k] !== null && mi?.[k] !== undefined
        ? k === "duration_fs"
          ? seconds(mi[k])
          : utc(mi[k])
        : "Not run / not asserted",
    ]) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    table.append(tr);
  }
  const tr = document.createElement("tr");
  for (const text of [
    "Source offset convention",
    offsetMetadata(documentValue)
      .map(
        (x) =>
          x.field +
          ": " +
          x.original_suffix +
          " (" +
          x.local_offset_status.replaceAll("_", " ") +
          ")",
      )
      .join("; ") || "Not specified",
    "Original metadata kept separately",
  ]) {
    const td = document.createElement("td");
    td.textContent = text;
    tr.append(td);
  }
  table.append(tr);
  $("tuple").replaceChildren(table);
}
function modeControls() {
  const modes = {
    pair: "Two timestamps",
    start: "Start + duration",
    end: "End + duration",
  };
  $("modes").replaceChildren();
  for (const [value, label] of Object.entries(modes)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(mode === value));
    b.onclick = () => {
      mode = value;
      modeControls();
    };
    $("modes").append(b);
  }
  $("start").hidden = mode === "end";
  $("end").hidden = mode === "start";
  document.querySelector("label[for=start]").hidden = mode === "end";
  document.querySelector("label[for=end]").hidden = mode === "start";
  $("duration-fields").hidden = mode === "pair";
}
function aggregate() {
  const a = data.analysis,
    primary = a.primary[family];
  $("aggregate").innerHTML =
    `<div class="comparison"><div><strong>${primary.exact_all_exact} / ${primary.exact_eligible}</strong><p>Exact start, end and duration preserved</p></div><div><strong>${primary.microsecond_all_exact} / ${primary.microsecond_eligible}</strong><p>Preserved by the microsecond consumer</p></div></div>`;
  const c = a.counts[family];
  $("triage").textContent =
    `${family === "omh" ? "Legacy" : "IEEE"} schema accepted ${c.accepted} fixtures. The reference and both consumers agree on ${c.reference_temporal_order_rejected} reversed/negative intervals, ${c.reference_resolved} resolved intervals and ${c.reference_needs_policy} cases requiring a policy. Raw endpoint-string order disagrees with instant order in ${c.string_order_disagreements} authored endpoint cases.`;
}
async function load() {
  $("retry").hidden = true;
  try {
    let r = await fetch("manifest.json", { cache: "no-store" });
    if (!r.ok) throw Error("Manifest HTTP " + r.status);
    const m = await r.json();
    r = await fetch("study.json");
    if (!r.ok) throw Error("Data HTTP " + r.status);
    const bytes = await r.arrayBuffer(),
      sha = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
    if (sha !== m["study.json"]) throw Error("Study checksum mismatch");
    data = JSON.parse(new TextDecoder().decode(bytes));
    if (data.rows.length !== 4267) throw Error("Incomplete fixture suite");
    selected = data.rows.find(
      (r) =>
        r.document.start_date_time?.endsWith("+05:30") &&
        r.document.end_date_time?.endsWith("-04:00") &&
        r.reference.duration_fs === String(60n * FS),
    );
    page = Math.floor(data.rows.indexOf(selected) / 24);
    documentValue = selected.document;
    resultValue = selected.result.exact;
    custom = false;
    for (const [value, label] of Object.entries(names)) {
      const b = document.createElement("button");
      b.textContent = label;
      b.setAttribute("aria-pressed", String(filter === value));
      b.onclick = () => {
        filter = value;
        page = 0;
        for (const button of $("filters").children)
          button.setAttribute("aria-pressed", String(button === b));
        library();
      };
      $("filters").append(b);
    }
    modeControls();
    $("workspace").hidden = false;
    $("status").textContent =
      "Verified · 4,267 authored cases · 13 source contracts · unchanged fresh run.";
    library();
    aggregate();
    render();
  } catch (e) {
    $("workspace").hidden = true;
    $("status").textContent = "Could not load verified intervals: " + e.message;
    $("retry").hidden = false;
  }
}
$("retry").onclick = load;
$("search").oninput = () => {
  page = 0;
  library();
};
$("previous").onclick = () => {
  page--;
  library();
};
$("next").onclick = () => {
  page++;
  library();
};
$("reset").onclick = () => {
  $("search").value = "";
  filter = "all";
  page = 0;
  for (const b of $("filters").children)
    b.setAttribute("aria-pressed", String(b.textContent === names.all));
  library();
};
for (const f of ["omh", "ieee"])
  $(f).onclick = () => {
    family = f;
    $("omh").setAttribute("aria-pressed", String(f === "omh"));
    $("ieee").setAttribute("aria-pressed", String(f === "ieee"));
    library();
    aggregate();
    render();
  };
$("explain").onclick = () =>
  diagram(!matchMedia("(prefers-reduced-motion: reduce)").matches);
$("interpret").onclick = () => {
  try {
    let doc;
    if (mode === "pair") {
      parseTime($("start").value);
      parseTime($("end").value);
      doc = {
        start_date_time: $("start").value,
        end_date_time: $("end").value,
      };
    } else {
      const key = mode === "start" ? "start_date_time" : "end_date_time",
        time = $(mode === "start" ? "start" : "end").value;
      parseTime(time);
      decimal($("duration").value);
      doc = {
        [key]: time,
        duration: { value: $("duration").value, unit: $("unit").value },
      };
    }
    const value = normalize(doc);
    custom = true;
    documentValue = doc;
    resultValue = value;
    render();
    $("custom-status").textContent =
      "Local consumer profile evaluated. Full upstream schema validation was not run.";
  } catch (e) {
    $("custom-status").textContent =
      e.message + " Previous valid view retained.";
  }
};
$("restore").onclick = () => {
  custom = false;
  documentValue = selected.document;
  resultValue = selected.result.exact;
  render();
  $("custom-status").textContent = "Saved study case restored.";
};
$("load-case").onclick = () => {
  const d = selected.document;
  if (d.duration) {
    mode = d.start_date_time ? "start" : "end";
    $(mode === "start" ? "start" : "end").value =
      d[mode === "start" ? "start_date_time" : "end_date_time"];
    $("duration").value = String(d.duration.value);
    $("unit").value = d.duration.unit;
  } else if (d.start_date_time && d.end_date_time) {
    mode = "pair";
    $("start").value = d.start_date_time;
    $("end").value = d.end_date_time;
  } else {
    $("custom-status").textContent =
      "This source form cannot be copied into the precise example form. It remains available in the original JSON.";
    return;
  }
  modeControls();
  $("custom-status").textContent =
    "Fields copied; choose Interpret example to evaluate them.";
};
$("note").oninput = () => {
  drafts.set(key(), $("note").value);
  $("note-status").textContent = "Unsaved note edits.";
};
$("save").onclick = () => {
  try {
    localStorage.setItem(key(), $("note").value);
    drafts.set(key(), $("note").value);
    $("note-status").textContent = "Note saved in this browser.";
  } catch {
    $("note-status").textContent =
      "Local save unavailable. Export to retain your note.";
  }
};
$("cancel").onclick = () => {
  $("note").value = saved();
  drafts.set(key(), $("note").value);
  $("note-status").textContent = "Unsaved note edits discarded.";
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(documentValue, null, 2));
    $("copy-status").textContent = "Original JSON copied.";
  } catch {
    $("copy-status").textContent =
      "Clipboard unavailable. Select the original JSON or export the packet.";
  }
};
$("export").onclick = () => {
  const payload = {
    application: "Interval Relay",
    source_pins: data.source_pins,
    protocol_commit: data.protocol_commit,
    seal_commit: data.seal_commit,
    case_id: custom ? null : selected.id,
    original_document: documentValue,
    upstream_schema_validation: custom
      ? "not_run"
      : selected.result.schema_accept,
    selected_schema_family: family,
    offset_metadata_rfc9557: offsetMetadata(documentValue),
    exact_consumer: resultValue,
    microsecond_consumer: custom ? "not_run" : selected.result.microsecond,
    note: $("note").value,
    clinical_validation: false,
    standards_certification: false,
    automatic_repairs: false,
    limitations:
      "Authored consumer profile, fixed-unit seconds and femtosecond arithmetic. No IANA zone or unrecorded calendar-unit policy. Custom examples do not run full upstream schema validation.",
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "interval-relay-evidence.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("note-status").textContent = "Evidence export requested; check downloads.";
};
$("scale").onchange = () =>
  document.documentElement.style.setProperty("--font-scale", $("scale").value);
addEventListener("resize", () => {
  if (resultValue) diagram(false);
});
load();
