# Sixfold

A free six-line oracle and private reflection journal in **English and Simplified Chinese (简体中文)**.

**Live app:** https://sixfold-oracle.jamesbonds520.chatgpt.site

![Sixfold — A little perspective, a new possibility](dist/assets/social.png)

## Use it now

1. Enter a concrete question: your goal, current stage, and next decision. A blank question still lets you explore the cast, but cannot produce a tailored plan.
2. Choose a time scope (one day to one year, or a custom end date), then digital coins or results from three physical coins. Automatic scope recognizes wording such as “within six months” or “未来半年”; otherwise it clearly uses a provisional three months.
3. Cast six lines, from the bottom up.
4. Read one short answer, one reason, and one next step, with the time window and review date. Use **Edit details** to change the situation, stage, goal, conditions, or period without recasting.
5. Open **Full explanation** or **See the hexagrams** when you want more. Save the next step or add your own notes, then revisit the result.

No signup, payment, API key, external AI service, or runtime dependency is needed.

### Choose your language / 选择语言

Use the **English / 简体中文** selector in the header on desktop or mobile. The app remembers your choice on this device. You can switch during casting or while reading: your cast, question, and notes stay unchanged. UI labels, all 64 interpretations, help, dialogs, dates, and text downloads follow the selected language. Search accepts Chinese names, English names, pinyin, and numbers in either language.

在页面顶部选择 **简体中文**，即可使用中文界面与六十四卦解读。语言偏好保存在当前设备；切换语言不会重投卦象，也不会翻译或改动你写的问题和笔记。

## Short answers with time scope (v1.4)

The question is the page heading. The first card gives a plain-language answer, its reason, and one action in English or Simplified Chinese. Long explanations, source notes, and hexagrams are collapsed until requested. Saved personal notes remain accessible. Text downloads use the short answer, dates, sources, and your original notes; **Save this next step** adds one action rather than a long plan.

The answer comes before the hexagrams. Local bilingual rules recognize job applications, income/savings goals, product validation, relationships, decisions, and study questions. Application stage and role change the advice; an OpenAI PM interview produces different advice from a first application or waiting after a final round. The expandable explanation retains the three-step plan, completion checks, sources, and research date.

Every assessment has a visible start/end date anchored to the original cast's UTC date. Reopening an old reading does not roll the window forward. Reasons distinguish your stated conditions, arithmetic, and missing information. The app does not invent an unfavorable environment or predict an event date. A review date can be added to the journal in one click.

For a savings goal, optionally enter the target, amount already set aside, and monthly surplus after expenses, all in the same currency. Example: 12,000 target, 0 saved, and 1,000 per month over six months gives a 6,000 gap and a required pace of 2,000 per month. This is a conditional budget calculation with no assumed investment returns or windfalls. Changing the period recalculates it. Inputs stay in your browser.

This is an inspectable, curated guidance system, **not live AI or live per-question web research**. Recognition is deliberately limited and can be corrected in the form. Unknown questions ask for concrete context. The selected topic is not treated as evidence of intent. The 64 bilingual symbolic lenses add editorial applications to the practical plan; they do not determine hiring odds, other people’s feelings, or future dates.

See [the research and editorial method](docs/INTERPRETATION.md) for source notes, examples, and limitations.

## Features

- Digital casting with Web Crypto and fair three-coin probabilities.
- Physical-coin entry, undo, editable question, and session draft recovery.
- All 64 hexagrams in King Wen order, with original English and Simplified Chinese reflections.
- Primary, relating, and nuclear hexagram calculations with a visible audit table.
- Searchable 64-hexagram library.
- Local journal with notes, actions, revisit dates, outcomes, and search/filtering.
- JSON backup/export and validated, non-destructive import.
- Text downloads and anonymous share links containing only six line values.
- Responsive layout, keyboard focus states, reduced-motion support, and semantic forms.
- Offline caching after the first successful load in supported browsers.
- Self-hosted fonts; no application analytics, ads, or third-party runtime requests.

## Run locally

Requires Node.js 20 or newer. **There is nothing to install.**

```sh
git clone https://github.com/Jameslovecs/sixfold.git
cd sixfold
npm run dev
```

Open `http://localhost:4173`. If the port is already in use:

```sh
PORT=4187 npm run dev
```

The development server binds only to localhost. Serve through HTTP rather than opening `index.html` directly: the application uses ES modules and a service worker.

## Test

```sh
npm test
npm run check
```

The suite checks all 4,096 possible casts, independent known transformations, all 64 identities, exact coin probabilities, invalid inputs, private share-link encoding, backup round trips, duplicate merges, corrupt data, storage failure, and offline asset completeness. GitHub Actions runs these checks on pushes and pull requests.

Localization tests also verify all 64 Chinese entries, translation parameters, language preference persistence/failure handling, bilingual search, localized text exports, and unchanged user notes and legacy backups.

See [QA.md](QA.md) for the manual browser checks and verification limits.

## Deploy

The entire application is the **`dist/` directory**. There is no build command or backend. Host those files on any HTTPS static host (including GitHub Pages). Hash-based routes work without rewrite rules and relative asset paths support a subdirectory deployment.

