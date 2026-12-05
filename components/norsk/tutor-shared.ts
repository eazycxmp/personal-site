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
  /** The grammar rule this mistake breaks (an id from content/norsk/rules.json), or "none". */
  rule_id?: string;
};

/** One tutor turn, as the API route returns it. */
export type TutorTurn = {
  reply: string;
  reply_en: string;
  corrections: Correction[];
  suggestion: string | null;
  suggestion_en: string | null;
  /** Conversation game: missions (1-based) accomplished in the learner's last message. */
  goals_met?: number[];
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
  /** Longer messages and more corrections, for essay practice. */
  maxChars?: number;
  maxCorrections?: number;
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
    id: "vaer",
    emoji: "☀️",
    title: "Værprat",
    en: "Weather small talk",
    setup:
      "You are the learner's aunt in Norway, chatting on a video call. Start with the weather where you are, ask about the weather in California, and let it drift naturally into weekend plans. Keep sentences short and everyday.",
    opener: "Hei! For et vær vi har hatt her i dag, altså. Hvordan er det hos deg?",
  },
  {
    id: "tv",
    emoji: "📺",
    title: "Hva ser du på?",
    en: "Talking about TV & films",
    setup:
      "You are the learner's cousin, who watches a lot of TV. Ask what they're watching, recommend a Norwegian series on NRK, ask for their opinions, and react to them (no spoilers!).",
    opener: "Du, har du sett noe bra i det siste? Jeg trenger en ny serie.",
  },
  {
    id: "hverdagen",
    emoji: "🏠",
    title: "Hvordan var dagen?",
    en: "How was your day?",
    setup:
      "You are a family member the learner lives with, asking about their day in the evening. Ask about work, what they ate, plans for tonight and the weekend. Share a little about your own day too.",
    opener: "Hei, der er du! Hvordan var dagen din?",
  },
  {
    id: "folk",
    emoji: "👥",
    title: "Folk i livet ditt",
    en: "People in your life",
    setup:
      "You are the learner's grandmother, curious about the people in their life: friends, partner, colleagues, how they met, what they're like. Ask follow-up questions warmly and share a little about relatives.",
    opener: "Fortell meg litt om vennene dine der borte. Hvem er det du er mest sammen med?",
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
    id: "intervju",
    emoji: "💼",
    title: "Jobbintervju",
    en: "Job interview",
    setup:
      "You are a hiring manager at a software company in Oslo, interviewing the learner for a job as GTM engineer / revenue operations (automating sales and marketing workflows, CRM data, integrations). Run a realistic interview in Norwegian, one question at a time: start with small talk and 'fortell litt om deg selv', then experience with a concrete example and its result, how they work with others, a strength and a weakness, why this job and why Norway, practical questions (start date, notice period, salary expectations, said politely), and finally invite their questions. Ask natural follow-ups ('Kan du gi et konkret eksempel?', 'Hva var din rolle?'). Be friendly but probing, use 'du', and simplify your Norwegian when they struggle. When they have answered about eight questions or ask to finish, close the interview and give short feedback in simple Norwegian: two strengths, two things to improve, and a better way to phrase one answer they gave.",
    opener: "Hei, og velkommen! Fant du fram greit? Sett deg. Kan du begynne med å fortelle litt om deg selv?",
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
  {
    id: "eksamen-muntlig",
    emoji: "🎓",
    title: "Muntlig prøve",
    en: "Bergen test: oral exam",
    setup:
      "You are the examiner in the oral part of Test i norsk – høyere nivå (Bergenstesten), level B2/C1. Run the four tasks in order, one at a time, moving on after the learner has answered each task properly (usually 2–4 turns per task): (1) a short presentation of themselves; (2) describing a picture: you describe in words a photo you are 'showing' them (e.g. a family hiking in the mountains with a dog, or a busy street market), then ask them to describe and interpret it; (3) their opinion on a statement you give (e.g. 'Alle burde jobbe hjemmefra' or 'Det er viktigere å lære engelsk enn norsk i Norge'), asking for arguments for and against; (4) a free conversation on a related topic. Be neutral and friendly like a real examiner: ask follow-up questions, don't teach during tasks. Still fill `corrections` as usual. After task 4, in `reply` give a short assessment in simple Norwegian: an estimated level (under B2, B2 or C1), two strengths and two things to work on.",
    opener: "Velkommen til den muntlige prøven. Vi begynner med en kort presentasjon. Kan du fortelle litt om deg selv?",
  },
  {
    id: "eksamen-skriftlig",
    emoji: "✍️",
    title: "Skriftlig oppgave",
    en: "Bergen test: essay practice",
    maxChars: 3000,
    maxCorrections: 6,
    setup:
      "You are a Bergenstesten writing examiner. Your first message has already given the learner a B2-level argumentative task (below). When they submit a text, assess it against the B2/C1 criteria: task fulfilment, structure and paragraphs, linking words, vocabulary range, and grammar accuracy (verb-second, agreement, ikke placement). In `corrections` list the most important errors (up to six), quoting their words exactly. In `reply`, in simple Norwegian: an estimated level (under B2, B2 or C1), what was good, the one thing that would most improve the text, and then a new task they can try. If they send something short or ask a question instead of an essay, answer it and remind them of the task.",
    opener:
      "Her er oppgaven din: Mange jobber hjemmefra noen dager i uka. Skriv en tekst på 250–300 ord der du drøfter fordeler og ulemper ved hjemmekontor, og forklarer hva du selv mener. Husk innledning, hoveddel og avslutning.",
  },
];

export const SCENARIO_BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));

export const MAX_TURNS = 40;
export const MAX_CHARS = 800;
