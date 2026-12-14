# Post-study offset interpretation update

A pre-publication standards cross-check read RFC9557 section2, which updates RFC3339: Z now conveys known UTC time with unknown local offset, like the older -00:00 form. +00:00 retains the preferred-UTC-reference convention. Numeric nonzero offsets retain their stated local offset. This changes metadata interpretation, not the UTC instant calculation.

The frozen consumers/checker use unknown_local_offset_fields specifically for the legacy -00:00 marker. Those files, source JSON and first/fresh outputs remain unchanged. The raw source strings already preserve every suffix. The application now separately derives offset_metadata_rfc9557 from those unmodified strings and labels it distinctly in exports; it does not silently rewrite the historical flag or claim the frozen checker validated the later interpretation. Derived UTC display strings are not replacements for the source document.

No new experiment or primary estimate. The new UI helper is checked for Z/z,-00:00,+00:00and nonzero offsets, and all original numeric browser/Python parity checks still apply. The application does not implement RFC9557's bracketed/IANA extensions or claim standards certification.

Reference: https://www.rfc-editor.org/rfc/rfc9557.html#section-2
