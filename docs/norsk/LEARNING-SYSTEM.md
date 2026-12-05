# Norsk: how the learning system is built

This document describes the Norwegian tutor at `/play/norsk`, so that a reviewer (a person or an LLM) can judge **what** the learner is being taught and **how**, and suggest improvements. Everything below describes the code as it is; the inventory in section 7 is generated from the content files, not written by hand.

## 1. The learner and the goal

- An American adult with Norwegian family. Speaks basic, English-influenced ("American") Norwegian.
- Self-reported weak spots: building sentences and grammar (word order, *ikke*, adjective endings, *de/det/dette*, *-en/-et* endings, prepositions, *tenker/synes/tror*, *vil/skal/blir*), more complex vocabulary, and anything beyond basic conversation.
- Goals, in order: (1) hold real conversations with family about everyday things (weather, TV, daily life, the people in their life), then complex and slangy conversation; (2) business Norwegian; (3) pass the Bergen test (*Bergenstesten*) at a high level; (4) eventually, academic and legal Norwegian writing (Norwegian law school).
- Uses the app on a laptop (large screen) and a phone; practises in short sessions.

## 2. The parts of the app

### The simple view (what opens first)

A visitor sees the **simple view** unless they chose otherwise (saved in `norsk:ui`; `?ui=full` or `?ui=simple` in the URL overrides it). It is built for someone who is not good at learning languages:

