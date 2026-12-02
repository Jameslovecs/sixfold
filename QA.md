# Release verification

## Automated

Run `npm test` and `npm run check`.

- All 64 hexagram identities are unique and round-trip correctly.
- 14 known primary/relating fixtures, including bottom-line changes and reversed pairs.
- All 4,096 possible six-value casts transform exactly their moving lines.
- Three fair coin bits produce 6:7:8:9 in a 1:3:3:1 distribution.
- Invalid lines and malformed shared links are rejected.
- Journal save/load and JSON export/import preserve data.
- Reimport is idempotent; existing notes win duplicate conflicts.
- Malformed backups, invalid identifiers, prototype-key topics, and oversize collections are handled.
- Corrupt existing data is retained for recovery; storage errors propagate.
- Every service-worker precache asset exists; fonts/scripts have no external runtime dependency.

## Browser acceptance checks

Checked with the supported in-app browser on desktop and a narrow mobile viewport:

- Manual 6,7,8,9,7,8 cast produces hexagram 47 (Constraint), relating to 60 (Boundaries), with lines 1 and 4 changing.
- Six digital tosses advance one line at a time and reveal a complete reading.
- Notes, chosen action, and revisit date survive a reload after saving.
- Journal count and due-to-revisit filter match the saved entry.
- Copying the anonymous link yields only `#cast=678978`, with no private question or notes.
- Library search finds matching names/themes and opens the correct detail dialog.
- Mobile result cards and controls remain within the viewport.
- Browser console showed no errors or warnings during the tested flows.

## Verification limits

Automated tests cover backup parsing/merging and storage failures; these are not a full cross-browser UI matrix. Offline precache resources are checked, but airplane-mode behavior and installation prompts are browser-dependent. No iOS Safari or Android physical-device test was performed. No advanced calendrical Liu Yao computation is claimed or included.

This checklist contains synthetic test content only. Do not commit real journal exports or private user data.
