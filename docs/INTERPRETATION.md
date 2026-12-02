# Question-led interpretation

Research reviewed: **2026-12-02**. This release uses curated local content. It does not fetch the web or call an AI model for each question. No payment, API key, or additional data transmission is required.

## What changed

Previously, a question such as “How to get offer from OAI?” displayed the same generic hexagram reflection as any other question. The input is now used to recognize a supported situation. The user can correct this guess and supply a target, stage, role, and constraint. The answer leads with the practical decision, three actions with observable completion criteria, a relevant pitfall, and a progress checkpoint. The traditional symbols are presented separately as an editorial lens on those actions.

For this example, the app recognizes a job application even when the topic is “Personal growth.” It explicitly identifies OAI as an assumed abbreviation for OpenAI, leaves unknown roles/stages unknown, and starts with matching a real vacancy to evidence. Selecting “Interview scheduled” and “Product” changes the plan to interview format, a product case, and spoken reasoning. Selecting “Waiting after interviews” changes it to a measured follow-up and keeping alternatives moving.

The same cast does not make an employer more or less likely to hire someone. The practical plan is driven by the question and confirmed context; the cast changes the symbolic application. Hexagram 16 to 31 changes lines 3 and 5 in bottom-to-top order. No generic position prompt is presented as those individual classical line texts.

## Sources and how they are used

- [OpenAI interview guide](https://openai.com/interview-guide/): official process overview, role-dependent assessments, reasoning and communication, and interview-specific tool rules. Used only for OpenAI-specific source notes; exact timelines, open vacancies, pay, and hiring probabilities are not inferred or hardcoded. Example work artifacts, three-item checklists, and practice schedules are our editorial suggestions, not OpenAI requirements.
- [Y Combinator: user interview recap](https://www.ycombinator.com/blog/startup-school-week-1-recap-kevin-hale-and-eric-migicovsky/): learn about users’ actual experiences and workarounds instead of seeking hypothetical approval.
- [Y Combinator: planning an MVP](https://www.ycombinator.com/library/6f-how-to-plan-an-mvp): use a small functional version to learn from real usage. Our sample sizes and seven-day plan are small test suggestions, not proof of product-market fit or universal success thresholds.
- [Harvard career services: evaluating offers](https://careerservices.fas.harvard.edu/resources/harvard-college-evaluating-and-negotiating-job-and-internship-offers/): clarify written conditions and compare opportunities with personal priorities.
- [Gottman Institute: softening start-up](https://www.gottman.com/blog/softening-startup/): discuss specific behavior, feelings, and a workable request without attacking character. Example messages are original. Explicit no-contact boundaries take precedence over a symbolic interpretation.
- [The Learning Scientists: retrieval practice](https://www.learningscientists.org/blog/2016/6/23-1): independent recall, checking errors, and later practice. Our timing and exercise examples are editorial suggestions.
- [Chinese Text Project: Book of Changes](https://ctext.org/book-of-changes), [original 豫 text](https://zh.wikisource.org/wiki/周易/豫), and [original 咸 text](https://zh.wikisource.org/wiki/周易/咸): historical grounding for the symbolic vocabulary. No copyrighted modern translation is reproduced.
- [增刪卜易](https://zh.wikisource.org/zh/增刪卜易): illustrates the additional traditional layers of question categories, 用神, 世应, 日辰, 月将, and 动变. This app does not implement those layers and must not claim complete Na Jia divination.

## Boundaries and maintenance

- Routing uses explicit local patterns, not general semantic understanding. Unknown or ambiguous facts must remain unknown. The form is the authoritative correction mechanism.
- No invented probabilities, dates of future events, hidden feelings, recruiter decisions, or guarantees. For specialist medical, legal, or financial topics, the answer helps organize facts for qualified guidance rather than pretending a cast can decide them.
- Date labels on the action plan are suggested work schedules, not predictions. Employer instructions and actual deadlines take precedence.
- Original questions, notes, and manually chosen actions stay intact. Using a plan asks before replacing an existing action. Share links contain only the cast, never the context or plan.
- Context is an optional normalized field in the existing v1 journal schema. Existing backups are accepted unchanged. Exported readings include the current guidance and sources; saved custom actions remain the user’s text.
- Curated advice may evolve with releases. The latest explanation is recomputed when reopening a reading, while the original cast and saved text are retained. Save a text download for a fixed snapshot.
- When extending coverage, add bilingual examples, negation cases, unknown-stage cases, data round trips, and tests proving that stage/role changes materially alter the answer. Keep source notes dated and distinguish authored advice from claims supported by sources.
