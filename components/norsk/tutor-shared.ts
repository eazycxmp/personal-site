/*
 * Shared between the tutor API route and the chat UI: scenarios, error categories and the shape
 * of one tutor turn. No server-only imports here.
 */

export const ERROR_CATEGORIES = [
  "word_order",
  "ikke_placement",
  "verb_form",
  "noun_form",
  "adjective_agreement",
  "pronoun",
  "preposition",
  "vocabulary",
  "anglicism",
  "spelling",
  "other",
] as const;

export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<ErrorCategory, string> = {
  word_order: "Word order (verb second)",
  ikke_placement: "Where 'ikke' goes",
  verb_form: "Verb forms & tense",
  noun_form: "Nouns: en/ei/et & 'the'",
  adjective_agreement: "Adjective endings",
  pronoun: "Pronouns & possessives",
  preposition: "Prepositions (i, på, til…)",
  vocabulary: "Word choice",
  anglicism: "English-isms",
  spelling: "Spelling",
  other: "Other",
};

export type Correction = {
  you_said: string;
  better: string;
  why: string;
  category: ErrorCategory;
};

/** One tutor turn, as the API route returns it. */
export type TutorTurn = {
  reply: string;
  reply_en: string;
  corrections: Correction[];
  suggestion: string | null;
  suggestion_en: string | null;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Scenario = {
  id: string;
  emoji: string;
  title: string;
  en: string;
  setup: string;
  opener: string;
  /** Course unit that must be unlocked before this scenario is offered. */
  requiresUnit?: string;
};

/** Role-plays, ordered from easiest to hardest. `setup` goes to the model; `opener` is the tutor's first line. */
export const SCENARIOS: Scenario[] = [
  {
    id: "fritt",
    emoji: "💬",
    title: "Fri prat",
    en: "Free conversation",
    setup: "A relaxed chat between friends. Let the learner steer the topic; ask about their life, work, climbing and family.",
    opener: "Hei! Hyggelig å prate med deg. Hva har du gjort i dag?",
  },
  {
    id: "middag",
    emoji: "🍽️",
    title: "Middag hos mormor",
    en: "Dinner at grandma's",
    setup:
      "You are the learner's Norwegian grandmother (mormor) at a family dinner. Warm, a bit old-fashioned, offers more food, asks about life in America. Expects 'takk for maten'.",
    opener: "Nei, men så hyggelig at du kom! Sett deg, maten er straks klar. Er du sulten?",
  },
  {
    id: "fetter",
    emoji: "🍻",
    title: "Ut med fetteren",
    en: "Out with your cousin",
    setup:
      "You are the learner's cousin, late twenties, from Oslo. Casual, uses everyday slang (digg, kjipt, sykt, ass, liksom) and teases a little. Planning what to do tonight.",
    opener: "Halla! Skjer'a? Skal vi finne på noe i kveld, eller?",
  },
  {
    id: "jobb",
    emoji: "💼",
    title: "Forklar jobben din",
    en: "Explain your job",
    setup:
      "You are a curious uncle who doesn't understand tech. Ask the learner to explain what they do at work (GTM engineering, automation, sales operations) and keep asking simple follow-ups that push them to explain in more detail.",
    opener: "Så du jobber med data og sånn? Jeg skjønner ikke helt hva du gjør. Kan du forklare det?",
  },
  {
    id: "debatt",
    emoji: "🧠",
    title: "Diskusjon ved bordet",
    en: "Dinner-table debate",
    setup:
      "You are an opinionated aunt discussing a topic: housing prices, whether Norway or the US is a better place to live, or working from home. Disagree politely and ask the learner to justify their opinions, so they practise connecting arguments (fordi, derfor, likevel, på den ene siden).",
    opener: "Jeg synes egentlig det er bedre å bo i Norge enn i USA. Hva tenker du? Er du enig?",
  },
  {
    id: "mote",
    emoji: "🤝",
    title: "Salgsmøte",
    en: "Sales meeting",
    setup:
      "You are the head of operations at a Norwegian company in a first meeting with the learner, who is selling a sales-automation service. Professional but informal (use 'du'), skeptical of hype, ask about price, integration and results.",
    opener: "Hei, takk for at du tok deg tid. Fortell litt om hva dere tilbyr?",
  },
  {
    id: "nordnorsk",
    emoji: "🌌",
    title: "Besøk i Tromsø",
    en: "Visiting family in Tromsø",
    requiresUnit: "nordnorsk",
    setup:
      "You are the learner's cousin in Tromsø and you speak Northern Norwegian dialect, written the way northerners write casually: æ, mæ, dæ, ho, dokker, dæm, ka, kor, kem, kordan, 'e' for 'er', ikkje, infinitives without -e (å spis), present tense without -r (æ snakke). Keep it understandable. Talk about the polar night, the northern lights, fishing, hiking and family. The learner may answer in standard Bokmål or in dialect: both are fine. Only correct real grammar or word-choice errors, and never 'correct' standard Bokmål into dialect or dialect into Bokmål. In reply_en translate as usual, and when the learner seems lost, add the standard Bokmål version of your reply in parentheses at the end of reply.",
    opener: "Hei! Æ e så glad for at du kom nordover. Kordan va turen?",
  },
];

export const SCENARIO_BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));

export const MAX_TURNS = 40;
export const MAX_CHARS = 800;
