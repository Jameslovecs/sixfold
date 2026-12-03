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

## Time scope release (v1.3.0)

- All 54 automated tests and all browser-module syntax checks pass.
- Automated coverage adds bilingual half-year recognition, fixed cast-date anchoring, expired windows, explicit scope precedence, leap years/month-end arithmetic, invalid/custom deadlines, short-period review bounds, and ambiguous/past/resource/negated durations.
- Reasoning cases check unknown versus supplied environments, hypothetical/resolved conditions, existing fixed salary, already-received offers, and a currently met savings goal that becomes a shortfall under negative monthly surplus.
- Calculation fixtures cover 12,000 target / 0 saved / 1,000 monthly: six months produces a 6,000 gap; twelve months covers the goal. Missing inputs produce no calculation. Invalid dates do not produce a scoped verdict in exported text.
- Backup, escaped HTML, and text-export checks cover all new context fields. The export's UTC date matches its window even around local midnight.
- Browser: cast `[8,8,6,7,6,8]` for a synthetic six-month income question. The result gives 16 → 31, 2026-12-02–2027-06-02, supplied obstacles, their provenance, and review date 2027-01-01.
- Browser: filled the optional savings inputs, switched from Chinese to English before applying, and verified the values survived and showed a 6,000 gap / 2,000 required monthly pace.
- Browser: refined the same cast to three months. The dates changed to 2026-12-02–2027-03-02 and the calculation to a 9,000 gap / 4,000 required monthly pace.
- Browser: used the proposed review date, saved, refreshed, and switched back to Chinese. The period, all three amounts, review date, and original question persisted.
- Browser: inspected the Chinese assessment on a 390 × 844 viewport; document width remained 390 px, with readable stacked reasons and controls. The viewport was reset after testing.

Recognition still uses explicit local rules. No paid service, live model, investment-return assumption, or full traditional calendrical event-timing system was added. Manual condition selectors correct unsupported wording. The projection assumes the entered monthly amount remains available; it does not model within-month cash flow, taxes, inflation, or currency conversion.

## Plain-language reading release (v1.4.0)

- All 59 automated tests pass. New cases cover the short wealth answer, missing versus supplied amounts, savings shortfalls, negative surplus, same-day scope, received versus hypothetical offers, interview-specific next steps, no-contact boundaries, specialist topics, and compact exports that retain original personal text.
- Browser: entered `最近可以发财吗`, manually cast `[8,8,6,7,6,8]`, and checked the fresh Chinese reading at 390 × 844. The question, short answer, reason, and next step are visible together; full explanation, hexagrams, and empty journal are closed. Document width is 390 px.
- Browser: used **Change**, selected six months, and entered synthetic target 12,000 / current 0 / monthly 1,000. Switched to English before applying. The short result shows a 6,000 gap and 2,000 required monthly savings.
- Browser: added the review date, saved the suggested next step, added a mixed-language note with literal `<keep>` text, saved, refreshed, and switched back to Chinese. The original note, English chosen action, dates, and amounts were retained; the journal opens when it contains personal text.
- Browser: expanded the optional explanation and hexagrams; the fixed dates, original 16 / 31 figures, and sources remain available, with no horizontal overflow or application console errors/warnings. Temporary viewport override was reset.

The wording is shorter, but the app still uses curated local rules. No new account, paid service, or runtime AI integration was added. Previous browser/device verification limits still apply.

## Cast-based interpretation release (v1.5.0)

- All 51 automated tests pass, including interpretation of all 4,096 possible casts. The suite checks actual moving positions and relating identities, all 64 bilingual profiles, and eight subject types in both languages without requests for missing personal information.
- Fixtures verify 16 → 31 at moving positions 3 and 5, the distinction between Decrease (41) and Increase (42), all six modern position notes, changing conclusions, no-contact boundaries, and sensitive-topic limits.
- Legacy income, goal, role, and environment fields do not alter a generated reading; backup validation still preserves them. HTML escaping, compact exports, fixed dates, invalid/custom deadlines, and original journal text remain covered.
- Browser: opened the existing saved wealth fixture with old budget inputs. It now shows a short cast-based answer, the 16 → 31 reason, and a symbolic suggestion; no supplementary personal fields remain.
- Browser: expanded the explanation and verified the third/fifth lines are clearly labeled reviewed paraphrases, with primary and relating source links and method details.
- Browser: changed the question to `How to get offer from OAI?`, chose a custom 2027-05-03 end date, and switched Chinese → English before applying. Both in-progress values survived. After applying and refreshing, the new question, period, and work-related wording persisted with the original cast.
- Browser: original mixed-language note containing literal `<keep>`, the previous chosen action, and review date were retained verbatim. Generated answers changed without silently replacing personal text.
- Browser: switched back to Chinese and inspected the result at 390 × 844. The short answer, cast reason, suggestion, and dates are readable; document width stayed 390 px. No application console warnings or errors were observed. Temporary viewport override was reset.

No paid services or runtime AI were added. Generic moving-position notes remain editorial, with the few reviewed classical paraphrases labeled separately. The time window is selected or inferred from question wording, not calculated as a traditional event date. Prior physical-device and offline verification limits still apply.