- **Home**: one big card, "Lesson N · title · ▶ Start", for the next daily lesson; under it three tiles: **Practise old words** (spaced review of what is due), **Talk with your tutor** (the conversation game in the last finished lesson's scene) and **Check-up**. No stats, no tabs. A link at the bottom, "Show everything", switches to the full view below; the full view has "← Simple view" to come back.
- **Look**: soft Nordic colours (sky, mint and sand on white glass, navy buttons; `SOFT_BG`/`GLASS` in `components/norsk/simple.tsx`). On a wide screen an outline sits beside the content: on Home "This week" (a progress ring and the week's lessons with ticks, locks and minutes), in a lesson the lesson's steps the same way. On a phone the outline is hidden and small step dots show instead.
- **A lesson**, one thing per screen, in five numbered steps: **Listen** (the day's scene one line at a time, read aloud, as a growing chat with speaker chips) → **Words** (six of the day's nouns, the ones heard in the scene first, in the "the" form with a picture; tap to hear) → **Practise** (the day's drills, no typing: pick, or build the sentence by **dragging words into boxes**, at most 8, a miss comes back once, no grammar labels) → **Your turn** (see below) → **Talk** (optional: "Want to try a short chat?" opens the conversation game, missions shown without "frame A/B" jargon). Finishing does what the full Today step does: the day is completed, its phrases go into review, the next lesson opens, and the hour's lesson block is ticked.
- **Drag and drop** (`components/norsk/word-slots.tsx`, `slots.ts`): one empty box per word of the answer; drag a word from the bank into a box (it is inserted there), drag a placed word to another box to move it, or drag it out to remove it. Tapping still works (tap a word to put it in the next box, tap a placed word to take it out). Pointer events, so it works with a finger as well as a mouse.
- **Your turn** (`components/norsk/dialogue.ts`): the scene again, but now you are "Du". It shows the situation ("You're buying a warm jacket…; you answer N times"), the other person's line (read aloud), and asks "What do you say?", once for each of your lines in the scene, with the conversation building up above. How you answer grows with the course: **week 1 pick** (three of the scene's own lines to choose from; the English is hidden behind "Show a hint"), **week 2 build** (drag your line together from its words, with the English as the cue), **week 3 on write** (type it from the English cue; æ, ø and å typed as ae, o/oe and a/aa count as right, one small slip per five words is "close", and a missing or extra *ikke* is never close).
- **Check-up** (`components/norsk/checkup.ts`, `checkup-view.tsx`): 18 multiple-choice questions, 3 from each of six areas: Word order (v2, ikke), Verbs (generated gap sentences: the right form for now / yesterday / have done), I/me he/him (pron-subj-obj), "A" and "the" (noun-forms, double-def), Describing words (adj-agree, adj-vs-adv), Place words (prep-place). Areas with two rules get questions from both; no area twice in a row. Results: the score, a bar per area (weakest first), and for each area under 2 of 3, "What you're struggling with": what the area is, which verbs were missed, the open lessons that practise it most (by the number of drills tagged with its rules, or for verbs the lessons that use the missed verbs) plus the next locked one, and "Practise 8 more now" (fresh questions from that area). Missed rules are flagged for Rules review the same way tutor corrections are. Results are kept (`norsk:checkup`, last 20) and the next check-up shows "last time". Also reachable from the full view's 🩺 button.

### The full view

| Tab | What it does | Main files |
|---|---|---|
| **I dag · Today** (opens first) | One daily lesson (~15 min) built around a real family situation, in steps: a short **scene** (dialogue) → 3–5 sentence **frames** (drawn with the sentence-map slots, including O = object and M = modal) → 8–10 **verbs** with all forms → 20 **nouns** with gender and all four forms → 15 **build** drills (pick / build from tiles / type) → **talk** (an AI role-play limited to the day's words and frames) → done. Each drill is tagged with rule IDs; a miss counts against that rule and makes it due in Rules review. A finished day adds its lines, frame examples and nouns to Review and unlocks the next day. Days 1–112 exist (all 16 weeks; weeks 4–16 were written and then proofread week by week by a separate reviewer pass, which also checked the Bergen test claims against Folkeuniversitetet's published description); all are marked "not yet reviewed by a native speaker". At the top of Today, **Dagens time · Today's hour** lays out a 60-minute session from the 16-week plan (`content/norsk/plan.json`): spaced review, the day's lesson, rule drills, the role-play, reading aloud, and, in later phases, writing and oral tasks for the Bergen test. It logs the blocks done, the streak and total time (`components/norsk/plan.ts`). | `content/norsk/days/day-NN.json`, `components/norsk/days.ts`, `components/norsk/day-data.ts`, `components/norsk/today.tsx` |
| **Samtale · Talk: Samtalespill** (the conversation game) | Each day's scene as a game: talk back and forth with the tutor (typing or the mic), corrections inline every turn. Points per sentence (10 clean, +5 per clean sentence in a row up to +20; 3 with one correction), 50 per mission completed (the day's talk goals, judged by the tutor and returned as `goals_met`), 100 for finishing them all; ends when all missions are done or after 12 turns, with 1–3 stars and mistakes grouped by rule. Used in each day's Talk step and in the Talk tab (scenes open as their days unlock; best score per scene saved). The server builds the missions from the day file. Free conversation is still there as "Fri samtale". | `components/norsk/game.ts`, `components/norsk/talk-game.tsx`, `app/api/norsk/tutor/route.ts` |
| **Regler · Rules** | Grammar as decision trees. Six Tier 1 rules, each a short set of yes/no questions, a guided walk through an example, and 20–30 drills. A wrong pick shows the exact step in the tree where the learner went off. Mastery tracked per rule; the next rule opens at 85% across two different days. | `content/norsk/rules.json`, `content/norsk/drills/*.json`, `components/norsk/rules.ts`, `components/norsk/rule-gym.tsx` |
| **Kurs · Course** | 9 stages of units and lessons (grammar → conjugations → sentence structure → sayings → conversation → complex conversation & slang → business → Northern Norwegian → Bergen test). Each unit has a "read first" primer (grammar notes + word list); each lesson opens with a briefing (2–3+ points and examples) before the exercises. | `components/norsk/content.ts`, `components/norsk/engine.ts`, `components/norsk-tutor.tsx` |
| **Verb · Verbs** | Every verb written out by conjugation group (‑et, ‑te, ‑de, ‑dde, two sets of irregulars, modals), the rule for each group, a forms drill, and a "goes with" section: the nouns each verb usually takes and phrases you hear. | `components/norsk/verbs.ts`, `components/norsk/verb-gym.tsx` |
| **Repetisjon · Review** | Spaced repetition of every phrase card the learner has met in the course. | `engine.ts` (Leitner boxes) |
| **Samtale · Talk** | Conversation with an AI tutor in role-play scenarios (family dinner, weather, TV, a cousin, work, Bergen test oral and essay practice, Northern Norwegian…). Corrects mistakes each turn and tags each correction with a grammar rule, which feeds the Rules review. Behind a passcode. | `components/norsk/tutor-chat.tsx`, `components/norsk/tutor-shared.ts`, `app/api/norsk/tutor/route.ts` |
| **Parlør · Phrasebook** | Searchable list of every phrase, with a slang filter. | `norsk-tutor.tsx` |

Audio is the browser's built-in text-to-speech (Norwegian voice when the device has one) and the browser's speech recognition (Chrome) for speaking exercises.

## 3. Content as data

### Grammar rules (`content/norsk/rules.json`)

Each rule is a tree. Nodes ask a question; branches lead to another node or to a leaf (the form to use).

```json
{
  "id": "adj-vs-adv", "tier": 1, "order": 6,
  "title": "god or godt? Adjective vs adverb",
  "decide": "er/blir/se ut/virke/føle seg → match the noun (Kaffen er god, Huset ser nytt ut). smake/lukte + godt/vondt, and action verbs (går, synger) → -t (Kaffen smaker godt).",
  "start": "er_blir",
  "nodes": {
    "er_blir": { "q": "Is the verb er or blir (var, ble, har vært), or a linking verb like se ut, virke, føle seg?",
                 "branches": [ { "label": "Yes", "value": "yes", "to": "noun" },
                               { "label": "No, another verb", "value": "no", "to": "how" } ] },
    "how":     { "q": "Does the word describe how the action happens (how it tastes, sounds, goes)?",
                 "branches": [ { "label": "Yes", "value": "yes", "to": "leaf:adv" }, … ] }
  },
  "leaves": { "adv": { "label": "Another verb, describing how → -t form (an adverb)", "example": "Kaffen smaker godt." } }
}
```

### Drills (`content/norsk/drills/<rule-id>.json`)

Every drill is tagged with the rule(s) it tests and stores the path to the right answer, plus the path each wrong option implies:

```json
{
  "id": "adj-vs-adv-004", "rule_ids": ["adj-vs-adv"], "tier": 1,
  "prompt": "Kaffen smaker ___.", "en": "The coffee tastes good.",
  "options": ["god", "godt", "gode"], "answer": "godt",
  "tree_path": ["er_blir:no", "how:yes"],
  "wrong_paths": { "god": ["er_blir:yes", "noun:en"] },
  "wrong_notes": { "gode": "There's no plural noun here, and smaker isn't er or blir → -t." },
  "notes": { "er_blir": "smaker isn't er or blir" }
}
```

Comparing `tree_path` with the wrong option's path gives the first step that differs. That step is highlighted in the walk-back ("✗ You went: Yes. ✓ No, another verb (smaker isn't er or blir)"). A validator (`validate()` in `rules.ts`) checks that every path is a real walk through its tree, every wrong option is explained, and every answer is one of the options. Drills can be generated in bulk without touching app logic, as long as they pass the validator.

