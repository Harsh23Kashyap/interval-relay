import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  normalize,
  parseTime,
  utc,
  FS,
  offsetMetadata,
} from "./website/engine.mjs";
const data = JSON.parse(readFileSync("website/study.json", "utf8"));
let checked = 0;
for (const row of data.rows) {
  if (!Object.values(row.result.schema_accept).some(Boolean)) continue;
  assert.deepEqual(normalize(row.document), row.result.exact, row.id);
  checked++;
}
for (const invalid of [
  "2025-02-30T00:00:00Z",
  "2025-01-01T00:00:60Z",
  "2025-01-01T00:00:00",
  "2025-01-01T00:00:00+25:00",
])
  assert.throws(() => parseTime(invalid));
const p = parseTime("2024-02-29T23:30:00.000000000001Z");
assert.equal(p - parseTime("2024-02-29T23:30:00Z"), 1000n);
assert.equal(parseTime(utc(p)), p);
assert.equal(
  parseTime("2024-03-01T05:00:00+05:30"),
  parseTime("2024-02-29T23:30:00Z"),
);
assert.equal(
  normalize({
    start_date_time: "2024-02-29T23:30:00Z",
    duration: { value: "1", unit: "Mo" },
  }).state,
  "needs_policy",
);
console.log(
  `${checked} full consumer tuples match Python exactly; offsets, picosecond roundtrip and invalid controls checked.`,
);

assert.equal(
  offsetMetadata({ start_date_time: "2025-01-01T00:00:00Z" })[0]
    .local_offset_status,
  "unknown_local_offset",
);
assert.equal(
  offsetMetadata({ start_date_time: "2025-01-01T00:00:00-00:00" })[0]
    .local_offset_status,
  "unknown_local_offset",
);
assert.equal(
  offsetMetadata({ start_date_time: "2025-01-01T00:00:00+00:00" })[0]
    .local_offset_status,
  "preferred_UTC_reference",
);
