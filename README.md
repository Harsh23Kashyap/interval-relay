# Interval Relay

A local interval interpretation desk and an independently checked extension to [Chen et al.'s Open mHealth architecture](https://doi.org/10.2196/jmir.2152).

[Live desk](https://harsh23kashyap.github.io/interval-relay/)

The study evaluates 4,267 generated fixtures against pinned Open mHealth and IEEE interval schemas. An exact consumer preserves all 2,800 reference-resolved tuples; a microsecond-resolution consumer preserves 2,156. Both make the same temporal triage decisions. This is a deliberately constructed precision study, not an estimate of deployed errors.

The application keeps the source JSON intact, shows the saved schema gate separately from temporal interpretation, links local-clock positions to UTC instants, supports search/filtering and policy-dependent cases, and exports exact evidence with a personal note. Its custom calculator uses BigInt arithmetic and explicitly does not run the full upstream schema validators.

## Reproduce

Python 3.12 or later, Node and the pinned dependencies are sufficient:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python run.py results/my-run
.venv/bin/python check.py results/my-run
.venv/bin/python check_site.py
node check_web.mjs
.venv/bin/python verify_release.py
python3 -m http.server 4634 --directory website
```

A new run destination must not exist. All schema references resolve offline to the bundled, unmodified source snapshots. Date-time format checking is required and explicitly checked; no source test script or live schema download runs during validation.

PROTOCOL.md and the cohort were committed before scoring. FREEZE.json seals the consumer, generator, independent checker, dependencies and source files. First/fresh outputs are byte-identical. FINDINGS.md records exact counts and limits; PAPER_READ_LEDGER.md documents what was read and what was unavailable. QA.md records observed interface checks and manual gaps.

Source pins: Open mHealth `df386000a93a35c1d7f33a023f759e41202a7d3d`; IEEE `b24bdef4fdc1ad89c36b3e6e7dec2e9744360c32`. Apache 2.0 licenses and IEEE author/contributor notices are retained in data/source. See ATTRIBUTION.md there. Legacy deprecation and the IEEE repository's as-is/evolving-material disclaimer are explicit. No paper PDF or patient data are bundled.

No clinical validation, automatic repairs or standards certification. Source permissiveness is intentional; this is a complementary consumer component.

OFFSET_INTERPRETATION.md records a post-study metadata cross-check against RFC9557. The UI/export applies that interpretation separately; original strings and frozen legacy-marker outputs are preserved.