### Daily lessons (`content/norsk/days/day-NN.json`)

One file per day: `scenario` (setting + dialogue lines; scenes grow with the course, `sceneLines(week)`: 6–8 lines in weeks 1–3, 8–10 in week 4, 10–14 in weeks 5–8, 12–16 in weeks 9–12, 12–18 after; a "Du" line may list `alt` wordings that Your turn accepts), `frames` (id, name, pattern, sentence `map`, example, `rule_ids`), `verbs` (infinitive + frames + example; the forms come from `verbs.ts`, never duplicated), `nouns` (gender en/ei/et; ei-words also carry `alt_gender: "en"` and `def_alt`; indef, def, plural, plural_def, and a `good` sentence showing adjective agreement), `drills` (`pick` with `wrong_notes` for every wrong option; `build` with tiles, answer and accepted `alt` orders; `type` with `alt` answers and an optional `cue`), `talk` (role, opening line, goals) and `reviewed`. `validateDay()` checks all of this, including that every build answer can be made from its tiles, every verb exists in `verbs.ts`, every rule ID exists (or is `noun-forms`, tracked without a tree), and every frame map parses. The tutor's role-play for a day is built on the server from the day file (`dayScenario()`), so the browser only sends the day's ID.

### Course content (`components/norsk/content.ts`)

TypeScript data: `Unit { id, stage, title, en, blurb, requires?, primer?, lessons }`, `Lesson { id, title, en, tip, cards }`, `Card { no, en, alt?, note?, level?, std?, map?, cue?, cueEn? }`.
- `alt`: other accepted answers (e.g. *-a* vs *-en* forms).
- `cue`/`cueEn`: what the other person says. These are dialogue cards, practised as replies.
- `map`: a sentence structure, e.g. `[X:I dag] [V:går] [S:jeg] [R:på jobb]`. It's drawn as coloured slots with V2 numbering.
- `level`: slang/register.
- `std`: the Bokmål version of a dialect line.
- `requires`: units that must be finished first (Northern Norwegian is locked until the basics are done).

