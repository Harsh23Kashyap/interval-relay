# Interval Relay — checked findings

This is an independent software extension to the modular Open mHealth architecture described by Chen and colleagues (JMIR 2012), evaluated against pinned legacy Open mHealth and IEEE successor schemas. It is not a clinical reproduction or standards certification.

The frozen suite contains 4,267 authored cases: 1,176 paired-endpoint fixtures, 3,080 duration fixtures, four imprecise legacy cases and seven structural controls. All 13 official source contract fixtures retain their specified schema pass/fail results.

For each schema family, 2,800 accepted cases have a reference-resolved interval. The exact consumer preserves all 2,800 start/end/duration tuples; the microsecond-resolution consumer preserves 2,156. The 644 differences arise from the precision deliberately exercised by the suite. Both consumers make the same temporal triage decisions. These are finite-suite counts, not estimates of real-world error prevalence or clinical benefit.

Both schema snapshots accept 1,008 generated reversed/negative intervals; both consumers classify them accordingly. This complements the source's intended division of responsibilities: Open mHealth explicitly delegates most cross-field temporal integrity checks to applications. Its own source tests include an intentionally accepted reversed interval. This is not a vulnerability finding.

Comparing raw endpoint strings disagrees with instant order in 388 authored endpoint cases. Such string comparison is only a diagnostic, not the upstream implementation or a recommended consumer. Offset conversion is necessary before ordering timestamps with different offsets.

The legacy gate accepts 452 policy-dependent cases, versus 448 for IEEE. Four legacy date/part-of-day fixtures are outside the IEEE interval shape. The consumer requests a policy for month/year units in this application rather than guessing their interpretation. It does not claim those unit strings universally lack a definition. Fixed days/weeks are elapsed seconds, not IANA-zone calendar arithmetic.

A separate integer civil-date checker verifies every generated reference and accepted exact result. Browser BigInt arithmetic matches all 4,260 cases accepted by at least one schema, including unknown-local-offset flags. First and fresh results are byte-identical and every frozen input remains unchanged. No experiment tuning or source-schema modification was needed.

Limits: explicit-offset timestamps, finite seconds and up to fifteen fractional digits; no leap-second/IANA-zone handling. Source schemas are snapshots, and IEEE materials may evolve. Custom browser examples run only the consumer profile, not the complete upstream schema validators. No patient records, uploads, automatic repairs, clinical validation or production safety claim.
