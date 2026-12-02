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

## Question-led guidance release (v1.2.0)

- 41 automated tests pass. In addition to calculation/storage/localization checks, they exercise roughly 50 bilingual routing variants, local negation, hypothetical versus received offers, employer aliases, multiple-employer ambiguity, final interviews, no-contact boundaries, and unlaunched products without users.
- The screenshot case, `How to get offer from OAI?`, is recognized as a job application even with the `growth` topic. The fixture `[8,8,6,7,6,8]` produces 16 → 31, changing lines 3 and 5. The advice identifies the missing role/stage and provides a requirements/evidence preparation plan with an official OpenAI source link.
- Same-cast stage/role tests verify different plans for preparing, interviewing, and waiting, including product versus engineering examples. Separate tests ensure the practical plan does not claim to be determined by the random cast, while the symbolic application changes with the hexagram.
- Browser: manually cast the screenshot fixture in Chinese; confirmed the answer and three concrete actions appear before the figures.
- Browser: opened refinement, chose interview/product/time-limited, switched to English before applying, and verified all in-progress choices remained. Applied, copied the plan into the action field, added a synthetic mixed-language note with literal HTML characters, saved, and reloaded. Context, cast, note, action, and saved status persisted.
- Browser: switching back to Chinese preserves the original chosen-action text. Attempting to replace it with the Chinese plan asks first; keeping the existing action leaves it intact.
- Browser: changed the question to “明天是 OpenAI 产品经理终面，我该准备什么？” with automatic recognition. The updated answer uses a product case and short practice, with the same two changing lines and unchanged saved notes.
- Browser: source explanation and official interview-guide link are present. Desktop and 390 px layouts have no horizontal overflow; three action cards stack on narrow screens. No application console errors or warnings were observed.
- Backup tests cover optional normalized context while preserving legacy entries without context. HTML-escaping tests cover user target fields, and exports include the practical plan and source links.

Recognition remains bounded local rules, not general language-model understanding. Users can correct supported situations in the refinement form; unfamiliar questions request more context. Curated guidance is recomputed with the current release, while user notes and chosen actions remain unchanged. A text download keeps a fixed snapshot. Source pages can change after the stated review date. Physical-device and airplane-mode limitations above still apply.