### Verbs (`components/norsk/verbs.ts`)

`Verb { inf, pres, past, perf, en, alt?, with: {no, en}[], heard: {no, en}[], state?, frames? }`. Tests check that each verb's forms follow the rule its group teaches (e.g. every ‑te verb has past = stem + ‑te and perfect = stem + ‑t) and compare the irregulars with a standard verb list.

## 4. How practice works

**Course lessons** (`lessonSteps` in `engine.ts`):
- Cards are introduced in groups of three. Each new card is shown with its translation, a note, a picture strip (every word with an icon, meaning and job: who / doing / what / where / when) and, where present, its sentence map.
- A lesson asks **at most 25 questions**. Every card is produced once (type it, or build it from tiles), and dialogue cards are answered as replies. The rest of the budget goes to recognition (pick the Norwegian), listening, and, when speaking is on, a spoken check on about a third of the cards first.
- A missed question comes back once at the end.

**Speaking:**
- Takes keep listening through pauses and end 2.5 s after the learner stops, or when they tap Done.
- Grading is fuzzy (`spokenScore`) and accepts every listed alternative. Right words in the wrong order are flagged with a word-order hint.

**Review (phrases):**
- Leitner boxes with intervals of 0, 1, 3, 7, 16, 35 and 90 days. Right moves a card up a box; wrong sends it back to the start.
- Sessions take 12 due cards, with at most 25 questions.

**Rules** (`rules.ts`):
- Drill sessions are 25 drills from one rule, or a mixed review across due rules (rules flagged by the tutor first, then the weakest).
- Per rule, the app stores:
  - the last 30 answers;
  - the days on which a session scored ≥ 85%;
  - a review box (intervals of 0, 1, 3, 7, 16 and 35 days, moving up at most once a day; below 70% drops a box);
  - misses reported by the tutor.
- *Mastered* means at least 20 answers, ≥ 85% of the recent ones right, and passing sessions on two different days. Mastering a rule opens the next.
- A tutor correction tagged with a rule counts as a miss and makes that rule due immediately.

**Verbs:**
- A forms drill gives every verb a gap sentence, where *i dag / i går / har / skal* (or *nå / før / lenge* for state verbs) signals the form, and a typed past. The rest of the 25 questions are typed perfect and present forms.
- A phrases drill asks the learner to type the verb + noun phrases, and to pick the meaning of things people say.

**Talk:**
- Each turn returns structured JSON: the reply and its translation, at most 2 corrections (6 in essay mode) with `category` and `rule_id`, and a suggestion only when the learner is stuck.
- The system prompt tells the tutor the learner's stage and weak spots, to recast mistakes naturally, to push past yes/no answers, and to put word order and *ikke* first.

All progress is stored in the browser (`localStorage`: `norsk:v1`, `norsk:rules`, `norsk:verbs`). Nothing is synced between devices.

## 5. How correctness is checked

- **Engine tests** (Node), millions of generated checks: lesson budgets, SRS invariants, spoken grading, word-order slips, sentence-map parsing. Plus the verb tests (forms match group rules) and the rule tests (content validator, tree divergence on hand-checked examples, mastery and unlock invariants over 3,000 random histories).
- **Browser tests** (Playwright against the dev server) for:
  - every flow: lessons with deliberate mistakes, the review schedule, speaking with a simulated recognizer, locked units, primers;
  - the tutor, against a fake API;
  - the verb drills and the rule drills, including the walk-back step;
  - tutor corrections → rule review;
  - every screen fitting a 375 px phone.
- **Norwegian content** has been reviewed by independent AI reviewers prompted as native Bokmål speakers and teachers, and their corrections were applied. **No human native speaker has reviewed it yet.**

## 5b. The 16-week plan

`content/norsk/plan.json` is the roadmap for about an hour a day over four months, in four phases: family basics (weeks 1–4), confident conversation (5–8), work Norwegian (9–12, including explaining a GTM and automation job, meetings and writing) and Bergen test preparation (13–16: argumentative writing with connectors, a 3–5 minute presentation with follow-up questions, timed mock sections). Each week lists its seven day topics and the grammar rules it focuses on; `newRules` names decision trees still to be written (at-clauses, tenker/synes/tror, place prepositions, modal particles, vil/skal/blir, polite opinions, formal register, connectors). All 16 weeks are `ready` (have day files); a week marked `outline` would have topics only. `validatePlan()` checks that every phase's hour adds up to 60 minutes and that each ready week's day titles match its day files.

