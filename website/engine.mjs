export const FS = 10n ** 15n;
export const factors = {
  ps: 1000n,
  ns: 1000000n,
  us: 1000000000n,
  ms: 1000000000000n,
  sec: FS,
  min: 60n * FS,
  h: 3600n * FS,
  d: 86400n * FS,
  wk: 604800n * FS,
};
export function parseTime(text) {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:\d{2})$/.exec(
      text,
    );
  if (!m)
    throw Error(
      "Use a full timestamp with seconds and an explicit UTC offset.",
    );
  let [y, mo, d, h, mi, se] = m.slice(1, 7).map(Number);
  const fraction = m[7] || "",
    zone = m[8],
    leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0),
    days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (
    y < 1 ||
    mo < 1 ||
    mo > 12 ||
    d < 1 ||
    d > days[mo - 1] ||
    h > 23 ||
    mi > 59 ||
    se > 59 ||
    fraction.length > 15
  )
    throw Error(
      "Outside this calendar, finite-second or fifteen-digit profile.",
    );
  const oh = zone.toLowerCase() === "z" ? 0 : Number(zone.slice(1, 3)),
    om = zone.toLowerCase() === "z" ? 0 : Number(zone.slice(4, 6));
  if (oh > 23 || om > 59) throw Error("Invalid UTC offset.");
  const offset = (zone[0] === "-" ? -1 : 1) * (oh * 60 + om);
  y -= mo <= 2 ? 1 : 0;
  const era = Math.floor(y / 400),
    yoe = y - era * 400,
    doy = Math.floor((153 * (mo + (mo > 2 ? -3 : 9)) + 2) / 5) + d - 1,
    day =
      era * 146097 +
      yoe * 365 +
      Math.floor(yoe / 4) -
      Math.floor(yoe / 100) +
      doy -
      719468;
  return (
    BigInt(day * 86400 + h * 3600 + mi * 60 + se - offset * 60) * FS +
    BigInt(fraction.padEnd(15, "0") || "0")
  );
}
export function decimal(text) {
  const m = /^([+-]?)(\d+)(?:\.(\d{1,15}))?$/.exec(String(text));
  if (!m || String(text).length > 48)
    throw Error("Use a finite decimal with at most fifteen fractional digits.");
  const den = 10n ** BigInt((m[3] || "").length);
  return [(m[1] === "-" ? -1n : 1n) * BigInt(m[2] + (m[3] || "")), den];
}
export function normalize(doc) {
  const unknown = ["start_date_time", "end_date_time"].filter(
    (k) => typeof doc[k] === "string" && doc[k].endsWith("-00:00"),
  );
  const result = (state, start = null, end = null) => ({
    state,
    start_fs: start === null ? null : String(start),
    end_fs: end === null ? null : String(end),
    duration_fs: start === null || end === null ? null : String(end - start),
    unknown_local_offset_fields: unknown,
  });
  try {
    let start, end;
    if (doc.duration) {
      const [num, den] = decimal(doc.duration.value),
        unit = doc.duration.unit;
      if (num < 0n) return result("temporal_order_rejected");
      if (!(unit in factors)) return result("needs_policy");
      const scaled = num * factors[unit];
      if (scaled % den !== 0n) return result("needs_policy");
      const width = scaled / den;
      if ("start_date_time" in doc) {
        start = parseTime(doc.start_date_time);
        end = start + width;
      } else {
        end = parseTime(doc.end_date_time);
        start = end - width;
      }
    } else if ("start_date_time" in doc && "end_date_time" in doc) {
      start = parseTime(doc.start_date_time);
      end = parseTime(doc.end_date_time);
    } else return result("needs_policy");
    return result(
      end < start ? "temporal_order_rejected" : "resolved",
      start,
      end,
    );
  } catch {
    return result("needs_policy");
  }
}
export function utc(fs) {
  let n = BigInt(fs),
    sec = n / FS,
    rem = n % FS;
  if (rem < 0n) {
    sec--;
    rem += FS;
  }
  const date = new Date(Number(sec) * 1000);
  if (!Number.isFinite(date.getTime())) return "Outside display calendar";
  const root = date.toISOString().replace(/\.000Z$/, "");
  return (
    root +
    (rem ? "." + String(rem).padStart(15, "0").replace(/0+$/, "") : "") +
    "Z"
  );
}
export function seconds(fs) {
  const n = BigInt(fs),
    sign = n < 0n ? "-" : "",
    v = n < 0n ? -n : n;
  return (
    sign +
    String(v / FS) +
    (v % FS
      ? "." +
        String(v % FS)
          .padStart(15, "0")
          .replace(/0+$/, "")
      : "") +
    " sec"
  );
}

export function offsetMetadata(doc) {
  return ["start_date_time", "end_date_time"]
    .filter((k) => typeof doc[k] === "string")
    .map((field) => {
      const suffix = /([Zz]|[+-]\d{2}:\d{2})$/.exec(doc[field])?.[0] ?? null;
      const local_offset_status =
        suffix?.toLowerCase() === "z" || suffix === "-00:00"
          ? "unknown_local_offset"
          : suffix === "+00:00"
            ? "preferred_UTC_reference"
            : suffix
              ? "stated_numeric_offset"
              : "outside_profile";
      return { field, original_suffix: suffix, local_offset_status };
    });
}