The current production deployment uses Sites. `.openai/hosting.json` identifies that existing Site and its `dist` static directory. To update that deployment, use the Sites plugin with the existing project ID, push the exact source version through its source workflow, package `dist`, and save/deploy the version. Do not create a new Site for updates.

For a different host, no Sites manifest or credential is needed. Update the absolute Open Graph URLs in `dist/index.html` and the app URL in `dist/app.js`. Increment the cache version in `dist/sw.js` when changing the offline asset list. HTTPS is required for secure-context browser features in production.

### Optional GitHub Pages hosting

For a public GitHub repository, enable Pages from the repository settings and choose GitHub Actions. Use the standard `actions/upload-pages-artifact` and `actions/deploy-pages` workflow with `path: dist`. The current repository includes validation CI only, so creating a fork does not automatically publish a new site.

## Method and scope

Sixfold is an approachable **six-line I Ching product inspired by Liu Yao**, not a full professional Na Jia / Wen Wang Gua calculator.

- Heads = 3, tails = 2. Coin-face conventions vary; choose one before casting.
- Values 6 and 9 are changing yin/yang; 7 and 8 are steady yang/yin.
- The first toss is the bottom line.
- Only changing lines flip. A cast with no changing lines has no separate relating hexagram.
- The nuclear hexagram uses line positions 2–3–4 / 3–4–5.
- Reflections are original, deterministic editorial content. They are neither live AI predictions nor translations of classical judgments or line texts.
- Changing-line prompts are about **position**, not individual classical hexagram line texts.

References: [King Wen lookup table](https://en.wikipedia.org/wiki/Hexagram_(I_Ching)#Lookup_table), [Chinese Text Project](https://ctext.org/book-of-changes), and [Hilary Barrett’s coin-casting guide](https://people.willamette.edu/~rloftus/Asia%20201/AS%20201%203CoinCasting.pdf) (which uses the alternative heads/tails convention).

**Not included:** calendrical pillars, Na Jia, Six Relatives, Six Spirits, auspicious timing, AI chat, account/cloud sync, notifications, payment/subscription infrastructure, or professional diviner bookings. These are future product choices, not hidden or inactive controls in this release.

## Data and privacy

Saved journal entries use `localStorage['sixfold.journal.v1']`; the current draft uses `sessionStorage['sixfold.draft.v1']`. The language preference is stored separately in `localStorage['sixfold.language.v1']`, with English as the default. If preference storage is blocked, switching still works for the current visit. Language changes do not alter the journal schema or translate user input. JSON backups remain compatible across languages. Optional `context` fields store refinement choices in the existing v1 format; older entries without them remain valid. Questions and saved notes are never rewritten automatically. No reading content is sent to an application server. The hosting provider can still process ordinary web-request metadata. Local data is **not encrypted** and is accessible to anyone using that browser profile. Clearing browser data or using another browser may lose access; export backups regularly.

Imports are capped at 10 MB and 1,000 entries, validated before writing, and merged by identifier. Existing local entries win conflicts. Corrupt saved data is not silently overwritten; the privacy screen offers raw recovery download and an explicit reset. Share links carry only line values. Exported files include private questions and notes.

There are **no secrets** or environment variables required. Never add credentials, user journal exports, or real user questions to this repository.

## Architecture

```text
dist/
  index.html          Semantic shell and metadata
  styles.css          Responsive design and motion preferences
  app.js              Routing, views, input handling, journal UI
  engine.js           Pure casting and transformation functions
  data.js             Trigrams, King Wen mapping, 64 original reflections
  data-zh.js          Chinese hexagram reflections, topics and line prompts
  messages-zh.js      Chinese UI message catalog, keyed by English source text
  i18n.js             Language preference, explicit translations, localized views
  reading-export.js   Localized plain-text export; user content stays verbatim
  context.js          Bilingual scenario recognition and validated context
  guidance.js         Stage/role-specific practical plans and source notes
  guidance-view.js    Refinement form, reading panels, and plan export
  timeframe.js        Fixed calendar windows and bounded bilingual recognition
  outlook.js          Conditional assessments, reasons, and savings arithmetic
  outlook-view.js     Time scope controls, assessment panel, and text export
  wealth-guidance.js  Income/savings questions and practical next steps
  brief.js            Plain-language answer, reason, and one next step
  hex-lenses.js       64 original bilingual symbolic lenses
  storage.js          Validation, backups, merge, storage persistence
  sw.js               Offline app-shell caching
  assets/             Local fonts, licenses, icons, social image
scripts/serve.mjs      Dependency-free local HTTP server
scripts/check.mjs      Syntax checks for every browser JavaScript module
tests/                Node built-in test runner suites
```

## Cost and ownership

The app runs in the visitor’s browser and makes no paid API calls. No payment service, paid tier, custom-domain purchase, or billing integration was enabled for this release. The source is public under **Jameslovecs**. Future hosting or feature changes should be checked against the provider’s current plan before enabling anything paid.

## License

MIT for code, original prose, and original artwork. DM Sans and Lora are distributed under the SIL Open Font License; notices are in `dist/assets/`. Historical hexagram structure and names are factual/traditional material.