## 6. Known gaps and open questions

1. **Course cards are only starting to be tagged with rules.** `Card.rule_ids` exists, and a first-try miss on a tagged card counts against its rules (like a tutor correction). So far only the "Hos, til & hjemme" lesson and one card in "Little place & time words" are tagged (`prep-place`); the other ~870 course cards still need tags.
2. **Rule drills are recognition only** (pick among options). There is no typed or spoken production per rule yet.
0. **No day has had a native speaker's check.** All 112 days were machine-written and machine-proofread; the reviewers' "debatable, left alone" notes (register, slightly stiff alts) are the first things a native speaker should look at.
3. **Only Tier 1 (eight rules, including place prepositions and noun forms) is built as decision trees.** The place-preposition rule (`prep-place`: hos/til, hjemme/hjem, på, i/til) has a reference list of på- and i-places (`content/norsk/prep-places.json`) shown from its på-place question. Candidates for more trees:
   - *en/ei/et* gender;
   - *de/det/dette*, *den/det*;
   - *min bil* / *bilen min*;
   - *sin/hans*;
   - *på/i/til* prepositions;
   - *vil/skal/blir*;
   - *tenker/synes/tror*;
   - *-et/-te* past tense;
   - *at* clauses.
   Most of these exist as course lessons, not as trees.
4. **Tiers 2–4 from the plan are partly there.** Conversation topics, slang, business, Northern Norwegian and the Bergen test exist as course stages and tutor scenarios. Not built yet:
   - scripted scenes that route mistakes back to rules;
   - modal particles (*jo, da, vel, altså*) as a unit;
   - reduced speech;
   - dialect audio;
   - texting register;
   - timed mock tests with a real clock (weeks 13–16 practise the formats, but nothing times you);
   - presentation practice graded on length and structure (weeks 12 and 15 cover it as scenes and role-plays).
5. **Audio is device text-to-speech.** There's no real-speaker audio, no pitch accent work, and dialects are text only.
6. **Progress lives in one browser,** so laptop and phone don't share it.
7. **Mastery gating is strict** (two separate days per rule). It may be too slow for rules the learner already knows; there is no test-out.

## 7. Inventory (generated from the content)

Totals: 19 units, 94 lessons, 885 phrase cards (81 dialogue cards with a cue, 73 with a sentence map); 117 verbs in 9 groups; 8 grammar rules with 202 drills; 13 tutor scenarios.

**Stage 1 · Grammar**

- 🧱 **Grunnmuren** (The foundations): Who's who: I, you, we, they (16); Nouns: a, the & plurals (9); When nouns take 'the' (-en) (10); Adjectives that agree (10); It, they, this, that (11); When a sentence needs 'det' (11); When does a word end in -et? (10)
- 🔤 **En, ei, et, ett** (A, an & one: the four little words): En-words (masculine) (8); Ei-words (feminine) (8); Et-words (neuter) (8); Ett: the number one (8); Den vs det (10); This, that, these, those (12); Små vs liten (11); Gender through the whole sentence (10); En or et? Good bets (11)
**Stage 2 · Conjugations**

- 🔁 **Verbbøying** (Verb conjugations): Pronouns & verbs (11); Present tense & commands (9); Regular verbs: four groups (9); Irregular verbs (11); Talking about the past (9); Talking about the future (8); Vil vs skal vs blir (11); Can, want, shall, must (9)
**Stage 3 · Sentence structure**

- 🏗️ **Setningsbygging** (Building sentences): Sentence ladder 1: simple sentences (9); The verb comes second (9); Where 'not' goes (7); Little place & time words (13); At someone's place, going there, and home (12); My, your & 'sin' (9); My car: min bil or bilen min? (11); Linking ideas (10)
- ❓ **Å stille spørsmål** (Asking questions): Asking questions (10); Asking family (8); Asking at work (8); Questions inside sentences (7); Asking out and about (8); Tag questions (6)
**Stage 4 · Sayings**

