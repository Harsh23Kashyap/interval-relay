# Interval Relay interface checks

14 December 2026, native in-app browser:

- Both schema snapshots and all five filters checked. Observed precision count 644 and reverse count 1,008 in each; needs-policy counts 452/448 and schema-rejected counts 7/11 match the saved study. Search no-results/reset and Next/Previous paging checked. Default T0485 appears selected on its own library page.
- Selected T0004 shows the exact one-picosecond interval and the microsecond comparator's zero duration. Source timestamps remain visible. Finite explanation draw checked; filled/hollow endpoint marks distinguish start/end.
- Copied source JSON successfully; restored the previously empty browser clipboard. Custom start+duration, end+duration and two-timestamp modes checked. One femtosecond preserved with a -00:00 source flag. Month input requests a policy. Invalid calendar input retains the previous valid interpretation. Selected-case copy and restore checked.
- Actual JSON download independently parsed: duration_fs equals1, unknown offset field preserved, upstream schema validation marked not_run, and clinical/standards/repair flags false.
- Found and fixed a custom-example note-key collision. Different example inputs now have separate notes; returning to the original input restores its note. Save/Cancel behavior checked. Local source-study data remain read-only.
- Real missing study.json produced HTTP404 and visible Retry loading. Restored file and clicked Retry; application recovered. Final fresh application load had no captured console errors.
- Desktop overview/desk and phone390px overview/diagram/table inspected. Document width390px at standard and largest text size; temporary settings restored. Added View selected interval shortcut for the mobile library. Case list is bounded and scrollable, with padded focus rings.

Automated arithmetic checks compare all4,260schema-accepted browser consumer outputs to Python, not just screenshots. Exact study projection covers all4,267cases; sealed inputs remain unchanged. Static palette contrasts measured separately.

Manual gaps: no spoken screen-reader session, complete keyboard traversal, OS reduced-motion emulation,200%browser zoom or print rendering. Contrast measurements are palette-level, not an exhaustive rendered-state/SVG audit. Selected UI skill guidance informed the hierarchy, typography, SVG explanation, progressive disclosure, explicit error/empty states and separate annotation workflow; no full skill-checklist or human usability claim.

Final pre-publication cross-check: RFC9557 offset metadata is shown and exported separately from the frozen legacy marker. Native selected Z/Z case shows unknown-local-offset interpretation; actual downloaded packet preserves the original empty legacy-marker array and both new metadata entries. Original numeric results remain unchanged.

Before publication completion, an additional independent recount checks all2,800microsecond tuples by integer quantization and recomputes the primary,triage and string-order counts for both source families. First/fresh aggregate-check reports match.
