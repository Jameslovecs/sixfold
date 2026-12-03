# Cast-based symbolic interpretation

Research reviewed: **2026-12-03**. Version **1.5.0** uses original bilingual content stored in the app. It does not fetch the web or call an AI model for each question. No payment, API key, or additional personal information is required.

## Reading method

The first card contains a short answer, a reason drawn from the cast, and one symbolic suggestion. The question helps select the subject vocabulary: money, work, relationships, a project, study, a choice, or a general situation. A blank or unrecognized question still receives a complete reading. The selected topic is only a fallback for the subject; it does not determine the cast's tendency.

1. The **primary hexagram** supplies the starting theme. Each of the 64 hexagrams has an original English and Chinese summary.
2. **Moving lines** identify the points of change, numbered from the bottom. Every moving position is included. Six moving lines are not reduced to one arbitrarily dominant line.
3. The **relating hexagram**, when present, supplies a further emphasis and can change the short conclusion and suggestion. An unchanging cast stays with the primary theme.

For composition, the profiles use six editorial themes: movement, gradual growth, waiting, uncertainty, repair, and mutual response. These categories are a modern writing framework, not a classical formula, score, probability, or claim to professional divination accuracy. Different hexagrams within a theme retain their own named reason and symbolic meaning.

The result may describe a situation as unclear or unsettled. It never treats missing income, a job profile, or other undisclosed facts as a reason to withhold a reading. The editor offers only the question and time period. Legacy financial or profile inputs do not affect the interpretation.

## Moving-line wording

Most notes are **modern interpretations of a line's position**, explicitly labeled that way. A positional note is not presented as the particular hexagram's classical line text.

Two reviewed exceptions are included for Enthusiasm (16):

- Line 3: an original paraphrase emphasizing hesitation and delay.
- Line 5: an original paraphrase emphasizing continuing constraint with the central foundation remaining. The historical illness imagery is not used to diagnose a visitor.

These carry a different label from generic position notes. In the screenshot fixture `[8,8,6,7,6,8]`, the primary hexagram is Enthusiasm (16), the moving positions are 3 and 5, and the relating hexagram is Influence (31). The explanation uses **Enthusiasm's** third and fifth lines; it does not substitute Influence's line texts. Its concise Chinese reason is:

> 豫卦有发动之意，三、五爻又带迟疑与牵制；变咸，重在相互回应。

## Primary sources and editorial use

- [Chinese Text Project: Book of Changes](https://ctext.org/book-of-changes): historical reference for hexagram names and traditional material. The app's 64 short profiles are original summaries, not a complete translation of this source.
- [Book of Changes: 豫](https://zh.wikisource.org/wiki/周易/豫): reviewed for the third- and fifth-line paraphrases above and the theme of initiating movement.
- [Book of Changes: 咸](https://zh.wikisource.org/wiki/周易/咸): reviewed for receptivity and mutual response. This does not establish another person's actual feelings or willingness.
- [Book of Changes: 損](https://zh.wikisource.org/wiki/周易/損): reviewed to avoid equating decrease with inevitable financial loss. The money reading emphasizes reducing burdens and preserving what matters.
- [Book of Changes: 益](https://zh.wikisource.org/wiki/周易/益): reviewed for increase, benefit, and the limits of excessive seeking. The reading does not promise a windfall or investment return.

The explanation links to the general historical source and the specific reviewed page when relevant. Generic position notes remain labeled as original editorial content. No per-question live research is claimed.

## Time scope

A selected window takes priority over the question. Otherwise bounded English/Chinese rules recognize future durations and ISO deadlines; ambiguous or missing durations use a visibly provisional three months. Relative dates start at the original cast's UTC day and never move forward when a reading is reopened. The header, window, and exports use UTC consistently. Month additions clamp to the last valid day, expired windows are labeled, and a custom end date must be real and on or after the cast date.

The window is **the period the visitor is asking about**, not an event date calculated from the cast. Moving line 3 does not mean three months. Review checkpoints are also editorial: halfway through a window of up to seven days, seven days into a window of up to 31 days, otherwise 30 days in. They always stay within the selected window.

## Data and compatibility

Generated interpretations are recomputed with the current release, including when opening an old journal entry. Original questions, notes, chosen actions, outcomes, cast values, and dates remain intact. Previously stored profile and savings fields remain in compatible backups but are no longer collected or consulted. Saving a new suggested action still asks before replacing an existing personal action.

Text downloads include the short interpretation, dates, source links, and original journal text. Anonymous share links contain only six line values, so they do not transmit the question, selected period, or notes. All interpretation runs in the browser.

## Scope and limitations

This is a six-line I Ching product inspired by Liu Yao. It does not implement full Na Jia, calendrical strength, Six Relatives, Six Spirits, or traditional event-timing calculations. There are no factual predictions of hiring, wealth, illness, legal outcomes, or another person's thoughts. An explicitly stated no-contact boundary takes priority over a symbolic suggestion to communicate. Sensitive questions retain symbolic language and do not turn the cast into a diagnosis, investment instruction, or legal determination.

The release replaces the earlier practical-plan and savings-calculator engines. Historical QA sections describe those older releases; they are not the current interpretation method.