- 💬 **Vanlige uttrykk** (Common sayings): Everyday courtesy (10); Say it like a Norwegian (7); False friends (10); Four ways to say 'think' (11); Synes vs tror vs har lyst (11); Sayings everyone knows (9)
**Stage 5 · Conversation**

- 🗨️ **Samtalen** (Conversation kit): Keep the conversation going (10); Reactions (13); Answer, then ask back (8)
- ☀️ **Været** (The weather): The weather (7); Weather small talk (9); Weather, in longer sentences (10)
- 👨‍👩‍👧‍👦 **Familien** (Talking with family): Close family (12); Extended family & in-laws (14); Arriving at the family's (8); Around the dinner table (10); Catching up (10); Love you, family (8)
- 🏔️ **Hverdagsprat** (Everyday conversation): Small talk (7); Cabin & outdoors (9); Climbing (11)
- 🏠 **Hverdagen** (Everyday life): My day (10); How was your day? (8); Everyday life, in longer sentences (9)
- 📺 **TV, serier og film** (TV, series & film): What are you watching? (10); Chatting about shows (8); Opinions on film & TV (10)
- 👥 **Folk i livet mitt** (People in my life): Who's that? (10); Chatting about people (8); People, in longer sentences (10)
**Stage 6 · Complex conversation**

- 🧠 **Dypere samtaler** (Deeper conversation): Linking words for longer speech (10); Sentence ladder 2: long sentences (9); Opinions & discussion (9); Tell a story (7); What if: wishes & hypotheticals (8); Feelings (9)
- 📚 **Større ordforråd** (Richer vocabulary): Richer vocabulary: ideas (10); Richer vocabulary: verbs (10); News & society at the table (10)
- 🗣️ **Slang og småord** (Slang conversation): Everyday slang (12); The little words (12); Hanging out with your cousins (8); Oslo street talk (10); Swear words (know your audience) (9)
**Stage 7 · Business**

- 💼 **Norsk på jobben** (Business Norwegian): Meetings (10); Sales & customers (9); Conversations at work (8); Email & talking about work (8)
**Stage 8 · Northern Norwegian**

- 🌌 **Nordnorsk** (Northern Norwegian), locked until: grunnmur, kjonn-u, boying, setninger, uttrykk: Pronouns & question words (9); Verbs & sounds (8); Northern expressions & life (7)
**Stage 9 · Bergen test**

- 🎓 **Bergenstesten** (Bergen test prep): Writing: essay structure (9); Summary: retelling a text (7); Oral: presenting yourself & a picture (7); Oral: your opinion on a statement (8); Grammar traps on the test (8)

**Verb groups**

- Gruppe 1: -et: snakke, jobbe, vaske, klatre, handle, huske, vente, åpne, savne, lage, bade, hente, regne, våkne
- Gruppe 1: -et (flere): dusje, slutte, gifte, flytte, ligne, sikre, koste, feire, pynte, kutte, passe, tegne, krangle, rydde
- Gruppe 2: -te: spise, lese, kjøpe, kjøre, høre, lære, ringe, tenke, bruke, reise, begynne, glemme, spille, kjenne, sende, like
- Gruppe 2: -te (flere): smake, hilse, vise, blåse, skinne, møte, anbefale, studere, kose, tenne, trene, hvile, betale, trenge, besøke, leke, skrelle, koke, steke, male, føle
- Gruppe 3: -de: prøve, øve, bygge, eie, leie, greie, pleie
- Gruppe 4: -dde: bo, tro, nå, sy, snø, kle
- Sterke verb: de 12 viktigste: være, ha, gjøre, si, gå, komme, se, få, ta, gi, bli, vite
- Sterke verb: flere: drikke, skrive, sove, finne, sitte, ligge, stå, dra, spørre, selge, fortelle, legge, treffe, hjelpe, synes, henge, hete, falle, holde, synge, sette, be
- Modalverb: kunne, ville, skulle, måtte, burde

**Grammar rules (Tier 1, in unlock order)**

