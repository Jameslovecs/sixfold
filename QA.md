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

## English / Simplified Chinese release (v1.1.0)

- 24 automated tests pass, including Chinese content for all 64 figures, unchanged calculation identities, stable topic keys, translation parameter parity, and legacy JSON backup compatibility.
- Explicit translation calls are restricted to developer-authored messages. Questions and notes are never passed through a translation service or runtime text-replacement pass.
- Browser: started a manual cast in Chinese, switched to English after three lines, completed the remaining three, and confirmed the original bilingual question and line values survived.
- Browser: saved a mixed-language note containing the literal UI phrase “Save to journal” and literal HTML characters; switched to Chinese and refreshed. The note remained verbatim, the language preference persisted, and the expected figures (47 and 60) rendered in Chinese.
- Browser: an entry saved by the original English release still appeared in the Chinese journal with its original English question and translated hexagram labels.
- Browser: searching “水雷屯” finds hexagram 3 and opens its complete Chinese detail dialog.
- Browser: the Chinese help page, calculation table, and navigation were inspected. The mobile homepage at 390 px had no horizontal overflow and retained the language selector.
- No browser console errors or warnings were observed during these checks.

Only English and Simplified Chinese are supported. System-owned controls such as the native date picker use the browser/OS language. Installation metadata and external reference sites may remain in English. Chinese typography uses installed system fonts; glyph appearance varies by device.