- `pron-subj-obj` Jeg or meg? Subject vs object pronouns: 31 drills. Decides: Doing the action → jeg, du, han, hun, vi, de. Receiving it, or after a preposition → meg, deg, ham, henne, oss, dem.
- `v2` Verb in slot 2: 28 drills. Decides: In a main clause, the verb is always the second element. If something other than the subject comes first, the subject moves behind the verb: I dag går jeg, not I dag jeg går.
- `ikke` Where ikke goes: 22 drills. Decides: Main clause → ikke after the verb (Jeg kommer ikke). Sub-clause → ikke before the verb (…fordi jeg ikke kommer).
- `adj-agree` Adjective endings: ny, nytt or nye?: 30 drills. Decides: After den/det/de, denne/dette/disse, a possessive (min, din, hans, vår…) or a genitive (Espens) → always -e. Otherwise match the noun: en/ei → no ending, et → -t (except -ig, -sk, -t: et viktig møte), plural → -e.
- `double-def` Double definiteness: den nye bilen: 22 drills. Decides: Adjective + 'the' → put den/det/de in front, and keep the 'the' ending on the noun: den nye bilen.
- `adj-vs-adv` god or godt? Adjective vs adverb: 28 drills. Decides: er/blir/se ut/virke/føle seg → match the noun (Kaffen er god, Huset ser nytt ut). smake/lukte + godt/vondt, and action verbs (går, synger) → -t (Kaffen smaker godt).
- `prep-place` hos, til, hjemme, på or i? Where you are and where you're going: 25 drills. Decides: Person: there → hos, going → til. Your home: there → hjemme, going → hjem. På-place (jobb, skole, hytta, kino...): på for both. Other places: there → i, going → til.
- `noun-forms` Noun forms: bil, bilen, biler, bilene: 21 drills. Decides: 'The …'? → add the ending (bilen, kaka, huset; plural -ene). More than one, no 'the' → -er (biler), but one-syllable et-words and their compounds take nothing (tre hus, to soverom). Gender (en/ei/et) is learned with each word.

**Tutor scenarios**

- 💬 Fri prat (Free conversation)
- 🍽️ Middag hos mormor (Dinner at grandma's)
- ☀️ Værprat (Weather small talk)
- 📺 Hva ser du på? (Talking about TV & films)
- 🏠 Hvordan var dagen? (How was your day?)
- 👥 Folk i livet ditt (People in your life)
- 🍻 Ut med fetteren (Out with your cousin)
- 💼 Forklar jobben din (Explain your job)
- 🧠 Diskusjon ved bordet (Dinner-table debate)
- 🤝 Salgsmøte (Sales meeting)
- 🌌 Besøk i Tromsø (Visiting family in Tromsø), needs unit nordnorsk
- 🎓 Muntlig prøve (Bergen test: oral exam)
- ✍️ Skriftlig oppgave (Bergen test: essay practice)

**Daily lessons (written)**

- Day 1 (week 1): Middag hos mormor (Dinner at grandma's): 20 nouns, 10 verbs, 16 drills, not yet reviewed by a native speaker
- Day 2 (week 1): Hos familien (At the family's house): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 3 (week 1): Været (The weather): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 4 (week 1): Dagen min (My day): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 5 (week 1): Hva ser du på? (What are you watching?): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 6 (week 1): Folk i livet mitt (People in my life): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 7 (week 1): Repetisjon (Review: a full family visit): 20 nouns, 10 verbs, 15 drills, not yet reviewed by a native speaker
- Day 8 (week 2): På hytta (At the cabin): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 9 (week 2): Klatring (Climbing): 20 nouns, 9 verbs, 15 drills, not yet reviewed by a native speaker
- Day 10 (week 2): I butikken (At the shop): 20 nouns, 9 verbs, 15 drills, not yet reviewed by a native speaker
- Day 11 (week 2): Videosamtale (A video call home): 20 nouns, 9 verbs, 15 drills, not yet reviewed by a native speaker
- Day 12 (week 2): Jul og 17. mai (Christmas and May 17th): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 13 (week 2): Husker du da …? (Do you remember when …?): 20 nouns, 9 verbs, 15 drills, not yet reviewed by a native speaker
- Day 14 (week 2): Repetisjon (Review: a summer in Norway): 20 nouns, 10 verbs, 15 drills, not yet reviewed by a native speaker
- Day 15 (week 3): Matlaging (Cooking together): 20 nouns, 9 verbs, 15 drills, not yet reviewed by a native speaker
- Day 16 (week 3): Husarbeid og dugnad (Chores and the work day): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 17 (week 3): Barna i familien (The kids in the family): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 18 (week 3): Hos legen (At the doctor's): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 19 (week 3): Planer og kalender (Plans and the calendar): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 20 (week 3): I telefonen (On the phone): 20 nouns, 8 verbs, 15 drills, not yet reviewed by a native speaker
- Day 21 (week 3): Repetisjon (Review: a busy family week): 20 nouns, 10 verbs, 15 drills, not yet reviewed by a native speaker

**16-week plan**

- Week 1 (ready): Familiebesøk (A family visit): Middag hos mormor · Hos familien · Været · Dagen min · Hva ser du på? · Folk i livet mitt · Repetisjon
- Week 2 (ready): En sommer i Norge (A summer in Norway): På hytta · Klatring · I butikken · Videosamtale · Jul og 17. mai · Husker du da …? · Repetisjon
- Week 3 (ready): Hverdagen hjemme (Everyday life at home): Matlaging · Husarbeid og dugnad · Barna i familien · Hos legen · Planer og kalender · I telefonen · Repetisjon
- Week 4 (outline): Følelser og meninger (Feelings and opinions): Hvordan føler du deg? · Enig eller uenig · Fortell en historie · Unnskyld og takk · Småprat med fremmede · Invitasjoner · Repetisjon
- Week 5 (outline): Nyheter og samfunn (News and society): Nyhetene i dag · Klima og natur · Norge og USA · Skole og utdanning · Helse · Hva synes du? · Repetisjon
- Week 6 (outline): Fritid (Free time): Ski og vinter · Fotball og sport · Musikk og konserter · Bøker og podkaster · Friluftsliv · En helg med venner · Repetisjon
- Week 7 (outline): Reise (Travel): På togstasjonen · På flyplassen · På hotellet · Veibeskrivelse · Ferieplaner · Noe gikk galt · Repetisjon
- Week 8 (outline): Å høres norsk ut (Sounding Norwegian): jo, da, vel, altså · liksom, sånn, ass · Muntlig norsk: jæ, 'kke · Dialekter: Oslo, Bergen, Trøndelag · Tekstmeldinger · Humor og ironi · Repetisjon
- Week 9 (outline): Jobben min (My job): Hva jobber du med? · GTM og salg · Automatisering og drift · Kolleger og team · En vanlig arbeidsdag · Lunsj og dugnad på jobb · Repetisjon
- Week 10 (outline): Møter (Meetings): Starte et møte · Si din mening høflig · Være uenig på en god måte · Spørre og avklare · Oppsummere og neste steg · Et vanskelig møte · Repetisjon
- Week 11 (outline): Skrive på jobb (Writing at work): E-post: hei og hilsen · Be om noe · Svare på en kunde · Slack og Teams · Rapport og status · Takk og oppfølging · Repetisjon
- Week 12 (outline): Presentere (Presenting): Struktur: innledning, hoveddel, avslutning · Tall og grafer · Fortelle om et prosjekt · Svare på spørsmål · Småprat på jobbfest · Intervju · Repetisjon
- Week 13 (outline): Bergenstesten: skriftlig (Bergen test: writing): Hva er testen? · Innledning og tese · Argumenter: derimot, dessuten · På den ene siden, på den andre siden · Konklusjon · Første prøvetekst (tidtatt) · Repetisjon
- Week 14 (outline): Argumenterende tekst (Argumentative essays): Tema: arbeid og fritid · Tema: teknologi · Tema: miljø · Tema: integrering · Tema: utdanning · Prøvetekst 2 (tidtatt) · Repetisjon
- Week 15 (outline): Bergenstesten: muntlig (Bergen test: oral): Lytte: nyheter · Uttale: tonelag og trykk · Presentasjon: 3–5 minutter · Oppfølgingsspørsmål · Samtale om et tema · Muntlig prøve (tidtatt) · Repetisjon
- Week 16 (outline): Prøvetester (Mock tests): Mock: lytting · Mock: lesing · Mock: skriving · Mock: muntlig · De svakeste reglene dine · Siste gjennomgang · Hva nå?

## 8. What a reviewer could look at

- Is the order right for this learner? Rules first; course stages from grammar to conversation to business to dialect to the Bergen test.
- Which grammar points are most worth turning into decision trees next, given the weak spots in section 1?
- Is 25 questions per session, and "85% on two different days" for mastery, a good balance for an adult practising in short sessions?
- Which everyday situations, phrases and vocabulary are missing for real family conversation?
- How should course mistakes, verb mistakes and tutor corrections combine into one picture of what to practise next?
- What should the Bergen test track contain (essay structure and connectors, oral presentation, listening, timed mocks)?
