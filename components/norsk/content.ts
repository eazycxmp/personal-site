/*
 * Course content for the Norwegian tutor. Bokmål, Oslo-ish spoken norm.
 *
 * The order is the curriculum: grammar first, then common sayings, conversation, deeper
 * conversation (with slang), business Norwegian, Northern Norwegian (locked until the basics
 * are done), and Bergen test prep. Every unit has a primer: grammar and words to read first.
 *
 * Every card's `no` string must be unique across the whole course: it is the key the
 * spaced-repetition store uses. `alt` lists other Norwegian answers accepted when typing.
 * `level` only appears on slang and swearing, and says whether it is safe at a family table.
 */

export type Level = "safe" | "mild" | "strong";

export type Card = {
  no: string;
  en: string;
  /** Grammar rules this card exercises (ids from content/norsk/rules.json). A miss counts against them. */
  rule_ids?: string[];
  note?: string;
  alt?: string[];
  level?: Level;
  /** For dialect cards: the standard Bokmål version. Shown alongside, and accepted when speaking. */
  std?: string;
  /**
   * Sentence map for grammar cards: each chunk tagged with its job, e.g.
   * "[S:Jeg] [V:vet] | [C:at] [S:han] [N:ikke] [V:kommer]". S subject, V verb, N ikke/negation,
   * C word starting a sub-clause (at, hvis, fordi…), K og/men/så joining two main clauses (takes no
   * slot), X first slot (not the subject), R the rest; "|" separates clauses.
   */
  map?: string;
  /** For dialogue cards: what the other person says. The card itself is your reply. */
  cue?: string;
  cueEn?: string;
};

export type PrimerWord = { no: string; en: string; forms?: string; note?: string };

/** The "read this first" page for a unit: the grammar it needs and a word list. */
export type Primer = {
  intro: string;
  grammar: { title: string; body: string; examples: { no: string; en: string; map?: string }[] }[];
  words: PrimerWord[];
};

export type Lesson = {
  id: string;
  title: string;
  en: string;
  tip: string;
  cards: Card[];
};

export type Unit = {
  id: string;
  emoji: string;
  title: string;
  en: string;
  /** Where the unit sits in the progression, e.g. "Stage 1 · Grammar". */
  stage: string;
  /** Units whose lessons must all be finished before this one opens. */
  requires?: string[];
  primer?: Primer;
  blurb: string;
  lessons: Lesson[];
};

export const UNITS: Unit[] = [
  {
    id: "grunnmur",
    emoji: "🧱",
    title: "Grunnmuren",
    en: "The foundations",
    stage: "Stage 1 · Grammar",
    blurb:
      "How Norwegian is built: who's who (jeg, du, vi, de), nouns that carry 'the' on the end, when to use 'the' at all, adjectives that agree, den/det/de, when a sentence needs 'det', and the -et ending. Short sentences, drilled until they're automatic.",
    primer: {
      intro:
        "Read this before the lessons. It's the map of how Norwegian is built. Each lesson then drills one piece until it's automatic.",
      grammar: [
        {
          title: "Who's who: the pronouns",
          body: "Subject (does the action) → object (receives it): jeg → meg (I/me), du → deg (you, one person), han → ham or han (he/him), hun → henne (she/her), den/det (it), vi → oss (we/us), dere → dere (you, two or more), de → dem (they/them). My/your/our: min/mi/mitt/mine, din/di/ditt/dine, hans, hennes, vår/vårt/våre, deres (your, plural; also their).",
          examples: [
            { no: "Jeg ser henne, og hun ser meg.", en: "I see her, and she sees me." },
            { no: "Vi ringer dem, og de ringer oss.", en: "We call them, and they call us." },
          ],
        },
        {
          title: "Verbs don't change for the person",
          body: "Jeg, du, hun, vi and de all take the same verb form. The present tense is almost always the infinitive plus -r: å snakke → snakker. There's no 'do' and no '-ing' form.",
          examples: [
            { no: "Jeg snakker norsk.", en: "I speak Norwegian." },
            { no: "De snakker norsk.", en: "They speak Norwegian." },
          ],
        },
        {
          title: "Three genders, and 'the' goes on the end",
          body: "Every noun is en (masculine), ei (feminine) or et (neuter). 'The' is a suffix: -en, -a, -et. Plurals usually add -er, and 'the' in the plural is -ene. Learn each noun with its en/ei/et. In Bokmål, feminine words may also take en (en hytte, hytten): both are correct.",
          examples: [
            { no: "en bil – bilen – biler – bilene", en: "a car – the car – cars – the cars" },
            { no: "ei hytte – hytta – hytter – hyttene", en: "a cabin – the cabin – cabins – the cabins" },
            { no: "et hus – huset – hus – husene", en: "a house – the house – houses – the houses" },
          ],
        },
        {
          title: "Gender runs through the whole sentence",
          body: "Verbs never change for gender. But the noun's gender picks the article (en/ei/et), the 'the' ending (-en/-a/-et), adjective endings (-t for et-words, except words like viktig, norsk, moderne), the word for 'it' (den/det), this/which/another (denne/dette, hvilken/hvilket, en annen/et annet) and possessives (min/mi/mitt). The main split is et-words versus the rest.",
          examples: [
            { no: "Jeg har en ny bil. Den er rød.", en: "I have a new car. It's red." },
            { no: "Jeg har et nytt hus. Det er rødt.", en: "I have a new house. It's red." },
          ],
        },
        {
          title: "Adjectives agree with the noun",
          body: "Add -t with et-words and -e in the plural. With 'the', put den/det/de in front and -e on the adjective.",
          examples: [
            { no: "en stor bil, et stort hus, store biler", en: "a big car, a big house, big cars" },
            { no: "den store bilen, det store huset", en: "the big car, the big house" },
          ],
        },
        {
          title: "Pronouns have an object form",
          body: "jeg → meg, du → deg, han → ham (or han), hun → henne, vi → oss, dere → dere, de → dem. 'It' is den for en/ei-words and det for et-words.",
          examples: [{ no: "Han ser oss, men vi ser ikke ham.", en: "He sees us, but we don't see him." }],
        },
      ],
      words: [
        { no: "en mann", en: "a man" },
        { no: "en kvinne", en: "a woman", note: "Also ei kvinne." },
        { no: "et barn", en: "a child", note: "Plural barn, 'the children' barna." },
        { no: "en venn", en: "a friend" },
        { no: "en dag", en: "a day" },
        { no: "et år", en: "a year", note: "Plural år." },
        { no: "en ting", en: "a thing", note: "Plural ting." },
        { no: "et sted", en: "a place", note: "Plural steder." },
        { no: "en gang", en: "a time (occasion)", note: "To ganger = twice." },
        { no: "et spørsmål", en: "a question" },
        { no: "stor", forms: "stort – store", en: "big" },
        { no: "liten", forms: "lite – små", en: "small", note: "With 'the': den lille gutten, det lille huset." },
        { no: "god", forms: "godt – gode", en: "good" },
        { no: "ny", forms: "nytt – nye", en: "new" },
        { no: "gammel", forms: "gammelt – gamle", en: "old" },
      ],
    },
    lessons: [
      {
        id: "pronomen",
        title: "Jeg, du, han, hun, vi, dere, de",
        en: "Who's who: I, you, we, they",
        tip:
          "Start with the words for people. The subject form does the action: jeg (I), du (you, one person), han (he), hun (she), den or det (it), vi (we), dere (you, more than one) and de (they, said 'di'). The object form receives it: meg, deg, ham (or han), henne, den or det, oss, dere, dem. 'Du' is for one person, and you use it with everyone, the boss included; 'dere' is for two or more.",
        cards: [
          { no: "Vi ser dem.", map: "[S:Vi] [V:ser] [R:dem]", en: "We see them.", note: "Vi = we (subject). Dem = them (object)." },
          { no: "De ser oss.", map: "[S:De] [V:ser] [R:oss]", en: "They see us.", note: "De = they. Oss = us." },
          { no: "Hun liker ham.", map: "[S:Hun] [V:liker] [R:ham]", alt: ["Hun liker han."], en: "She likes him.", note: "Hun = she. Ham (or han) = him." },
          { no: "jeg", en: "I" },
          { no: "du", en: "you (one person, subject)" },
          { no: "han", en: "he" },
          { no: "hun", en: "she" },
          { no: "vi", en: "we" },
          { no: "dere", en: "you (two or more; subject and object)" },
          { no: "de", en: "they", note: "Pronounced 'di'." },
          { no: "meg", en: "me", note: "Pronounced 'mæi'." },
          { no: "deg", en: "you (one person, object)", note: "Pronounced 'dæi'." },
          { no: "ham", en: "him", alt: ["han"] },
          { no: "henne", en: "her" },
          { no: "oss", en: "us" },
          { no: "dem", en: "them", note: "Pronounced 'dem'." },
        ],
      },
      {
        id: "substantiv",
        title: "En bil, bilen",
        en: "Nouns: a, the & plurals",
        tip:
          "Every noun is masculine (en), feminine (ei) or neuter (et). 'The' isn't a separate word: it's glued onto the end. En bil → bilen, ei hytte → hytta, et hus → huset. Plurals usually add -er, and 'the' in the plural is -ene: biler → bilene. In Bokmål you can treat feminine words as masculine (en hytte → hytten), but most people around Oslo say 'hytta'. When you learn a noun, learn it with its en/ei/et.",
        cards: [
          { no: "Jeg har en bil. Bilen er ny.", en: "I have a car. The car is new.", note: "en bil (a car) → bilen (the car). The 'the' goes on the end." },
          { no: "Vi har ei hytte. Hytta er gammel.", en: "We have a cabin. The cabin is old.", alt: ["Vi har en hytte. Hytten er gammel.", "Vi har en hytte. Hytta er gammel."], note: "ei hytte → hytta. Feminine nouns take -a." },
          { no: "Hun har et hus. Huset er stort.", en: "She has a house. The house is big.", note: "et hus → huset. Neuter nouns take -et. (Stort gets a -t too: next lesson.)" },
          { no: "Vi har to biler. Bilene er nye.", en: "We have two cars. The cars are new.", note: "Plural: biler. The plural with 'the': bilene." },
          { no: "Kaffen er klar.", en: "The coffee is ready.", note: "en kaffe → kaffen." },
          { no: "Barna leker ute.", en: "The kids are playing outside.", note: "Irregular: et barn, barnet, barn (plural), barna (the children)." },
          { no: "Jeg liker maten.", en: "I like the food." },
          { no: "Hvor er nøkkelen?", en: "Where's the key?", note: "en nøkkel → nøkkelen." },
          { no: "Huset har tre soverom.", en: "The house has three bedrooms.", note: "Many one-syllable et-words don't change in the plural: et rom, to rom." },
        ],
      },
      {
        id: "bestemt",
        title: "Middag eller middagen?",
        en: "When nouns take 'the' (-en)",
        tip:
          "Norwegian uses the 'the' form and the bare noun in different places than English. Bare noun, no ending: meals and activities in general (vi spiser middag, jeg spiller gitar), jobs and roles (hun er lærer, no 'en'), things you just have or don't (har du bil?), and things in general (jeg liker kaffe). The 'the' form (-en/-a/-et): one specific thing you both know about (middagen er klar = this dinner), things you use as routine (jeg tar bussen), and many big general ideas where English has no 'the' (livet, naturen, været).",
        cards: [
          { no: "Vi spiser middag klokka fem.", en: "We eat dinner at five.", alt: ["Vi spiser middag klokken fem."], note: "Middag as an activity: no ending." },
          { no: "Middagen er klar!", en: "Dinner's ready!", note: "This particular dinner on the table: middagen." },
          { no: "Hun er lærer.", en: "She's a teacher.", note: "No 'en' with jobs and roles: hun er lærer, han er student." },
          { no: "Jeg liker kaffe.", en: "I like coffee (in general).", note: "Coffee in general: bare noun." },
          { no: "Kaffen er kald.", en: "The coffee is cold.", note: "This cup of coffee: kaffen." },
          { no: "Har du bil?", en: "Do you have a car?", note: "Having or not having something you'd normally have one of: no 'en'." },
          { no: "Jeg tar bussen til jobb.", en: "I take the bus to work.", note: "Routine transport takes 'the': ta bussen, ta toget." },
          { no: "Jeg spiller gitar.", en: "I play guitar." },
          { no: "Livet er godt.", en: "Life is good.", note: "Big general ideas often take 'the' in Norwegian: livet, naturen, været." },
          { no: "Naturen i Norge er fantastisk.", en: "Nature in Norway is amazing." },
        ],
      },
      {
        id: "adjektiv",
        title: "Stor, stort, store",
        en: "Adjectives that agree",
        tip:
          "Adjectives change to match the noun. Add -t for et-words (et stort hus), -e for plurals (store hus). With 'the', Norwegian marks it twice: den store bilen, det store huset, de store bilene. Den/det/de in front, -e on the adjective, and -en/-et/-ene on the end: den store bilen, det store huset. That double 'the' feels strange at first, so drill it.",
        cards: [
          { no: "en stor bil", en: "a big car" },
          { no: "et stort hus", en: "a big house", note: "et-word → adjective + t." },
          { no: "store biler", en: "big cars", note: "Plural → adjective + e." },
          { no: "den store bilen", en: "the big car", note: "Double 'the': den + store + bilen." },
          { no: "det store huset", en: "the big house" },
          { no: "Bilene er store.", en: "The cars are big.", note: "Agreement also applies after 'er'." },
          { no: "et lite barn", en: "a small child", note: "Liten is irregular: en liten gutt, et lite barn, små barn." },
          { no: "små barn", en: "small children" },
          { no: "Maten er god.", en: "The food is good." },
          { no: "Det smaker godt.", en: "It tastes good.", note: "With a verb, 'good' takes -t (godt). Like English -ly." },
        ],
      },
      {
        id: "pekeord",
        title: "Den, det, de – denne, dette, disse",
        en: "It, they, this, that",
        tip:
          "'It' depends on the noun: den for en/ei-words (bilen → den), det for et-words (huset → det). Det is also the empty 'it' in 'det regner' and 'det er'. De means 'they' and is pronounced 'di'; the object form is dem ('them'). For 'this', use denne (en/ei), dette (et), disse (plural), with the noun in its 'the' form: denne bilen, dette huset, disse barna. For 'that', use den/det/de plus the 'the' form: den bilen. One shortcut: when you introduce something, it's always 'dette er' or 'det er', whatever the noun.",
        cards: [
          { no: "Hvor er boka? Den ligger på bordet.", en: "Where's the book? It's on the table.", alt: ["Hvor er boken? Den ligger på bordet.", "Hvor er boka? Den er på bordet.", "Hvor er boken? Den er på bordet."], note: "Boka is an en/ei-word, so 'it' is den." },
          { no: "Hvor er huset? Det ligger ved sjøen.", en: "Where's the house? It's by the sea.", alt: ["Hvor er huset? Det er ved sjøen."], note: "Huset is an et-word, so 'it' is det." },
          { no: "Det er kaldt i dag.", en: "It's cold today.", note: "The empty 'it' for weather, time and situations is always det." },
          { no: "De bor i Bergen.", en: "They live in Bergen.", note: "De = they, pronounced 'di'. Don't confuse it with det ('deh')." },
          { no: "Jeg kjenner dem godt.", en: "I know them well.", note: "Dem = them (the object form of de)." },
          { no: "denne bilen", en: "this car", alt: ["den her bilen"], note: "denne + the 'the' form of an en/ei-word." },
          { no: "dette huset", en: "this house", note: "dette + the 'the' form of an et-word." },
          { no: "disse barna", en: "these kids", note: "disse for anything plural." },
          { no: "Jeg liker den jakka.", en: "I like that jacket.", alt: ["Jeg liker den jakken.", "Jeg liker den jakka der.", "Jeg liker den jakken der."], note: "'That' = den/det/de + the 'the' form." },
          { no: "Dette er mormor.", en: "This is grandma.", note: "Introducing someone or something: always 'dette er', whatever the gender." },
          { no: "Det er broren min.", en: "That's my brother.", note: "'Det er' = 'that's / it's', for people too." },
        ],
      },
      {
        id: "det",
        title: "Når trenger setningen 'det'?",
        en: "When a sentence needs 'det'",
        tip:
          "A Norwegian sentence needs a subject, even when English has none or uses 'there'. 'Det' fills that gap. Use it for weather and time (det regner, det er sent), for 'there is / there are' (det er mange folk her), for how things are going (det går bra), and as a placeholder when the real subject comes later (det er gøy å klatre). 'Det' also means 'it' or 'that' about something just said, where English often says nothing at all: 'Jeg vet det' (I know), 'Det skjønner jeg' (I get that).",
        cards: [
          { no: "Det blåser mye i dag.", en: "It's very windy today.", note: "Weather always needs 'det' as the subject." },
          { no: "Det er mange folk her.", alt: ["Det er mye folk her.", "Det er mange mennesker her."], en: "There are a lot of people here.", note: "'There is / there are' = det er." },
          { no: "Det var en gang en konge.", en: "Once upon a time there was a king.", note: "How every Norwegian fairy tale starts." },
          { no: "Det går bra med meg.", en: "I'm doing fine." },
          { no: "Det er lenge siden vi så hverandre.", en: "It's been a long time since we saw each other." },
          { no: "Det er gøy å klatre.", alt: ["Det er moro å klatre.", "Å klatre er gøy."], en: "Climbing is fun.", note: "'Det' holds the subject's place; the real subject (å klatre) comes at the end." },
          { no: "Jeg vet det.", en: "I know.", alt: ["Det vet jeg."], note: "Norwegian normally adds 'det': you know IT. Bare 'jeg vet' is heard, but 'Jeg vet det / Det vet jeg' is the default." },
          { no: "Det skjønner jeg.", alt: ["Jeg skjønner det.", "Det forstår jeg."], en: "I get that.", note: "'Det' (that thing you said) moved to the front; then verb, then subject." },
          { no: "Hvem sa det?", en: "Who said that?" },
          { no: "Er det sant?", en: "Is that true?" },
          { no: "Det er derfor jeg kom.", en: "That's why I came." },
        ],
      },
      {
        id: "et-endelser",
        title: "Når får ordet -et?",
        en: "When does a word end in -et?",
        tip:
          "-et shows up in two different places. On a noun, -et means 'the' for et-words: et hus → huset, et barn → barnet (et eple → eplet: words ending in -e just add -t). On a verb, -et is the past tense of many regular verbs: jobbe → jobbet, snakke → snakket, and the perfect har jobbet. Other verbs take -te instead: spise → spiste, lese → leste, kjøre → kjørte. A rough guide: most verbs whose stem ends in two different consonants (jobbe, snakke, vaske) take -et; most with one consonant (spise, lese, kjøre) take -te. Double m/n/l also take -te (glemte, kjente, spilte), and so do tenkte, sendte and ringte, so learn those. In Oslo speech -et is often -a: snakka, jobba, vaska. Both are correct Bokmål. Adjectives with et-words take just -t, never -et: et godt år, huset er rødt.",
        cards: [
          { no: "Barnet sover.", en: "The child is sleeping.", note: "et barn → barnet. Noun + et = 'the'." },
          { no: "Vannet er kaldt.", en: "The water is cold.", note: "et vann → vannet. And kald + t, because vannet is an et-word." },
          { no: "Eplet er søtt.", en: "The apple is sweet.", note: "et eple ends in -e, so it just adds -t: eplet." },
          { no: "Huset er rødt.", en: "The house is red.", note: "Adjectives get -t (not -et) with et-words." },
          { no: "Jeg snakket med mamma i går.", en: "I talked to mom yesterday.", alt: ["Jeg snakka med mamma i går."], note: "snakke → snakket. Verb + et = past tense." },
          { no: "Vi har jobbet hele dagen.", en: "We've worked all day.", alt: ["Vi har jobba hele dagen."], note: "har + jobbet: the perfect uses the same -et form." },
          { no: "Hun vasket bilen.", en: "She washed the car.", alt: ["Hun vaska bilen."], note: "vaske → vasket (two consonants before -e: -et)." },
          { no: "Jeg leste en bok.", en: "I read (past tense) a book.", note: "lese → leste (one consonant before -e: -te, not -et)." },
          { no: "Han kjørte hjem.", en: "He drove home.", note: "kjøre → kjørte." },
          { no: "Det var et godt år.", en: "It was a good year.", note: "god + t with an et-word: godt. Never 'godet'." },
        ],
      },
    ],
  },
  {
    id: "kjonn-u",
    emoji: "🔤",
    title: "En, ei, et, ett",
    en: "A, an & one: the four little words",
    stage: "Stage 1 · Grammar",
    blurb:
      "One chapter for each: en-words (masculine), ei-words (feminine), et-words (neuter), and ett, the number one. Then den vs det, liten vs små, how gender carries through a whole sentence, and how to guess a noun's gender.",
    primer: {
      intro:
        "Every noun is an en-, ei- or et-word, and that decides several other words around it. Ett isn't an article at all: it's the number one. Read the overview, then take the four chapters one by one.",
      grammar: [
        {
          title: "The four little words side by side",
          body: "en = 'a' for masculine words (en hund). ei = 'a' for feminine words (ei bok), and in Bokmål you may use en instead. et = 'a' for neuter words (et hus). ett = 'one' for neuter words, stressed (ett hus, not two). For en-words, 'one' is én (én hund); for ei-words, én or ei (ei bok, ikke to).",
          examples: [
            { no: "en hund, ei bok, et hus", en: "a dog, a book, a house" },
            { no: "én hund, én bok, ett hus", en: "one dog, one book, one house" },
          ],
        },
        {
          title: "What the gender changes",
          body: "'The' ending (-en, -a, -et), adjectives (-t only for et-words), 'it' (den or det), my (min, mi, mitt), this (denne or dette), which (hvilken or hvilket) and another (en annen or et annet).",
          examples: [
            { no: "Hunden min er stor, og den er snill.", en: "My dog is big, and it's friendly." },
            { no: "Huset mitt er stort, og det er gammelt.", en: "My house is big, and it's old." },
          ],
        },
      ],
      words: [
        { no: "en hund", en: "a dog" },
        { no: "en stol", en: "a chair" },
        { no: "en kopp", en: "a cup" },
        { no: "ei jente", en: "a girl", note: "Also en jente." },
        { no: "ei bok", en: "a book", note: "Also en bok." },
        { no: "ei dør", en: "a door", note: "Also en dør." },
        { no: "ei uke", en: "a week", note: "Also en uke." },
        { no: "et bord", en: "a table" },
        { no: "et vindu", en: "a window" },
        { no: "et glass", en: "a glass" },
        { no: "ett", en: "one (with et-words)" },
        { no: "halvannen", forms: "halvannet", en: "one and a half" },
      ],
    },
    lessons: [
      {
        id: "kjonn-en",
        title: "En: hankjønn",
        en: "En-words (masculine)",
        tip:
          "En-words are the biggest group, about half of all nouns. 'A' is en, 'the' is -en on the end, the plural adds -er, and 'the' in the plural is -ene: en hund, hunden, hunder, hundene. Watch for a few exceptions: words ending in -er add -e (lærer, lærere), and some are irregular (mann, menn; bror, brødre). Adjectives stay plain: en stor hund. The words around it use their basic form: 'it' is den, 'my' is min, 'this' is denne, 'which' is hvilken, 'another' is en annen.",
        cards: [
          { no: "Jeg har en hund.", en: "I have a dog.", note: "a = en." },
          { no: "Hunden heter Rex.", en: "The dog is called Rex.", note: "the = -en on the end: hunden." },
          { no: "Vi har to hunder.", en: "We have two dogs.", note: "Plural: -er." },
          { no: "Hundene er store.", en: "The dogs are big.", note: "'The' in the plural: -ene." },
          { no: "Hunden er snill, og den er gammel.", en: "The dog is friendly, and it's old.", note: "'It' for an en-word is den." },
          { no: "Denne stolen er ny.", en: "This chair is new.", note: "'This' with an en-word: denne + the 'the' form." },
          { no: "Hvilken stol er min?", en: "Which chair is mine?", note: "hvilken + min: both in their en form." },
          { no: "Kan jeg få en annen kopp?", en: "Can I have a different cup?", note: "'Another' (a different one) with an en-word: en annen. One more is 'en kopp til'." },
        ],
      },
      {
        id: "kjonn-ei",
        title: "Ei: hunkjønn",
        en: "Ei-words (feminine)",
        tip:
          "Ei-words are a smaller group, mostly everyday words: ei jente, ei bok, ei dør, ei uke, ei klokke, ei hytte. 'A' is ei and 'the' is -a: jenta, boka, døra. The plural works like en-words: jenter, jentene. Only a few things differ from en-words: ei, the -a ending, 'my' is mi (boka mi), and liten becomes lita (ei lita hytte). In Bokmål you're allowed to treat every ei-word as an en-word (en bok, boken), and many people write that way, but around Oslo you'll hear the -a forms all the time.",
        cards: [
          { no: "Jeg har ei datter.", alt: ["Jeg har en datter."], en: "I have a daughter.", note: "a = ei (or en)." },
          { no: "Jenta leser ei bok.", alt: ["Jenten leser en bok.", "Jenta leser en bok.", "Jenten leser ei bok."], en: "The girl is reading a book.", note: "the = -a on the end: jenta." },
          { no: "Døra er åpen.", alt: ["Døren er åpen."], en: "The door is open." },
          { no: "Hun kommer om ei uke.", alt: ["Hun kommer om en uke."], en: "She's coming in a week." },
          { no: "Klokka er sju.", alt: ["Klokken er sju.", "Klokka er syv.", "Klokken er syv."], en: "It's seven o'clock.", note: "Ei klokke → klokka." },
          { no: "Vi har ei lita hytte.", alt: ["Vi har en liten hytte."], en: "We have a small cabin.", note: "Liten → lita with an ei-word." },
          { no: "Boka mi er borte.", alt: ["Boken min er borte.", "Boka min er borte."], en: "My book is gone.", note: "'My' after an ei-word: mi." },
          { no: "Jentene spiller fotball.", en: "The girls are playing soccer.", note: "The plural works just like en-words: jenter, jentene." },
        ],
      },
      {
        id: "kjonn-et",
        title: "Et: intetkjønn",
        en: "Et-words (neuter)",
        tip:
          "Et-words behave differently in almost every slot, so they're worth learning on their own. 'A' is et and 'the' is -et: et hus, huset. Short et-words usually have no plural ending (et hus, to hus, husene); longer ones add -er (et eple, epler, eplene). A few short ones add -er too (et sted, steder), and the 'the' plural can also be -a: husa, and barna is the usual form for barn. Adjectives add -t: et stort hus, huset er stort. And the words around them change too: 'it' is det, 'my' is mitt, 'this' is dette, 'which' is hvilket, 'another' is et annet.",
        cards: [
          { no: "Vi bor i et gammelt hus.", en: "We live in an old house.", note: "et + adjective with -t: gammelt." },
          { no: "Huset ligger ved sjøen.", en: "The house is by the sea.", note: "the = -et: huset." },
          { no: "De har tre barn.", en: "They have three children.", note: "Short et-words: no plural ending. Et barn, tre barn." },
          { no: "Eplene er røde.", en: "The apples are red.", note: "Longer et-words add -er: et eple, epler, eplene." },
          { no: "Det er glasset mitt.", en: "That's my glass.", note: "'My' after an et-word: mitt." },
          { no: "Dette bordet er tungt.", en: "This table is heavy.", note: "dette + bordet, and tung → tungt." },
          { no: "Hvilket år ble du født?", alt: ["Hvilket år er du født?"], en: "What year were you born?", note: "hvilket with et-words." },
          { no: "Kan vi få et annet bord?", en: "Could we get another table?", note: "'Another' with an et-word: et annet." },
        ],
      },
      {
        id: "kjonn-ett",
        title: "Ett: tallet én",
        en: "Ett: the number one",
        tip:
          "'Et' and 'ett' look alike but do different jobs. Et is the article 'a/an' for et-words (et hus = a house), said lightly. Ett is the number one for et-words, said with stress (ett hus = one house, not two). For en-words the number one is én, often just written en (én bil); for ei-words it's én or ei (ei bok, ikke to). Ett is also the time (klokka ett = one o'clock). One and a half is halvannen with en- and ei-words (halvannen time) and halvannet with et-words (halvannet år).",
        cards: [
          { no: "Jeg har bare ett barn.", en: "I only have one child.", note: "One (not two) with an et-word: ett." },
          { no: "Vi har ett soverom, ikke to.", en: "We have one bedroom, not two." },
          { no: "Bare ett spørsmål!", en: "Just one question!" },
          { no: "Klokka er ett.", alt: ["Klokken er ett."], en: "It's one o'clock." },
          { no: "Jeg har én bror og to søstre.", alt: ["Jeg har en bror og to søstre."], en: "I have one brother and two sisters.", note: "One with an en-word: én (or en)." },
          { no: "Ett år er lenge.", en: "One year is a long time." },
          { no: "Gi meg ett minutt.", alt: ["Gi meg et minutt."], en: "Give me one minute." },
          { no: "Han bodde her i halvannet år.", en: "He lived here for a year and a half.", note: "Halvannet = one and a half." },
        ],
      },
      {
        id: "den-det",
        title: "Den eller det?",
        en: "Den vs det",
        tip:
          "Both mean 'it' and 'that', and both are the extra 'the' in front of an adjective. Use den for en- and ei-words (jakka → den, filmen → den) and det for et-words (skjerfet → det, huset → det). Det is also the 'it' with no noun behind it at all: det regner, det er kaldt, det går bra. And det is 'that' about a whole idea or something unknown, as in 'Det er fint at du kom' and 'Hva er det?'. Quick test: if it stands for an en- or ei-noun, use den; if it stands for an et-noun or for nothing in particular, use det. One trap: when you point something out or name it (det er + noun), it's always det, whatever the gender: Det er en hund, and then Den er snill.",
        cards: [
          { no: "Jeg kjøpte en jakke. Den er blå.", alt: ["Jeg kjøpte ei jakke. Den er blå."], en: "I bought a jacket. It's blue.", note: "En/ei-word → den." },
          { no: "Jeg kjøpte et skjerf. Det er rødt.", en: "I bought a scarf. It's red.", note: "Et-word → det (and rødt with -t)." },
          { no: "Den filmen var bra.", en: "That movie was good.", note: "'That' + en-word: den filmen." },
          { no: "Det huset er stort.", en: "That house is big.", note: "'That' + et-word: det huset." },
          { no: "den gamle mannen", en: "the old man", note: "Den + adjective + en-word with 'the'. Unstressed den = 'the'; stressed, it means 'that'." },
          { no: "det gamle huset", en: "the old house", note: "Det + adjective + et-word with 'the'. Stressed, det means 'that'." },
          { no: "Det snør i dag.", en: "It's snowing today.", note: "No noun behind 'it' → always det." },
          { no: "Det er fint at du kom.", en: "It's nice that you came.", note: "'It' standing for a whole idea → det." },
          { no: "Hva koster den jakka?", alt: ["Hva koster den jakken?"], en: "How much is that jacket?" },
          { no: "Hva er det?", en: "What is that?", note: "Something unknown → det." },
        ],
      },
      {
        id: "denne-disse",
        title: "Denne, dette, disse – den der, de der",
        en: "This, that, these, those",
        tip:
          "Norwegian has a little grid. This: denne for en- and ei-words, dette for et-words. These: disse for every plural. That: den or det. Those: de, pronounced 'di'. The noun after any of them takes its 'the' form: denne bilen, dette huset, disse skoene, de skoene. In speech people add der ('there') to point: den bilen der, de skoene der, and der borte for something far away. On their own they mean 'this one / that one / those ones': Jeg vil ha den der, Disse er mine. With an adjective there's no extra den: denne fine jakka, not denne den fine jakka. One trap: when you introduce or name something, it's always dette er, whatever the gender or number: Dette er kona mi, Dette er vennene mine.",
        cards: [
          { no: "denne stolen", en: "this chair", note: "En-word → denne, and the noun in its 'the' form (stolen, not stol)." },
          { no: "denne jakka", alt: ["denne jakken"], en: "this jacket", note: "Ei-words also take denne. There's no special ei-form." },
          { no: "dette bordet", en: "this table", note: "Et-word → dette." },
          { no: "disse skoene", en: "these shoes", note: "Any plural → disse, the same for every gender." },
          { no: "den bilen der", alt: ["den der bilen"], en: "that car", note: "That + en-word = den. The der points, as in English 'that one there'." },
          { no: "det huset der borte", en: "that house over there", note: "That + et-word = det. Der borte = over there." },
          { no: "de skoene der", alt: ["de der skoene"], en: "those shoes", note: "Those = de (say 'di'), noun in its plural 'the' form." },
          { no: "Disse er mine.", en: "These are mine.", note: "On its own, disse = 'these ones'. Mine is plural because disse is." },
          { no: "Jeg vil ha den der.", en: "I want that one.", note: "Den der = that one (an en- or ei-thing). For an et-thing: det der." },
          { no: "Dette er vennene mine.", alt: ["Disse er vennene mine."], en: "These are my friends.", note: "Introducing → usually dette er, even for plurals. Disse er also happens, but dette er is the default." },
          { no: "denne fine jakka", alt: ["denne fine jakken"], en: "this nice jacket", note: "Denne + adjective with -e + 'the' form. No extra den in between." },
          { no: "De der, de svarte.", en: "Those ones, the black ones.", cue: "Hvilke sko vil du ha?", cueEn: "Which shoes do you want?", note: "De der = those ones. The second de is 'the' before an adjective." },
        ],
      },
      {
        id: "liten-sma",
        title: "Liten, lita, lite, små, lille",
        en: "Små vs liten",
        tip:
          "Liten (small, little) is irregular, so learn its forms as a set. Liten with en-words (en liten gutt), lita with ei-words (ei lita jente; liten works too), lite with et-words (et lite hus), and små in the plural (små hus, små barn). With 'the' in front, the singular is lille (den lille gutten, det lille huset), and the plural is still små (de små barna). So små is never singular, and lille comes after den or det, denne or dette, or a possessive (lillebroren min, Olas lille hund). Lille- also starts words: lillebror, lillesøster.",
        cards: [
          { no: "en liten gutt", en: "a little boy", note: "En-word: liten." },
          { no: "ei lita jente", alt: ["en liten jente"], en: "a little girl", note: "Ei-word: lita (or liten)." },
          { no: "et lite hus", en: "a small house", note: "Et-word: lite." },
          { no: "små hus", en: "small houses", note: "Plural: små, for every gender." },
          { no: "den lille gutten", en: "the little boy", note: "With 'the' in the singular: lille." },
          { no: "det lille huset", en: "the little house" },
          { no: "de små barna", en: "the little children", note: "With 'the' in the plural: still små." },
          { no: "Leiligheten min er liten.", en: "My apartment is small.", note: "After 'er' it agrees too: en leilighet → liten." },
          { no: "Rommet er lite.", en: "The room is small.", note: "Et rom → lite." },
          { no: "Skoene er for små.", en: "The shoes are too small.", note: "Plural → små." },
          { no: "Lillebroren min heter Ola.", alt: ["Lillebror heter Ola.", "Min lillebror heter Ola."], en: "My little brother is called Ola.", note: "Lille- as the start of a word: lillebror, lillesøster." },
        ],
      },
      {
        id: "kjonn",
        title: "En, ei, et gjennom hele setningen",
        en: "Gender through the whole sentence",
        tip:
          "Gender belongs to nouns only. Verbs never change for it (han spiser, hun spiser, huset står), and neither do they change for the person. (A past participle used as an adjective does agree: en stjålen bil, et stjålet hus.) But a noun's gender decides other words around it. The article: en bil, ei hytte, et hus. The 'the' ending: bilen, hytta, huset. Adjectives: an et-word adds -t (et nytt hus, huset er nytt), except adjectives ending in -ig, -sk or -e and a few others (et viktig møte, et norsk ord, et moderne hus). 'It': den for en- and ei-words, det for et-words. This, which and another: denne/dette, hvilken/hvilket, en annen/et annet. And possessives: min/mi/mitt. Masculine and feminine behave almost the same (Bokmål even lets you treat every ei-word as en), so the big split is et-words versus the rest. People are han and hun; things are den or det, never han or hun.",
        cards: [
          { no: "Jeg har en ny bil. Den er rød.", en: "I have a new car. It's red.", note: "En-word: en, ny, den, rød. No -t anywhere." },
          { no: "Jeg har et nytt hus. Det er rødt.", en: "I have a new house. It's red.", note: "Et-word: et, nytt, det, rødt. The -t follows the noun through the sentence." },
          { no: "Vi har ei ny hytte. Den er liten.", alt: ["Vi har en ny hytte. Den er liten.", "Vi har ei ny hytte. Den er lita."], en: "We have a new cabin. It's small.", note: "Ei-word: behaves like an en-word except the article (ei), 'the' (hytta), mi/di/si, and liten → lita." },
          { no: "Bordet er nytt, men stolen er gammel.", en: "The table is new, but the chair is old.", note: "Et bord → nytt. En stol → gammel." },
          { no: "Hvilket hus bor du i?", en: "Which house do you live in?", note: "Hvilket with et-words, hvilken with en/ei-words." },
          { no: "Vi tar det en annen dag.", alt: ["Vi tar det en annen gang."], en: "Let's do it another day.", note: "En dag → en annen dag." },
          { no: "Vi kan møtes et annet sted.", alt: ["Vi kan treffes et annet sted."], en: "We can meet somewhere else.", note: "Et sted → et annet sted." },
          { no: "Dette huset er mitt.", en: "This house is mine.", note: "Et-word: dette, mitt." },
          { no: "Denne boka er mi.", alt: ["Denne boken er min.", "Denne boka er min."], en: "This book is mine.", note: "Ei-word: denne, mi. With the en form: boken er min." },
          { no: "Jeg vil ha ett eple, ikke to.", en: "I want one apple, not two.", note: "The number one is én or ett (stressed), matching the gender: én bil, ett eple." },
        ],
      },
      {
        id: "en-et",
        title: "En eller et?",
        en: "En or et? Good bets",
        tip:
          "There's no rule that covers every noun, but there are good bets. Roughly three in four nouns are en (or ei) words, so if you have to guess, guess en. Endings give strong hints: -sjon, -het, -dom, -ing, and -er for a person who does something, are en. (-er words that aren't people are often et: et nummer, et teater.) Words ending in -skap, -eri, -ment and -um are mostly et. Compound words take the gender of their last part: et hus → et sommerhus, en bil → en sportsbil. Many short everyday words are et (et hus, et barn, et år, et bord, et eple), so always learn a noun together with its en, ei or et.",
        cards: [
          { no: "en stasjon", en: "a station", note: "-sjon → en: en situasjon, en stasjon." },
          { no: "en hemmelighet", en: "a secret", note: "-het → en: en mulighet, en hemmelighet." },
          { no: "en sykdom", en: "an illness", note: "-dom → en: en ungdom, en sykdom." },
          { no: "en regning", en: "a bill", alt: ["ei regning"], note: "-ing → en (or ei): en løsning, en regning." },
          { no: "en baker", en: "a baker", note: "-er for a person who does something → en: en lærer, en baker." },
          { no: "et vennskap", en: "a friendship", note: "-skap → mostly et: et selskap, et vennskap, et landskap. Common exceptions: en kunnskap, en egenskap, en vitenskap." },
          { no: "et bakeri", en: "a bakery", note: "-eri → et: et bryggeri, et bakeri." },
          { no: "et dokument", en: "a document", note: "-ment → et: et argument, et dokument." },
          { no: "et museum", en: "a museum", note: "-um → et. Drop -um before endings: museet, museer." },
          { no: "et sommerhus", en: "a summer house", note: "Compounds follow the last part: et hus → et sommerhus." },
          { no: "en sportsbil", en: "a sports car", note: "En bil → en sportsbil." },
        ],
      },
    ],
  },
  {
    id: "boying",
    emoji: "🔁",
    title: "Verbbøying",
    en: "Verb conjugations",
    stage: "Stage 2 · Conjugations",
    blurb:
      "Every tense, drilled: the present and commands, the four groups of regular verbs, the irregular verbs you use every day, the past and perfect, the future, and can/want/shall/must.",
    primer: {
      intro:
        "Verbs are where tenses live. Norwegian makes this easier than most languages, because verbs never change for the person. Learn each verb as a set of forms, and the tenses take care of themselves.",
      grammar: [
        {
          title: "Every verb has four main forms",
          body: "Infinitive (å snakke), present (snakker), past (snakket) and perfect (har snakket). The command is the infinitive without its final -e (snakk!). Verbs ending in a stressed vowel stay as they are (gå!, bo!), and verbs whose stem would end in a hard consonant cluster keep the -e (åpne!, sykle!).",
          examples: [
            { no: "Jeg snakker, jeg snakket, jeg har snakket.", en: "I speak, I spoke, I have spoken." },
            { no: "Snakk høyere!", en: "Speak louder!" },
          ],
        },
        {
          title: "Regular verbs: four groups",
          body: "-et (snakke – snakket), -te (spise – spiste), -de (prøve – prøvde), -dde (bo – bodde). Most verbs are in the first group; learn the others one by one.",
          examples: [{ no: "Jeg snakket med mormor, spiste middag og prøvde brunost.", en: "I talked to grandma, ate dinner and tried brown cheese." }],
        },
        {
          title: "Irregular verbs change the vowel",
          body: "The most common verbs are irregular: gå – gikk – gått, se – så – sett, ta – tok – tatt. Learn them as sets of three.",
          examples: [{ no: "I går gikk jeg en tur og så en elg.", en: "Yesterday I went for a walk and saw a moose." }],
        },
        {
          title: "The future",
          body: "Skal = a plan or promise. Kommer til å = a prediction. The present tense also works when the time is clear. Vil = want in everyday speech (formal writing also uses vil for the future: Dette vil ta tid).",
          examples: [{ no: "Jeg skal ringe deg, og du kommer til å like det.", en: "I'll call you, and you're going to like it." }],
        },
      ],
      words: [
        { no: "å være", forms: "er – var – har vært", en: "to be" },
        { no: "å ha", forms: "har – hadde – har hatt", en: "to have" },
        { no: "å gjøre", forms: "gjør – gjorde – har gjort", en: "to do" },
        { no: "å gå", forms: "går – gikk – har gått", en: "to go, walk" },
        { no: "å komme", forms: "kommer – kom – har kommet", en: "to come" },
        { no: "å si", forms: "sier – sa – har sagt", en: "to say" },
        { no: "å se", forms: "ser – så – har sett", en: "to see" },
        { no: "å få", forms: "får – fikk – har fått", en: "to get, be allowed" },
        { no: "å ta", forms: "tar – tok – har tatt", en: "to take" },
        { no: "å gi", forms: "gir – ga/gav – har gitt", en: "to give" },
        { no: "å vite", forms: "vet – visste – har visst", en: "to know (a fact)", note: "Jeg vet det. For people, use å kjenne: Jeg kjenner henne." },
        { no: "å kjenne", forms: "kjenner – kjente – har kjent", en: "to know (a person)" },
        { no: "å drikke", forms: "drikker – drakk – har drukket", en: "to drink" },
        { no: "å skrive", forms: "skriver – skrev – har skrevet", en: "to write" },
        { no: "å sove", forms: "sover – sov – har sovet", en: "to sleep" },
        { no: "å finne", forms: "finner – fant – har funnet", en: "to find" },
        { no: "å selge", forms: "selger – solgte – har solgt", en: "to sell" },
        { no: "å spørre", forms: "spør – spurte – har spurt", en: "to ask" },
        { no: "å bo", forms: "bor – bodde – har bodd", en: "to live (somewhere)" },
        { no: "å snakke", forms: "snakker – snakket – har snakket", en: "to speak, talk" },
      ],
    },
    lessons: [
      {
        id: "verb",
        title: "Jeg, du, vi: verbet er likt",
        en: "Pronouns & verbs",
        tip:
          "Good news first: Norwegian verbs don't change for the person. It's jeg snakker, du snakker, hun snakker, vi snakker, de snakker. The present tense is almost always the infinitive plus -r: å snakke → snakker. What does change is the pronoun when it's the object: jeg → meg, du → deg, han → ham, hun → henne, vi → oss, de → dem.",
        cards: [
          { no: "Jeg snakker norsk.", en: "I speak Norwegian.", note: "Present tense = infinitive (snakke) + r. No 'do', no -s for he/she." },
          { no: "Hun snakker norsk.", en: "She speaks Norwegian.", note: "Same verb form as 'jeg snakker'. It never changes with the person." },
          { no: "Vi bor i USA.", en: "We live in the US." },
          { no: "Dere bor i Norge.", en: "You (all) live in Norway.", note: "'Dere' is plural you. 'Du' is one person." },
          { no: "Jeg er amerikaner.", en: "I'm American.", note: "Å være → er, for everyone: jeg er, du er, de er." },
          { no: "Hun har to barn.", en: "She has two children.", note: "Å ha → har." },
          { no: "Hva gjør du?", en: "What are you doing?", note: "Å gjøre → gjør. Norwegian has no '-ing' form: 'what do you do' and 'what are you doing' are the same sentence." },
          { no: "Jeg ser deg.", en: "I see you.", note: "Object forms: meg, deg, ham/han, henne, oss, dere, dem." },
          { no: "Hun ringer meg i kveld.", en: "She's calling me tonight." },
          { no: "Kan du hjelpe oss?", en: "Can you help us?" },
          { no: "Vi besøker dem i morgen.", en: "We're visiting them tomorrow." },
        ],
      },
      {
        id: "presens",
        title: "Presens og imperativ",
        en: "Present tense & commands",
        tip:
          "Present tense: infinitive + r (snakke → snakker, bo → bor). A few common verbs are irregular: vet (vite), gjør (gjøre), sier (si), spør (spørre), er (være). Commands (the imperative) are the infinitive minus its final -e: snakk!, spis!, vent!, kom! Verbs that end in a stressed vowel stay as they are: gå!, se!, bo! Verbs that would end in a hard consonant cluster keep the -e: åpne!, sykle! For 'don't', put ikke in front: Ikke glem!",
        cards: [
          { no: "Kom hit!", en: "Come here!", note: "komme → kom!" },
          { no: "Vent litt!", en: "Wait a moment!", note: "vente → vent!" },
          { no: "Spis maten din!", en: "Eat your food!" },
          { no: "Ring meg i kveld!", en: "Call me tonight!" },
          { no: "Ikke glem nøklene!", en: "Don't forget the keys!", note: "Don't = ikke + the command form." },
          { no: "Snakk saktere, er du snill.", alt: ["Snakk langsommere, er du snill."], en: "Speak more slowly, please.", note: "'Er du snill' softens a command, like 'please'." },
          { no: "Hun leser hver kveld.", en: "She reads every evening." },
          { no: "Han sier at det er kaldt.", alt: ["Han sier det er kaldt."], en: "He says it's cold.", note: "si → sier (irregular present)." },
          { no: "Jeg gjør det i morgen.", en: "I'll do it tomorrow.", note: "gjøre → gjør." },
        ],
      },
      {
        id: "svake",
        title: "Svake verb: fire grupper",
        en: "Regular verbs: four groups",
        tip:
          "Regular ('weak') verbs form the past in one of four ways. Group 1, -et: snakke – snakket – har snakket. Group 2, -te: spise – spiste – har spist. Group 3, -de: prøve – prøvde – har prøvd. Group 4, -dde, for short verbs ending in a vowel: bo – bodde – har bodd. Group 1 is the biggest; the others are best learned verb by verb. In Oslo speech group 1 often ends in -a (snakka), which is also correct.",
        cards: [
          { no: "Vi snakket lenge i går.", en: "We talked for a long time yesterday.", alt: ["Vi snakka lenge i går."], note: "Group 1: snakke – snakket." },
          { no: "Jeg har vasket opp.", en: "I've done the dishes.", alt: ["Jeg har vaska opp."], note: "Group 1: vaske – vasket – har vasket." },
          { no: "Hun spiste lunsj ute.", en: "She ate lunch outside.", note: "Group 2: spise – spiste." },
          { no: "Vi kjøpte et nytt hus.", en: "We bought a new house.", note: "Group 2: kjøpe – kjøpte." },
          { no: "Jeg prøvde å ringe deg.", en: "I tried to call you.", note: "Group 3: prøve – prøvde." },
          { no: "Har du prøvd brunost?", en: "Have you tried brown cheese?", note: "Group 3 perfect: har prøvd." },
          { no: "Hun levde et langt liv.", en: "She lived a long life.", note: "Group 3: leve – levde. Leve = be alive; bo = live somewhere." },
          { no: "Vi bodde i Bergen i fem år.", en: "We lived in Bergen for five years.", note: "Group 4: bo – bodde." },
          { no: "Jeg trodde du var hjemme.", en: "I thought you were home.", note: "Group 4: tro – trodde." },
        ],
      },
      {
        id: "sterke",
        title: "Sterke verb",
        en: "Irregular verbs",
        tip:
          "The most common verbs are irregular ('strong'): they change their vowel instead of adding an ending, like English see – saw – seen. There's no rule, so learn them in threes: se – så – sett, si – sa – sagt, ta – tok – tatt, gi – ga – gitt, få – fikk – fått, drikke – drakk – drukket, skrive – skrev – skrevet, sove – sov – sovet, finne – fant – funnet. A few verbs change the vowel AND add -te: selge – solgte – solgt, spørre – spurte – spurt, gjøre – gjorde – gjort. The word list for this unit has more.",
        cards: [
          { no: "Jeg så deg i går.", en: "I saw you yesterday.", note: "se – så – har sett." },
          { no: "Hun sa at hun var trøtt.", alt: ["Hun sa hun var trøtt.", "Hun sa at hun var trett."], en: "She said she was tired.", note: "si – sa – har sagt." },
          { no: "Vi drakk kaffe og snakket.", en: "We drank coffee and talked.", note: "drikke – drakk – har drukket." },
          { no: "Jeg har skrevet en e-post.", en: "I've written an email.", note: "skrive – skrev – har skrevet." },
          { no: "Han sov hele dagen.", en: "He slept all day.", note: "sove – sov – har sovet." },
          { no: "Jeg fant nøklene!", en: "I found the keys!", note: "finne – fant – har funnet." },
          { no: "Hun ga meg en gave.", en: "She gave me a present.", alt: ["Hun gav meg en gave."], note: "gi – ga – har gitt." },
          { no: "Jeg fikk en melding.", en: "I got a message.", note: "få – fikk – har fått." },
          { no: "Vi tok toget til Bergen.", en: "We took the train to Bergen.", note: "ta – tok – har tatt." },
          { no: "Har du sett filmen?", en: "Have you seen the movie?" },
          { no: "Han solgte bilen sin.", en: "He sold his car.", note: "selge – solgte – har solgt: a vowel change AND -te." },
        ],
      },
      {
        id: "fortid",
        title: "I går og før",
        en: "Talking about the past",
        tip:
          "Norwegian has two past tenses, used much like English. Simple past (spiste, jobbet, var) is for a finished time: i går, i fjor, forrige uke. The perfect (har spist, har vært) is for experience or something still true now. Regular verbs add -et, -te or -de/-dde: jobbet, spiste, lagde, bodde. The common ones are irregular, so learn them as sets: er/var/har vært, går/gikk/har gått, kommer/kom/har kommet.",
        cards: [
          { no: "Jeg spiste frokost.", en: "I ate breakfast.", note: "spise → spiste → har spist." },
          { no: "I går jobbet jeg hjemme.", map: "[X:I går] [V:jobbet] [S:jeg] [R:hjemme]", en: "Yesterday I worked from home.", note: "jobbe → jobbet. And V2: I går jobbet jeg." },
          { no: "Jeg har spist.", en: "I've eaten." },
          { no: "Har du vært i Norge?", en: "Have you been to Norway?", note: "Experience, no specific time → perfect (har vært)." },
          { no: "Vi var i Bergen i fjor.", en: "We were in Bergen last year.", note: "A specific finished time (i fjor) → simple past (var)." },
          { no: "Hun kom hjem sent.", en: "She came home late.", note: "komme → kom → har kommet." },
          { no: "Vi gikk en lang tur.", en: "We went for a long walk.", note: "gå → gikk → har gått." },
          { no: "Jeg har bodd her i fem år.", en: "I've lived here for five years.", note: "'For five years' is 'i fem år'." },
          { no: "Jeg glemte det.", en: "I forgot it.", alt: ["Jeg har glemt det."] },
        ],
      },
      {
        id: "framtid",
        title: "Framtid",
        en: "Talking about the future",
        tip:
          "Norwegian has no single 'will'. Use 'skal' for plans and promises (Jeg skal reise i sommer), 'kommer til å' for predictions (Du kommer til å like det), and often just the present when the time is clear (Jeg kommer i morgen). 'Bli' often marks the future of a state: Blir det regn? In everyday speech 'vil' means want, not will (formal writing also uses 'vil' for the future).",
        cards: [
          { no: "Jeg skal reise til Norge i sommer.", en: "I'm going to travel to Norway this summer.", note: "A plan → skal." },
          { no: "Jeg skal hjelpe deg.", en: "I'll help you.", note: "A promise → skal." },
          { no: "Du kommer til å elske det.", en: "You're going to love it.", note: "A prediction → kommer til å." },
          { no: "Jeg kommer i morgen.", en: "I'm coming tomorrow.", note: "The present tense works when the time is clear." },
          { no: "Toget går klokka sju.", en: "The train leaves at seven.", alt: ["Toget går klokken sju.", "Toget går klokka syv.", "Toget går klokken syv."] },
          { no: "Hva skal du gjøre i helga?", en: "What are you doing this weekend?", alt: ["Hva skal du gjøre i helgen?"] },
          { no: "Blir det regn i morgen?", en: "Will it rain tomorrow?", note: "Bli for a future state." },
          { no: "Vi får se.", en: "We'll see." },
        ],
      },
      {
        id: "vil-skal-blir",
        title: "Vil, skal eller blir?",
        en: "Vil vs skal vs blir",
        tip:
          "English uses 'will' for all three; Norwegian doesn't. VIL means want: Jeg vil lære norsk (I want to learn Norwegian), Vil du ha kaffe? (would you like coffee?). It's mainly 'will' in formal writing and the news (Det vil bli vanskelig), or when nobody is choosing anything (Det vil ta tid). SKAL is a plan, an arrangement or a promise, and where you're headed: Jeg skal på jobb, Hvor skal du? BLIR means become or get (Han ble sint), will be (Det blir fint), and stay (Jeg blir hjemme). Quick test: want → vil. Plan → skal. Becoming, will be, or staying → blir.",
        cards: [
          { no: "Jeg vil lære norsk.", en: "I want to learn Norwegian.", note: "Vil = want. Not 'will'." },
          { no: "Vil du ha mer kaffe?", en: "Would you like more coffee?", note: "Vil du…? is the polite 'would you like'." },
          { no: "Vil du bli med?", en: "Do you want to come along?", note: "Vil (want) + bli med (come along)." },
          { no: "Jeg skal på jobb nå.", en: "I'm heading to work now.", note: "Skal = where you're headed or what you've planned." },
          { no: "Hvor skal du?", alt: ["Hvor skal du hen?"], en: "Where are you going?" },
          { no: "Vi skal gifte oss i juni.", en: "We're getting married in June.", note: "An arrangement → skal." },
          { no: "Det blir kaldt i kveld.", en: "It's going to be cold tonight.", note: "Blir = will be." },
          { no: "Hun blir lege.", en: "She's going to be a doctor.", note: "Blir = become. No 'en' before jobs." },
          { no: "Han ble sint.", en: "He got angry.", note: "Ble is the past of bli: became, got." },
          { no: "Jeg blir hjemme i dag.", en: "I'm staying home today.", note: "Bli = stay." },
          { no: "Det vil bli vanskelig.", alt: ["Det blir vanskelig.", "Det kommer til å bli vanskelig."], en: "It will be difficult.", note: "Vil bli = will be, but mainly in writing and the news. In speech: Det blir vanskelig." },
        ],
      },
      {
        id: "modal",
        title: "Kan, vil, skal, må",
        en: "Can, want, shall, must",
        tip:
          "After kan (can), vil (want to), skal (will / be going to), må (must) and bør (should), the next verb is a bare infinitive, without 'å': Jeg kan snakke. Most other verbs that take an infinitive need 'å': Jeg liker å lese. (A few, like 'la', don't: La oss gå.) Note 'vil' means want to, not will, in everyday speech. The future is usually 'skal' (a plan) or 'kommer til å' (a prediction).",
        cards: [
          { no: "Jeg kan snakke litt norsk.", en: "I can speak a little Norwegian.", note: "Kan + infinitive, no 'å'." },
          { no: "Vi må dra snart.", en: "We have to leave soon.", alt: ["Vi må gå snart."] },
          { no: "Hun vil ha kaffe.", en: "She wants coffee.", note: "'Vil' = want. In speech it's not the English 'will'." },
          { no: "Skal vi spise?", en: "Shall we eat?" },
          { no: "Du bør hvile.", en: "You should rest." },
          { no: "Det kommer til å regne.", en: "It's going to rain.", note: "'Kommer til å' = a prediction about the future." },
          { no: "Jeg liker å lese.", en: "I like to read.", note: "Not a modal, so it needs 'å'." },
          { no: "Det er gøy å lære norsk.", en: "It's fun to learn Norwegian." },
          { no: "Jeg prøver å forstå.", en: "I'm trying to understand." },
        ],
      },
    ],
  },
  {
    id: "setninger",
    emoji: "🏗️",
    title: "Setningsbygging",
    en: "Building sentences",
    stage: "Stage 3 · Sentence structure",
    blurb:
      "Where English speakers go wrong: the verb-second rule, where 'ikke' goes, sentences with that, because, if and when, small place and time words, and 'sin' vs 'hans'.",
    primer: {
      intro:
        "This is where most English speakers' Norwegian breaks. Read the rules once, then let the lessons make them automatic. The goal is that 'I dag skal jeg' sounds right and 'I dag jeg skal' sounds wrong.",
      grammar: [
        {
          title: "The verb sits in slot 2",
          body: "The verb carrying the tense is always the second element of a main clause. Whatever comes first (subject, time, place, object), the verb comes next. If the subject wasn't first, it goes right after the verb.",
          examples: [
            { no: "Jeg jobber i dag.", en: "I'm working today.", map: "[S:Jeg] [V:jobber] [R:i dag]" },
            { no: "I dag jobber jeg.", en: "Today I'm working.", map: "[X:I dag] [V:jobber] [S:jeg]" },
            { no: "Derfor kom hun ikke.", en: "That's why she didn't come.", map: "[X:Derfor] [V:kom] [S:hun] [N:ikke]" },
          ],
        },
        {
          title: "Inside a sub-clause: subject, ikke, verb",
          body: "After at (that), fordi (because), hvis (if), når (when), om (whether), the order is subject, then ikke or other small adverbs, then the verb. And a sub-clause at the start counts as slot 1.",
          examples: [
            { no: "Jeg vet at han ikke kommer.", en: "I know (that) he isn't coming.", map: "[S:Jeg] [V:vet] | [C:at] [S:han] [N:ikke] [V:kommer]" },
            { no: "Hvis det regner, blir vi hjemme.", en: "If it rains, we'll stay home.", map: "[C:Hvis] [S:det] [V:regner] | [V:blir] [S:vi] [R:hjemme]" },
          ],
        },
        {
          title: "Side by side: why 'er det greit' but 'Jeg vet'",
          body: "Each sentence has a main clause and a sub-clause. The sub-clause is built the same way in both: subject → ikke → verb (han ikke kommer, du ikke vil). What differs is what sits in slot 1 of the MAIN clause. In sentence 1, slot 1 is 'Jeg' and slot 2 is 'vet'; the at-clause just follows at the end. In sentence 2, slot 1 is the whole 'Hvis du ikke vil', so slot 2 must be the verb 'er', and the subject 'det' comes after it. It's the same rule both times: the main verb is second. 'Hvis du ikke vil, det er greit' would put it third. (In speech people often add 'så': Hvis du ikke vil, så er det greit.) And in a main clause, ikke comes after the verb: Jeg liker ikke kaffe.",
          examples: [
            { no: "Jeg vet at han ikke kommer.", en: "I know that he isn't coming.", map: "[S:Jeg] [V:vet] | [C:at] [S:han] [N:ikke] [V:kommer]" },
            { no: "Hvis du ikke vil, er det greit.", en: "If you don't want to, that's fine.", map: "[C:Hvis] [S:du] [N:ikke] [V:vil] | [V:er] [S:det] [R:greit]" },
            { no: "Jeg liker ikke kaffe.", en: "I don't like coffee.", map: "[S:Jeg] [V:liker] [N:ikke] [R:kaffe]" },
          ],
        },
        {
          title: "Min bil or bilen min?",
          body: "Everyday Norwegian puts the possessive after the noun, and the noun takes 'the': bilen min, huset vårt. Putting it in front (min bil, with no 'the') is for contrast, set phrases (etter min mening) and formal writing. The possessive agrees: min (en), mi (ei), mitt (et), mine (plural). In front, ei-words take min: min bok, but boka mi. Hans, hennes and deres never change.",
          examples: [
            { no: "Bilen min er gammel.", en: "My car is old." },
            { no: "Det er min bil, ikke din!", en: "It's MY car, not yours!" },
            { no: "Huset mitt er lite, men barna mine er glade.", en: "My house is small, but my kids are happy." },
          ],
        },
        {
          title: "Modal verbs take a bare infinitive",
          body: "After kan, vil, skal, må and bør, the next verb has no 'å'. Most other verbs need 'å'.",
          examples: [
            { no: "Jeg må jobbe.", en: "I have to work." },
            { no: "Jeg liker å jobbe.", en: "I like to work." },
          ],
        },
        {
          title: "Two past tenses",
          body: "Simple past for a finished time (i går, i fjor). Perfect (har + participle) for experience or something still true now.",
          examples: [
            { no: "I går spiste vi fisk.", en: "Yesterday we ate fish." },
            { no: "Har du spist?", en: "Have you eaten?" },
          ],
        },
      ],
      words: [
        { no: "i dag", en: "today" },
        { no: "i går", en: "yesterday" },
        { no: "i morgen", en: "tomorrow" },
        { no: "nå", en: "now" },
        { no: "snart", en: "soon" },
        { no: "alltid", en: "always" },
        { no: "aldri", en: "never" },
        { no: "ofte", en: "often" },
        { no: "noen ganger", en: "sometimes" },
        { no: "fordi", en: "because" },
        { no: "derfor", en: "therefore, that's why" },
        { no: "hvis", en: "if (a condition)" },
        { no: "om", en: "whether, if (a question)" },
        { no: "men", en: "but" },
        { no: "kanskje", en: "maybe" },
      ],
    },
    lessons: [
      {
        id: "stige-1",
        title: "Setningsstigen 1: enkle setninger",
        en: "Sentence ladder 1: simple sentences",
        tip:
          "Start small and add one piece at a time. A basic sentence is subject + verb + the rest: Jeg liker dette. Then swap the verb to say different things: blir (will be), vil (want), skal (going to), kan (can). Then add ikke after the verb. Then move a time word to the front and watch the subject jump behind the verb. Each step in this lesson adds exactly one thing.",
        cards: [
          { no: "Jeg liker dette.", map: "[S:Jeg] [V:liker] [R:dette]", en: "I like this." },
          { no: "Det blir fint vær.", map: "[S:Det] [V:blir] [R:fint vær]", en: "The weather's going to be nice." },
          { no: "Jeg vil gjøre dette.", map: "[S:Jeg] [V:vil] [R:gjøre dette]", en: "I want to do this." },
          { no: "Vi skal klatre i helga.", map: "[S:Vi] [V:skal] [R:klatre i helga]", en: "We're going climbing this weekend.", alt: ["Vi skal klatre i helgen."] },
          { no: "Jeg vil ikke gjøre det.", map: "[S:Jeg] [V:vil] [N:ikke] [R:gjøre det]", en: "I don't want to do it.", note: "Ikke goes right after the first verb." },
          { no: "I morgen vil jeg klatre.", map: "[X:I morgen] [V:vil] [S:jeg] [R:klatre]", en: "Tomorrow I want to climb.", note: "Time first → the verb stays second → jeg moves behind it." },
          { no: "Kan vi klatre i morgen?", map: "[V:Kan] [S:vi] [R:klatre i morgen]", en: "Can we climb tomorrow?", note: "A question: verb first." },
          { no: "Jeg liker å klatre med broren min.", map: "[S:Jeg] [V:liker] [R:å klatre med broren min]", en: "I like climbing with my brother." },
          { no: "Dette liker jeg.", map: "[X:Dette] [V:liker] [S:jeg]", en: "This, I like.", note: "Even the object can go first for emphasis. The verb still comes second." },
        ],
      },
      {
        id: "v2",
        title: "Verbet på plass nummer to",
        en: "The verb comes second",
        tip:
          "The biggest giveaway of an American accent isn't the R. It's word order. Think of a Norwegian sentence as slots: the verb that carries the tense ALWAYS sits in slot 2. Slot 1 can hold anything: the subject (Jeg | jobber), a time (I dag | jobber | jeg), a place, even an object (Fisk | spiser | jeg ikke). If the subject isn't in slot 1, it moves to just after the verb. That's why it's 'I dag skal jeg jobbe' and never 'I dag jeg skal'. English used to work this way too ('Here comes the bus' is a leftover).",
        cards: [
          { no: "I dag skal jeg jobbe.", map: "[X:I dag] [V:skal] [S:jeg] [R:jobbe]", en: "Today I'll be working.", note: "Slot 1: I dag. Slot 2: skal (the verb with the tense). Then jeg, then the rest. 'I dag jeg jobbe' has two slips: jeg is in the verb's slot, and jobbe is missing its -r. Either 'I dag skal jeg jobbe' (with skal, jobbe stays as is) or 'I dag jobber jeg'." },
          { no: "I dag jobber jeg hjemme.", map: "[X:I dag] [V:jobber] [S:jeg] [R:hjemme]", en: "Today I'm working from home.", note: "No skal, so the main verb itself takes slot 2, with its present-tense -r: jobber." },
          { no: "Fisk spiser jeg ikke.", map: "[X:Fisk] [V:spiser] [S:jeg] [N:ikke]", en: "Fish, I don't eat.", note: "Even an object can go in slot 1 for emphasis. The verb still comes second." },
          { no: "I morgen drar vi på hytta.", map: "[X:I morgen] [V:drar] [S:vi] [R:på hytta]", en: "Tomorrow we're going to the cabin.", alt: ["I morgen drar vi på hytten."] },
          { no: "Nå må vi gå.", map: "[X:Nå] [V:må] [S:vi] [R:gå]", en: "Now we have to go." },
          { no: "Etter middagen går vi en tur.", en: "After dinner we'll go for a walk.", alt: ["Etter middag går vi en tur."], note: "Present tense is normal for plans. No 'will' needed." },
          { no: "Derfor kom jeg ikke.", map: "[X:Derfor] [V:kom] [S:jeg] [N:ikke]", en: "That's why I didn't come.", note: "'Derfor' (therefore) at the start flips the subject and verb too." },
          { no: "Heldigvis var det sol.", en: "Luckily it was sunny." },
          { no: "Hjemme snakker vi norsk.", map: "[X:Hjemme] [V:snakker] [S:vi] [R:norsk]", en: "At home we speak Norwegian." },
        ],
      },
      {
        id: "ikke",
        title: "Hvor går 'ikke'?",
        en: "Where 'not' goes",
        tip:
          "Norwegian has no 'do' helper. 'I don't like' is just 'jeg liker ikke'. 'Ikke' goes right after the conjugated verb (or after the subject, when the subject comes after the verb: 'Derfor kom jeg ikke'). But in a subordinate clause (after at, hvis, fordi, når) it moves in front of the verb. And when someone asks a negative question, 'yes' is 'jo', not 'ja'.",
        cards: [
          { no: "Jeg liker ikke kaffe.", map: "[S:Jeg] [V:liker] [N:ikke] [R:kaffe]", en: "I don't like coffee.", note: "No 'do'. Verb, then ikke." },
          { no: "Jeg har ikke sett den.", map: "[S:Jeg] [V:har] [N:ikke] [R:sett den]", en: "I haven't seen it.", alt: ["Jeg har ikke sett det."], note: "With two verbs, ikke goes after the first one." },
          { no: "Vi skal ikke dra ennå.", map: "[S:Vi] [V:skal] [N:ikke] [R:dra ennå]", en: "We're not leaving yet.", alt: ["Vi skal ikke dra enda."] },
          { no: "Jeg vet at han ikke kommer.", map: "[S:Jeg] [V:vet] | [C:at] [S:han] [N:ikke] [V:kommer]", en: "I know that he isn't coming.", alt: ["Jeg vet han ikke kommer."], note: "Two parts. The main clause comes first and is normal: Jeg vet. Slot 1 = Jeg, slot 2 = vet. Then the at-clause ('at' = 'that'), where the order is subject → ikke → verb: han ikke kommer. Compare 'Hvis du ikke vil, er det greit' in the same lesson: same order inside, but there the sub-clause comes first." },
          { no: "Hvis du ikke vil, er det greit.", map: "[C:Hvis] [S:du] [N:ikke] [V:vil] | [V:er] [S:det] [R:greit]", en: "If you don't want to, that's fine.", note: "Inside the hvis-clause: the same order as an at-clause, subject → ikke → verb (du ikke vil). The difference: this sub-clause comes FIRST, so the whole 'Hvis du ikke vil' fills slot 1, and the main clause continues with its verb: er det greit. Never 'Hvis du ikke vil, det er greit' (that puts the verb in slot 3)." },
          { no: "Jo!", en: "Yes! (to a negative question)", note: "'Kommer du ikke?' 'Jo!' Answering 'ja' to a negative question sounds confused. 'Jo' means 'yes, contrary to what you said'." },
          { no: "Kommer du ikke?", map: "[V:Kommer] [S:du] [N:ikke]", en: "Aren't you coming?" },
        ],
      },
      {
        id: "preposisjoner",
        title: "På, i, til – og hjemme, hjem",
        en: "Little place & time words",
        tip:
          "Prepositions don't map one-to-one from English, so learn them in phrases. 'I' is for inside and for cities, countries and months: i Oslo, i USA, i juli. 'På' is for work, shops, events, islands, languages and weekdays: på jobb, på butikken, på kino, på norsk, på mandag. 'Til' is the direction you're heading: til Oslo, til butikken. But with places that take 'på', the 'på' often stays even when you're going there: jeg skal på jobb, på kino, på hytta (til hytta works too). 'Hjemme' is where you are (at home); 'hjem' is where you're going (home). For time: 'om' is in the future (om en time = in an hour), and 'for … siden' is 'ago'.",
        cards: [
          { no: "Jeg er hjemme.", en: "I'm at home.", note: "Hjemme = at home (where you are)." },
          { no: "Jeg går hjem nå.", en: "I'm heading home now (leaving now).", note: "Hjem = home (where you're going). No 'til' needed.", rule_ids: ["prep-place"] },
          { no: "Hun er på jobb.", en: "She's at work.", alt: ["Hun er på jobben."], note: "At work = på jobb. ('I jobb' means 'employed'.)" },
          { no: "Familien min bor i Norge.", en: "My family lives in Norway.", note: "I + country or city." },
          { no: "Jeg er på butikken.", en: "I'm at the store.", note: "På for shops, work, school and events." },
          { no: "Jeg skal til butikken.", en: "I'm going to the store.", alt: ["Jeg skal på butikken."], note: "Til = to, the direction. After skal/må/vil plus a direction, 'go' can be left out." },
          { no: "Jeg er på vei hjem.", en: "I'm on my way home." },
          { no: "Vi er på vei til hytta.", en: "We're on our way to the cabin.", alt: ["Vi er på vei til hytten."] },
          { no: "Kan du si det på norsk?", en: "Can you say it in Norwegian?", note: "Languages take på: på norsk, på engelsk. Not 'i norsk'." },
          { no: "Vi ses på mandag.", en: "See you on Monday.", alt: ["Vi ses mandag."] },
          { no: "Vi skal på kino i kveld.", en: "We're going to the movies tonight.", note: "På kino; i kveld = tonight." },
          { no: "Jeg kommer om en time.", en: "I'll be there in an hour.", note: "Om = in, for future time. 'I en time' would mean for an hour." },
          { no: "Jeg kom for to dager siden.", en: "I arrived two days ago.", note: "Ago = for … siden." },
        ],
      },
      {
        id: "hos-til-hjemme",
        title: "Hos, til & hjemme",
        en: "At someone's place, going there, and home",
        tip: "Person: hos (there) / til (going). Home: hjemme (there) / hjem (going). Never 'på mormors hus'.",
        cards: [
          { no: "Jeg er hos mormor.", en: "I'm at grandma's.", note: "hos = at someone's place", rule_ids: ["prep-place"] },
          { no: "Vi drar til mormor i morgen.", en: "We're going to grandma's tomorrow.", note: "til = going to someone", rule_ids: ["prep-place"] },
          { no: "Jeg bor hos foreldrene mine.", en: "I live with my parents.", note: "bo hos = live with", rule_ids: ["prep-place"] },
          { no: "Kom til meg etter jobb!", en: "Come over to my place after work!", rule_ids: ["prep-place"] },
          { no: "Vil du sove hos oss?", en: "Do you want to sleep at our place?", note: "object pronoun after hos: oss", rule_ids: ["prep-place"] },
          { no: "Jeg var hos legen i går.", en: "I was at the doctor's yesterday.", note: "hos + a professional", rule_ids: ["prep-place"] },
          { no: "Jeg er hjemme i kveld.", en: "I'm at home tonight.", rule_ids: ["prep-place"] },
          { no: "Nå går jeg hjem.", en: "Now I'm going home.", note: "hjem = going home. Nå takes slot 1, so the verb comes next.", rule_ids: ["prep-place", "v2"] },
          { no: "Vi er hjemme hos mormor.", en: "We're at grandma's house.", note: "hjemme hos = at someone's house", rule_ids: ["prep-place"] },
          { no: "Hos oss spiser vi middag klokka fem.", en: "At our place we eat dinner at five.", alt: ["Hos oss spiser vi middag klokken fem."], note: "hos oss also = in our family. Note the V2 flip.", rule_ids: ["prep-place"] },
          { no: "Velkommen til oss!", en: "Welcome to our place!", cue: "Hei! Så hyggelig å se dere!", cueEn: "Hi! So nice to see you!", rule_ids: ["prep-place"] },
          { no: "Skal vi være hos deg eller meg?", en: "Shall we be at your place or mine?", rule_ids: ["prep-place"] },
        ],
      },
      {
        id: "eie",
        title: "Min, din, sin",
        en: "My, your & 'sin'",
        tip:
          "Possessives usually go after the noun, and the noun takes 'the': bilen min (my car), huset vårt (our house). Then the one English doesn't have: 'sin' means his/her/their OWN, pointing back to the subject. 'Han besøker moren sin' = his own mother. 'Han besøker moren hans' = some other man's mother. Mixing these up changes whose mother it is.",
        cards: [
          { no: "bilen min", en: "my car", note: "The noun takes its definite form, then the possessive. 'Min bil' means MY car (not yours)." },
          { no: "kona mi", en: "my wife", alt: ["kona min", "konen min"] },
          { no: "mannen min", en: "my husband" },
          { no: "huset vårt", en: "our house", note: "Vår/vårt/våre agrees with the noun: et hus → huset vårt." },
          { no: "Er det jakka di?", en: "Is that your jacket?", alt: ["Er det jakken din?", "Er det jakka din?"] },
          { no: "barna deres", en: "their kids / your (all) kids", note: "'Deres' means both 'their' and 'your' (plural). Context decides." },
          { no: "Han besøker moren sin.", en: "He's visiting his (own) mother.", alt: ["Han besøker mora si."], note: "Sin = his own. It refers back to 'han'." },
          { no: "Han besøker moren hans.", en: "He's visiting his (another man's) mother.", alt: ["Han besøker mora hans."], note: "Hans = some other man's. Not the subject's own." },
          { no: "Hun ringer søsteren sin.", en: "She's calling her (own) sister.", alt: ["Hun ringer søstera si."] },
        ],
      },
      {
        id: "min-bil",
        title: "Min bil eller bilen min?",
        en: "My car: min bil or bilen min?",
        tip:
          "There are two ways to say 'my car', and they don't mean quite the same thing. The everyday way puts the possessive after the noun, and the noun takes 'the': bilen min. The other way puts it in front, and the noun has no 'the': min bil. That one is for contrast or emphasis (det er min bil, ikke din), for set phrases (etter min mening, vår tur), and for more formal writing. The possessive agrees with the noun: min for en-words, mi for ei-words, mitt for et-words, mine for plurals: bilen min, boka mi, huset mitt, barna mine. In front, ei-words take min: min bok, but boka mi. Hans, hennes and deres never change. With an adjective, use den + adjective + 'the' form + possessive: den nye bilen min.",
        cards: [
          { no: "Bilen min er gammel.", map: "[S:Bilen min] [V:er] [R:gammel]", en: "My car is old.", note: "The everyday way: noun with 'the', then min." },
          { no: "Det er min bil, ikke din!", map: "[S:Det] [V:er] [R:min bil, ikke din]", en: "It's MY car, not yours!", note: "In front = contrast. The noun has no 'the': min bil, never 'min bilen'." },
          { no: "Boka mi ligger på bordet.", alt: ["Boken min ligger på bordet.", "Boka min ligger på bordet."], en: "My book is on the table.", note: "Ei-word → mi: boka mi. (With the en form: boken min.)" },
          { no: "Huset mitt er lite.", en: "My house is small.", note: "Et-word → mitt: huset mitt." },
          { no: "Barna mine er på skolen.", en: "My kids are at school.", note: "Plural → mine: barna mine." },
          { no: "Far min er fra Bergen.", alt: ["Faren min er fra Bergen."], en: "My dad is from Bergen.", note: "Some family words can skip 'the': far min, mor mi, bror min, søster mi. Faren min is just as common." },
          { no: "Den nye jobben min er spennende.", alt: ["Min nye jobb er spennende."], en: "My new job is exciting.", note: "With an adjective: den + nye + jobben + min. 'Min nye jobb' also works." },
          { no: "Er dette telefonen din?", alt: ["Er det telefonen din?", "Er dette mobilen din?"], en: "Is this your phone?" },
          { no: "Takk for hjelpen din.", en: "Thanks for your help." },
          { no: "Hennes bil er rød, men hans er blå.", alt: ["Bilen hennes er rød, men hans er blå."], en: "Her car is red, but his is blue.", note: "Contrast again, so the possessives go in front. Hans and hennes never change form." },
          { no: "Det er vår tur nå.", alt: ["Nå er det vår tur."], en: "It's our turn now.", note: "Set phrases keep the possessive in front: vår tur, min mening, etter min mening." },
        ],
      },
      {
        id: "leddsetning",
        title: "Fordi, hvis, når",
        en: "Linking ideas",
        tip:
          "Words like at (that), fordi (because), hvis (if), når (when), om (whether), mens (while) and selv om (even though) start a sub-clause. 'At' is the one English speakers trip on: it's simply 'that' in 'I know that…', 'she says that…'. English usually leaves 'that' out; Norwegian usually keeps 'at', though it can be dropped in speech. Inside it, the word order is subject, then 'ikke', then the verb. And when the sub-clause comes first, it counts as the first element, so the main clause starts with its verb: Hvis det regner, blir vi hjemme.",
        cards: [
          { no: "Jeg kommer ikke fordi jeg er syk.", map: "[S:Jeg] [V:kommer] [N:ikke] | [C:fordi] [S:jeg] [V:er] [R:syk]", en: "I'm not coming because I'm sick." },
          { no: "Hvis det regner, blir vi hjemme.", map: "[C:Hvis] [S:det] [V:regner] | [V:blir] [S:vi] [R:hjemme]", en: "If it rains, we'll stay home.", note: "Sub-clause first → the main clause starts with its verb: blir vi." },
          { no: "Når jeg er ferdig, ringer jeg deg.", map: "[C:Når] [S:jeg] [V:er] [R:ferdig] | [V:ringer] [S:jeg] [R:deg]", en: "When I'm done, I'll call you." },
          { no: "Jeg vet ikke om hun kommer.", map: "[S:Jeg] [V:vet] [N:ikke] | [C:om] [S:hun] [V:kommer]", en: "I don't know if she's coming.", note: "'Om' = whether. 'Hvis' is only for conditions." },
          { no: "Hun sier at hun er trøtt.", en: "She says she's tired.", alt: ["Hun sier hun er trøtt."] },
          { no: "Mens jeg lagde mat, ringte mamma.", map: "[C:Mens] [S:jeg] [V:lagde] [R:mat] | [V:ringte] [S:mamma]", en: "While I was cooking, mom called.", alt: ["Mens jeg laget mat, ringte mamma."] },
          { no: "Selv om det er kaldt, går vi på tur.", map: "[C:Selv om] [S:det] [V:er] [R:kaldt] | [V:går] [S:vi] [R:på tur]", en: "Even though it's cold, we're going hiking." },
          { no: "Jeg tror at du har rett.", en: "I think you're right.", alt: ["Jeg tror du har rett."], note: "'At' = 'that' (I think that you're right). Often dropped in speech, just like in English." },
          { no: "Jeg håper at du kommer.", en: "I hope you'll come.", alt: ["Jeg håper du kommer."], note: "Håper at… = hope that…. With 'at', the verb stays in the present: kommer." },
          { no: "Det er synd at du må dra.", en: "It's a shame you have to leave.", alt: ["Det er synd du må dra."] },
        ],
      },
    ],
  },
  {
    id: "spor",
    emoji: "❓",
    title: "Å stille spørsmål",
    en: "Asking questions",
    stage: "Stage 3 · Sentence structure",
    blurb:
      "How a Norwegian question is built and why, then how to ask properly in different settings: at home, at work, out and about, and the little tags (ikke sant?, eller?) that keep a conversation going.",
    primer: {
      intro:
        "Questions follow the same slot rule as every other sentence. Once you see that, they stop being a separate thing to memorize.",
      grammar: [
        {
          title: "Yes/no questions: the verb moves to slot 1",
          body: "A statement has the subject first and the verb second. Put the verb first and it becomes a question. There's no 'do': Du snakker norsk → Snakker du norsk? The verb in slot 1 is what tells the listener it's a question.",
          examples: [
            { no: "Du snakker norsk.", en: "You speak Norwegian.", map: "[S:Du] [V:snakker] [R:norsk]" },
            { no: "Snakker du norsk?", en: "Do you speak Norwegian?", map: "[V:Snakker] [S:du] [R:norsk]" },
          ],
        },
        {
          title: "Question words take slot 1, so the verb is second",
          body: "With hva, hvor, hvem, når, hvorfor, hvordan or hvilken, the question word fills slot 1, and the verb comes second as always. It's the ordinary verb-second rule, not a special question rule.",
          examples: [
            { no: "Hvor bor du?", en: "Where do you live?", map: "[X:Hvor] [V:bor] [S:du]" },
            { no: "Hvorfor kom du ikke?", en: "Why didn't you come?", map: "[X:Hvorfor] [V:kom] [S:du] [N:ikke]" },
          ],
        },
        {
          title: "Indirect questions go back to normal order",
          body: "When a question sits inside another sentence ('Do you know where…', 'I wonder if…'), it becomes a sub-clause: subject before verb, and ikke before the verb. 'Vet du hvor toalettet er?', never 'hvor er toalettet'. Yes/no questions inside a sentence use 'om' (if/whether).",
          examples: [
            { no: "Vet du hvor toalettet er?", en: "Do you know where the bathroom is?", map: "[V:Vet] [S:du] | [C:hvor] [S:toalettet] [V:er]" },
            { no: "Jeg lurer på om du har tid.", en: "I'm wondering if you have time.", map: "[S:Jeg] [V:lurer] [R:på] | [C:om] [S:du] [V:har] [R:tid]" },
          ],
        },
        {
          title: "The setting changes the wording, not the grammar",
          body: "With family, ask directly and warmly (Har du spist?). At work, soften it with kunne du, har du tid or hadde det vært mulig. With strangers, start with 'Unnskyld' and use an indirect question (Vet du hvor…?). Among friends, tag a statement with 'ikke sant?' or 'eller?'.",
          examples: [
            { no: "Kunne du se på dette?", en: "Could you take a look at this?" },
            { no: "Unnskyld, vet du hvor stasjonen er?", en: "Excuse me, do you know where the station is?" },
          ],
        },
      ],
      words: [
        { no: "hva", en: "what" },
        { no: "hvem", en: "who" },
        { no: "hvor", en: "where" },
        { no: "når", en: "when" },
        { no: "hvorfor", en: "why" },
        { no: "hvordan", en: "how" },
        { no: "hvilken", forms: "hvilket – hvilke", en: "which" },
        { no: "hvor mye", en: "how much" },
        { no: "hvor mange", en: "how many" },
        { no: "hvor lenge", en: "how long" },
        { no: "å lure på", en: "to wonder" },
        { no: "å spørre om", en: "to ask about; ask whether" },
      ],
    },
    lessons: [
      {
        id: "sporsmal",
        title: "Spørsmål",
        en: "Asking questions",
        tip:
          "For a yes/no question, put the verb first: Du snakker norsk → Snakker du norsk? No 'do' needed. For other questions, start with a question word, then the verb: Hvor bor du? Most question words start with hv-, pronounced as v: hva (what), hvor (where), hvem (who), hvorfor (why), hvordan (how), hvilken (which). The odd one out is når (when).",
        cards: [
          { no: "Snakker du norsk?", map: "[V:Snakker] [S:du] [R:norsk]", en: "Do you speak Norwegian?", note: "Verb first = a question. No 'do'." },
          { no: "Har du barn?", map: "[V:Har] [S:du] [R:barn]", en: "Do you have children?" },
          { no: "Hvor bor du?", map: "[X:Hvor] [V:bor] [S:du]", en: "Where do you live?", note: "Hv- is pronounced v: 'vor'." },
          { no: "Hva gjør du i morgen?", alt: ["Hva skal du gjøre i morgen?"], en: "What are you doing tomorrow?" },
          { no: "Når kommer dere?", map: "[X:Når] [V:kommer] [S:dere]", en: "When are you (all) coming?" },
          { no: "Hvem er det?", en: "Who is it?" },
          { no: "Hvorfor er du trøtt?", en: "Why are you sleepy?" },
          { no: "Hvordan sier man det?", en: "How do you say that?", note: "'Man' is the general 'you/one'." },
          { no: "Hvilken bil er din?", en: "Which car is yours?" },
          { no: "Hvor mye koster det?", en: "How much does that cost?" },
        ],
      },
      {
        id: "spor-familie",
        title: "Spørsmål hjemme",
        en: "Asking family",
        tip:
          "With family, questions are direct and warm. No softening needed: 'Har du spist?' is caring, not rude. Asking the whole household uses dere. Asking about someone else (Hvordan går det med mormor?) is how you keep up with the family.",
        cards: [
          { no: "Har du spist?", map: "[V:Har] [S:du] [R:spist]", en: "Have you eaten?" },
          { no: "Skal jeg hjelpe til?", map: "[V:Skal] [S:jeg] [R:hjelpe til]", en: "Shall I help out?" },
          { no: "Hvordan går det med mormor?", map: "[X:Hvordan] [V:går] [S:det] [R:med mormor]", en: "How's grandma doing?" },
          { no: "Kan jeg låne bilen?", map: "[V:Kan] [S:jeg] [R:låne bilen]", en: "Can I borrow the car?" },
          { no: "Hva skal vi spise i dag?", map: "[X:Hva] [V:skal] [S:vi] [R:spise i dag]", en: "What are we eating today?" },
          { no: "Er det noe jeg kan gjøre?", en: "Is there anything I can do?" },
          { no: "Hvor lenge har dere bodd her?", map: "[X:Hvor lenge] [V:har] [S:dere] [R:bodd her]", en: "How long have you lived here?" },
          { no: "Hvordan var det å vokse opp her?", en: "What was it like growing up here?", note: "A great question for older relatives. Then just listen." },
        ],
      },
      {
        id: "spor-jobb",
        title: "Spørsmål på jobben",
        en: "Asking at work",
        tip:
          "At work, Norwegians are direct but soften requests. 'Kunne du…?' (could you), 'Har du tid…?' (do you have time) and 'Hadde det vært mulig å…?' (would it be possible to) do the softening. The grammar is the same: verb first for yes/no, question word first otherwise.",
        cards: [
          { no: "Har du tid et øyeblikk?", alt: ["Har du et øyeblikk?", "Har du tid et lite øyeblikk?"], map: "[V:Har] [S:du] [R:tid et øyeblikk]", en: "Do you have a moment?" },
          { no: "Kunne du se på dette?", alt: ["Kan du se på dette?", "Kunne du sett på dette?"], map: "[V:Kunne] [S:du] [R:se på dette]", en: "Could you take a look at this?" },
          { no: "Hva synes du om forslaget?", map: "[X:Hva] [V:synes] [S:du] [R:om forslaget]", en: "What do you think of the proposal?", alt: ["Hva syns du om forslaget?"] },
          { no: "Hvem er ansvarlig for dette?", en: "Who's responsible for this?" },
          { no: "Er det greit om jeg tar fri på fredag?", alt: ["Er det greit at jeg tar fri på fredag?", "Er det greit hvis jeg tar fri på fredag?"], map: "[V:Er] [S:det] [R:greit] | [C:om] [S:jeg] [V:tar] [R:fri på fredag]", en: "Is it OK if I take Friday off?" },
          { no: "Har vi en frist på dette?", en: "Do we have a deadline for this?", alt: ["Har vi en frist for dette?"] },
          { no: "Hvordan vil du at vi skal gjøre det?", en: "How do you want us to do it?" },
          { no: "Hadde det vært mulig å flytte møtet?", en: "Would it be possible to move the meeting?", note: "The politest way to ask for a change." },
        ],
      },
      {
        id: "spor-indirekte",
        title: "Indirekte spørsmål",
        en: "Questions inside sentences",
        tip:
          "'Vet du hvor…?', 'Kan du si meg når…?', 'Jeg lurer på om…': when a question sits inside a sentence, its own word order goes back to normal, subject before verb, and ikke before the verb. This is the politest way to ask a stranger something, and the one English speakers get wrong most ('Vet du hvor er toalettet?').",
        cards: [
          { no: "Vet du hvor toalettet er?", map: "[V:Vet] [S:du] | [C:hvor] [S:toalettet] [V:er]", en: "Do you know where the bathroom is?", note: "Inside: hvor toalettet er (subject, then verb). Not 'hvor er toalettet'." },
          { no: "Kan du si meg når toget går?", map: "[V:Kan] [S:du] [R:si meg] | [C:når] [S:toget] [V:går]", en: "Can you tell me when the train leaves?" },
          { no: "Jeg lurer på om du har tid.", map: "[S:Jeg] [V:lurer] [R:på] | [C:om] [S:du] [V:har] [R:tid]", en: "I'm wondering if you have time.", note: "A yes/no question inside a sentence uses 'om'." },
          { no: "Vet du hva hun heter?", map: "[V:Vet] [S:du] | [C:hva] [S:hun] [V:heter]", en: "Do you know what her name is?" },
          { no: "Jeg vet ikke hvorfor han ikke kom.", map: "[S:Jeg] [V:vet] [N:ikke] | [C:hvorfor] [S:han] [N:ikke] [V:kom]", en: "I don't know why he didn't come.", note: "Two ikkes, two rules: after the verb in the main clause, before the verb inside." },
          { no: "Husker du hvor vi parkerte?", map: "[V:Husker] [S:du] | [C:hvor] [S:vi] [V:parkerte]", en: "Do you remember where we parked?" },
          { no: "Hun spurte hvem som kom.", en: "She asked who came.", note: "When hvem or hva is the subject of an indirect question, add 'som': hvem som kom, hva som skjedde." },
        ],
      },
      {
        id: "spor-ute",
        title: "Spørsmål ute",
        en: "Asking out and about",
        tip:
          "In shops, restaurants and on the street, open with 'Unnskyld' to get attention, then ask. 'Kan jeg få…?' is the standard way to ask for something. Indirect questions (Vet du hvor…?) are the polite way to ask strangers for directions.",
        cards: [
          { no: "Unnskyld, vet du hvor stasjonen er?", alt: ["Unnskyld, vet du hvor stasjonen ligger?"], en: "Excuse me, do you know where the station is?" },
          { no: "Kan jeg betale med kort?", map: "[V:Kan] [S:jeg] [R:betale med kort]", en: "Can I pay by card?" },
          { no: "Er denne plassen ledig?", alt: ["Er det ledig her?", "Er denne ledig?"], en: "Is this seat free?" },
          { no: "Kan jeg få regningen?", en: "Could I have the check?" },
          { no: "Har dere denne i en større størrelse?", en: "Do you have this in a bigger size?" },
          { no: "Hvor er nærmeste butikk?", alt: ["Hvor er den nærmeste butikken?"], en: "Where's the nearest store?" },
          { no: "Hvor mye koster denne?", en: "How much is this one?" },
          { no: "Går denne bussen til sentrum?", en: "Does this bus go downtown?" },
        ],
      },
      {
        id: "spor-haler",
        title: "Ikke sant? Eller?",
        en: "Tag questions",
        tip:
          "In conversation, Norwegians often make a statement and add a tag: 'ikke sant?' (right?), 'eller?' (or what?), or a negative question expecting agreement (Er det ikke fint her?). Answer a negative question with 'jo' if you agree it IS so: 'Er du ikke sulten?' 'Jo!'",
        cards: [
          { no: "Du kommer, ikke sant?", en: "You're coming, right?" },
          { no: "Skal vi gå, eller?", en: "Shall we go, or what?" },
          { no: "Er det ikke fint her?", map: "[V:Er] [S:det] [N:ikke] [R:fint her]", en: "Isn't it nice here?", note: "Agree with 'Jo!', not 'Ja!'." },
          { no: "Det var gøy, var det ikke?", alt: ["Det var gøy, ikke sant?"], en: "That was fun, wasn't it?", note: "In speech, 'ikke sant?' is more common than 'var det ikke?'." },
          { no: "Har du ikke hørt det?", en: "Haven't you heard?", note: "Answer: Jo (I have) or Nei (I haven't)." },
          { no: "Er du ikke sulten?", en: "Aren't you hungry?", note: "If you are: Jo!" },
        ],
      },
    ],
  },
  {
    id: "uttrykk",
    emoji: "💬",
    title: "Vanlige uttrykk",
    en: "Common sayings",
    stage: "Stage 4 · Sayings",
    blurb:
      "The fixed phrases Norwegians use every day: courtesy, sounding natural rather than textbook, false friends, and the sayings your family repeats.",
    primer: {
      intro:
        "Fixed phrases are learned whole, not built word by word. These are the small words that make your Norwegian sound natural rather than translated.",
      grammar: [
        {
          title: "Politeness without 'please'",
          body: "There's no everyday word for 'please'. Norwegians are polite through 'kan jeg få…', a friendly tone and a lot of 'takk'. 'Vær så snill' is only for asking a real favour.",
          examples: [
            { no: "Kan jeg få et glass vann?", en: "Could I have a glass of water?" },
            { no: "Takk for hjelpen!", en: "Thanks for the help!" },
          ],
        },
        {
          title: "'Takk for…' covers a lot",
          body: "Norwegians thank you for things English doesn't: the meal (takk for maten), the last time you met (takk for sist), today (takk for i dag).",
          examples: [{ no: "Takk for i dag!", en: "Thanks for today!" }],
        },
      ],
      words: [
        { no: "gjerne", en: "gladly, I'd like to" },
        { no: "selvfølgelig", en: "of course" },
        { no: "egentlig", en: "actually, really (when it comes down to it)" },
        { no: "faktisk", en: "in fact" },
        { no: "ganske", en: "quite, fairly" },
        { no: "veldig", en: "very" },
        { no: "litt", en: "a little" },
        { no: "nettopp", en: "just now; exactly" },
        { no: "absolutt", en: "absolutely" },
        { no: "dessverre", en: "unfortunately" },
        { no: "heldigvis", en: "fortunately" },
        { no: "sikkert", en: "probably, surely" },
      ],
    },
    lessons: [
      {
        id: "hoflig",
        title: "Takk og unnskyld",
        en: "Everyday courtesy",
        tip:
          "Norwegians say 'takk' constantly and 'please' almost never: there's no everyday word for it. Politeness comes from 'kan jeg få', 'vær så snill' for real requests, and a lot of thank-yous. 'Takk for maten', 'takk for sist' and 'takk for i dag' (thanks for today) round it out.",
        cards: [
          { no: "Tusen takk!", en: "Thanks a lot!", note: "Literally 'a thousand thanks'." },
          { no: "Det var så lite.", en: "Don't mention it. (lit. 'that was so little')", note: "A reply to 'takk'. Literally 'that was so little'." },
          { no: "Ingen årsak.", en: "You're welcome. (lit. 'no reason')" },
          { no: "Unnskyld!", en: "Excuse me! / Sorry!" },
          { no: "Det gjør ingenting.", en: "No worries. / It doesn't matter.", note: "The reply when someone says 'unnskyld'." },
          { no: "Vær så snill.", en: "Please. (a real request)", note: "Only for asking a favour, not for every request." },
          { no: "Lykke til!", en: "Good luck!" },
          { no: "God tur!", en: "Have a good trip!" },
          { no: "God bedring!", en: "Get well soon!" },
          { no: "Ha en fin dag!", en: "Have a nice day!" },
        ],
      },
      {
        id: "naturlig",
        title: "Si det som en nordmann",
        en: "Say it like a Norwegian",
        tip:
          "These phrases are all grammatically fine, but the textbook versions sound stiff. Notice where the possessive goes: Norwegians say 'bilen min' (the car mine), not 'min bil', unless they're stressing whose it is.",
        cards: [
          { no: "Hva heter du?", en: "What's your name?", note: "Not 'Hva er navnet ditt?'. That's understandable but sounds like a form." },
          { no: "Kan jeg få en kaffe?", en: "Could I have a coffee?", note: "'Kan jeg få...' is how you ask for things. 'Jeg vil ha' sounds blunt." },
          { no: "Jeg gleder meg.", en: "I'm looking forward to it.", note: "No English equivalent. Use it constantly: 'Jeg gleder meg til jul.'" },
          { no: "Jeg har lyst på is.", en: "I feel like having ice cream.", note: "'Lyst på' + a thing. 'Lyst til å' + an activity." },
          { no: "Jeg har lyst til å bade.", en: "I feel like going for a swim." },
          { no: "Beklager!", en: "I apologize! (formal sorry)", note: "'Unnskyld' is both 'excuse me' and the everyday 'sorry' (use it with family). 'Beklager' is a more formal 'I apologize / I'm sorry to say': 'Beklager, vi er utsolgt.'" },
          { no: "Det går fint.", en: "That's fine / that works." },
        ],
      },
      {
        id: "falske",
        title: "Falske venner",
        en: "False friends",
        tip:
          "These look like English and mean something else. Each one has caught a Norwegian-American at a family dinner. The verb trio matters most: 'synes' for opinions, 'tror' for beliefs or guesses, 'tenke' for the act of thinking (opinion-'tenker' is a spreading anglicism).",
        cards: [
          { no: "eventuelt", en: "possibly / if needed", note: "Not 'eventually'. That's 'etter hvert' or 'til slutt'." },
          { no: "etter hvert", en: "eventually / gradually" },
          { no: "aktuell", en: "relevant / current", note: "Not 'actual'. 'Actually' is 'faktisk' or 'egentlig'." },
          { no: "faktisk", en: "actually" },
          { no: "rar", en: "weird", note: "Not 'rare'. Rare is 'sjelden'." },
          { no: "sjelden", en: "rare / seldom" },
          { no: "gift", en: "married (also: poison!)", note: "'Er du gift?' means 'Are you married?'" },
          { no: "Jeg fryser.", en: "I'm cold.", note: "'Jeg fryser' is the standard way to say you feel cold. 'Jeg er kald' is also heard, but it can sound like a description of your body temperature or your personality." },
          { no: "Jeg synes det er fint.", en: "I think it's nice. (opinion)", alt: ["Jeg syns det er fint."], note: "Opinion = synes. 'Jeg tenker det er fint' is spreading from English, but 'synes' is the natural, uncontroversial choice." },
          { no: "Jeg tror det blir regn.", en: "I think it'll rain. (guess)", alt: ["Jeg tror det kommer til å regne."], note: "Guess or belief = tror." },
        ],
      },
      {
        id: "tenke",
        title: "Synes, tror, mener, tenker",
        en: "Four ways to say 'think'",
        tip:
          "English uses 'think' for everything; Norwegian splits it four ways. SYNES is your opinion or impression from experience: taste, judgement (Jeg synes filmen var bra). TROR is a belief or guess, something you're not sure is true (Jeg tror hun kommer). MENER is a considered view you'd argue for, and also 'to mean' (Jeg mener at skatten er for høy; Hva mener du med det?). TENKER is the activity of thinking: about something (tenke på), or planning (tenke å). In conversation, ask 'Hva synes du?' for an opinion, 'Hva tror du?' for a prediction, and 'Hva mener du?' for someone's view or what they meant. 'Jeg tenker at…' as an opinion is spreading from English and common at work, but for an opinion, 'synes' is always the safe choice.",
        cards: [
          { no: "Jeg synes filmen var bra.", alt: ["Jeg syns filmen var bra."], en: "I thought the movie was good.", note: "An opinion from your own experience → synes." },
          { no: "Hva synes du om maten?", alt: ["Hva syns du om maten?"], en: "What do you think of the food?", note: "Asking for someone's opinion or impression." },
          { no: "Jeg synes ikke det.", alt: ["Jeg syns ikke det.", "Det synes ikke jeg."], en: "I don't think so (in my opinion).", note: "Disagreeing with an opinion. For a guess, it's 'Det tror jeg ikke'." },
          { no: "Jeg tror hun kommer i morgen.", en: "I think she's coming tomorrow.", note: "A guess or belief you're not sure of → tror." },
          { no: "Hva tror du kommer til å skje?", en: "What do you think will happen?", alt: ["Hva tror du skjer?"], note: "Asking for a prediction." },
          { no: "Jeg mener at skatten er for høy.", en: "My view is that taxes are too high.", alt: ["Jeg mener skatten er for høy."], note: "A considered position you'd argue for → mener. Common in debates." },
          { no: "Hva mener du med det?", en: "What do you mean by that?", note: "Mene also means 'to mean'." },
          { no: "Jeg tenker mye på jobben.", en: "I think about work a lot.", note: "Thinking about something → tenke på." },
          { no: "Jeg tenkte å ringe mamma.", alt: ["Jeg tenkte på å ringe mamma."], en: "I was thinking of calling mom.", note: "Tenke å = plan to, intend to." },
          { no: "Tenk deg om før du bestemmer deg.", en: "Think it over before you decide.", note: "Tenke seg om = think something over." },
          { no: "Jeg tenker at vi burde vente.", alt: ["Jeg synes vi burde vente.", "Jeg tenker vi bør vente."], en: "I'm thinking we should wait.", note: "Common in meetings and spreading. 'Jeg synes vi burde vente' is the classic version." },
        ],
      },
      {
        id: "lyst",
        title: "Synes, tror eller har lyst?",
        en: "Synes vs tror vs har lyst",
        tip:
          "English says 'I think' and 'I want' for things Norwegian keeps apart. SYNES is what you think of something you've experienced: an opinion, a taste, a feeling (Jeg synes kaken er god, because you've tasted it). TROR is what you guess or believe is true (Jeg tror kaken er god, but you haven't tried it). HA LYST is what you want or feel like: lyst på + a thing (lyst på kaffe), lyst til å + an activity (lyst til å bade). It's softer and more common than 'vil'. Quick test: experienced it? synes. Guessing? tror. Wanting it? har lyst.",
        cards: [
          { no: "Jeg synes kaken er god.", alt: ["Jeg syns kaken er god.", "Jeg synes kaka er god.", "Jeg syns kaka er god."], en: "I think the cake is good (I've tasted it).", note: "You've tried it → synes." },
          { no: "Jeg tror kaken er god.", alt: ["Jeg tror kaka er god."], en: "I think the cake is good (I'm guessing).", note: "You haven't tried it → tror." },
          { no: "Jeg har lyst på kake.", alt: ["Jeg har lyst på et stykke kake.", "Jeg har lyst på en kake."], en: "I feel like (having) cake.", note: "Wanting a thing → lyst på." },
          { no: "Jeg har lyst til å smake.", alt: ["Jeg vil gjerne smake."], en: "I'd like to taste it.", note: "Wanting to do something → lyst til å." },
          { no: "Har du lyst på kaffe?", en: "Do you feel like some coffee?" },
          { no: "Har du lyst til å bli med?", en: "Would you like to come along?" },
          { no: "Jeg har ikke lyst.", en: "I don't feel like it." },
          { no: "Jeg har mer lyst til å bli hjemme.", alt: ["Jeg vil heller bli hjemme.", "Jeg har heller lyst til å bli hjemme."], en: "I'd rather stay home." },
          { no: "Synes du det er kaldt?", alt: ["Syns du det er kaldt?"], en: "Do you find it cold?", note: "Asking how something feels to them → synes." },
          { no: "Tror du det blir sol i morgen?", en: "Do you think it'll be sunny tomorrow?", note: "Asking for a guess → tror." },
          { no: "Jeg tror jeg har lyst på pizza.", en: "I think I feel like pizza.", note: "Both at once: a guess (tror) about a want (lyst på)." },
        ],
      },
      {
        id: "ordtak",
        title: "Ordtak",
        en: "Sayings everyone knows",
        tip:
          "Every family has its sayings, and Norwegian ones come out at every meal. Recognizing them makes you feel at home. Using one at the right moment makes your family laugh.",
        cards: [
          { no: "Det ordner seg.", en: "It'll work out." },
          { no: "Det går over.", en: "It'll pass." },
          { no: "Ta det med ro!", en: "Take it easy!" },
          { no: "Borte bra, men hjemme best.", en: "Away is nice, but home is best." },
          { no: "Øvelse gjør mester.", en: "Practice makes perfect." },
          { no: "Bedre sent enn aldri.", en: "Better late than never." },
          { no: "Alle gode ting er tre.", en: "All good things come in threes." },
          { no: "Den som venter på noe godt, venter ikke forgjeves.", en: "Good things come to those who wait." },
          { no: "Smaken er som baken, den er delt.", en: "To each their own.", note: "Literally 'taste is like the backside: it's split'. Cheeky but family-friendly." },
        ],
      },
    ],
  },
  {
    id: "samtalekit",
    emoji: "🗨️",
    title: "Samtalen",
    en: "Conversation kit",
    stage: "Stage 5 · Conversation",
    blurb:
      "What people really say to keep a conversation alive: short reactions, follow-up questions, and asking back. Start here before any topic.",
    primer: {
      intro:
        "Real conversations are mostly small reactions and questions back. Learn these first and every other topic gets easier.",
      grammar: [
        {
          title: "Short reactions keep people talking",
          body: "Norwegians react with tiny words: å ja, jaså, seriøst, herlig. 'Nei' often isn't 'no' at all. It's surprise or delight: 'Nei, så gøy!' means 'Oh, how fun!'",
          examples: [
            { no: "Å ja? Fortell!", en: "Oh yeah? Tell me!" },
            { no: "Nei, så gøy!", en: "Oh, how fun!" },
          ],
        },
        {
          title: "Ask back: Enn du? Hva med deg?",
          body: "After you answer, hand the question back. 'Enn du?' and 'Hva med deg?' both mean 'And you?'. A 'da' at the end makes a question softer and more curious: 'Hvordan var det, da?'",
          examples: [
            { no: "Bare bra, takk. Enn du?", en: "Fine, thanks. And you?" },
            { no: "Hva gjorde du i helga, da?", en: "So what did you do over the weekend?" },
          ],
        },
        {
          title: "Follow-ups: what happened, how did it go",
          body: "Two follow-ups carry most stories: 'Hva skjedde?' (what happened) and 'Hvordan gikk det?' (how did it go). Both use past tense because the story already happened.",
          examples: [
            { no: "Hva skjedde da?", en: "What happened then?" },
            { no: "Hvordan gikk det med intervjuet?", en: "How did the interview go?" },
          ],
        },
      ],
      words: [
        { no: "herlig", en: "lovely, great" },
        { no: "seriøst", en: "seriously" },
        { no: "akkurat", en: "exactly; just now" },
        { no: "uansett", en: "anyway, regardless" },
        { no: "forresten", en: "by the way" },
        { no: "jaså", en: "oh really, is that so" },
        { no: "stemmer", en: "that's right" },
        { no: "leit", en: "sad, unfortunate", note: "Det var leit = that's too bad." },
      ],
    },
    lessons: [
      {
        id: "samtale",
        title: "Hold samtalen i gang",
        en: "Keep the conversation going",
        tip:
          "Fluency is mostly knowing how to keep going when you're stuck. 'Hva heter ... på norsk?' is the most useful sentence in this course. Ask your family it all the time, and they'll teach you without noticing.",
        cards: [
          { no: "Hva heter det på norsk?", en: "What's that called in Norwegian?" },
          { no: "Hva betyr det?", en: "What does that mean?" },
          { no: "Kan du si det igjen?", en: "Can you say that again?" },
          { no: "Kan du snakke litt saktere?", alt: ["Kan du snakke litt langsommere?"], en: "Could you speak a little slower?" },
          { no: "Hva mener du?", en: "What do you mean?" },
          { no: "Jeg skjønner.", en: "I get it.", alt: ["Jeg forstår."] },
          { no: "Jeg er enig.", en: "I agree." },
          { no: "Jeg er uenig.", en: "I disagree." },
          { no: "Det kommer an på.", en: "It depends." },
          { no: "Det spiller ingen rolle.", en: "It doesn't matter." },
        ],
      },
      {
        id: "reaksjoner",
        title: "Reaksjoner",
        en: "Reactions",
        tip:
          "Listening out loud is half of a Norwegian conversation. A quick 'å ja?' or 'seriøst?' tells the other person to keep going. And watch for 'nei' at the start: 'Nei, så gøy!' is pure delight, not a no.",
        cards: [
          { no: "Å ja?", en: "Oh yeah?", note: "Rising tone: 'go on, I'm listening'." },
          { no: "Seriøst?", en: "Seriously?" },
          { no: "Nei, så gøy!", en: "Oh, how fun!", note: "Nei here is surprise, not 'no'." },
          { no: "Så kjedelig.", en: "What a bummer.", note: "Kjedelig = boring, but also 'too bad' about small letdowns." },
          { no: "Det var leit å høre.", en: "Sorry to hear that.", alt: ["Så leit å høre."], note: "The kind response to bad news." },
          { no: "Så bra for deg!", en: "Good for you!" },
          { no: "Hva skjedde da?", en: "What happened then?" },
          { no: "Fortell!", en: "Tell me!" },
          { no: "Det skjønner jeg godt.", en: "I totally get that.", note: "Godt adds 'completely'." },
          { no: "Stemmer.", en: "That's right." },
          { no: "Akkurat.", en: "Exactly." },
          { no: "Herlig!", en: "Lovely! / Great!" },
          { no: "Så synd!", en: "What a shame!", note: "The everyday 'that's a pity'." },
        ],
      },
      {
        id: "sporre-tilbake",
        title: "Svar og spør tilbake",
        en: "Answer, then ask back",
        tip:
          "The rule for keeping any conversation going: answer in a full sentence, add one detail, and hand a question back. Each card here is something a relative says to you. Reply the way a Norwegian would.",
        cards: [
          { no: "Bare bra, takk! Hva med deg?", en: "Just fine, thanks! How about you?", cue: "Hvordan går det?", cueEn: "How's it going?" },
          { no: "Ikke så mye. Jeg har jobbet hjemmefra. Enn du?", en: "Not much. I've been working from home. You?", cue: "Hva har du gjort i dag?", cueEn: "What have you done today?" },
          { no: "Nei, så bra! Gratulerer!", en: "Oh, great! Congratulations!", cue: "Jeg har fått ny jobb!", cueEn: "I got a new job!" },
          { no: "Så leit. Er du bedre nå?", en: "That's too bad. Are you better now?", cue: "Jeg har vært syk hele uka.", cueEn: "I've been sick all week." },
          { no: "Så koselig! Hvordan var det?", en: "How nice! How was it?", cue: "Vi var på hytta i helga.", cueEn: "We were at the cabin over the weekend." },
          { no: "Seriøst? Hva skjedde?", en: "Seriously? What happened?", cue: "Jeg mistet telefonen min i går.", cueEn: "I lost my phone yesterday." },
          { no: "Å ja? Hvem så du?", en: "Oh yeah? Who did you see?", cue: "Jeg var på konsert i går.", cueEn: "I was at a concert yesterday." },
          { no: "Helt fantastisk. Vi var i Italia i to uker.", en: "Absolutely fantastic. We were in Italy for two weeks.", cue: "Hvordan var ferien?", cueEn: "How was the holiday?" },
        ],
      },
    ],
  },
  {
    id: "vaeret",
    emoji: "☀️",
    title: "Været",
    en: "The weather",
    stage: "Stage 5 · Conversation",
    blurb:
      "Norway's favorite small talk. Say what it's like, chat about the forecast, then compare winters and seasons in longer sentences.",
    primer: {
      intro: "Weather talk runs on 'det': det regner, det er kaldt, det blir sol. Learn the pattern once and you can talk weather all year.",
      grammar: [
        {
          title: "'Det er' + adjective with -t",
          body: "Weather and situations use 'det er' with the adjective in its -t form: det er kaldt, det er varmt, det er glatt.",
          examples: [
            { no: "Det er kaldt i dag.", en: "It's cold today." },
            { no: "Det var varmt i går.", en: "It was warm yesterday." },
          ],
        },
        {
          title: "Weather verbs take 'det' as the subject",
          body: "Like English 'it rains', the weather happens to 'det': det regner, det snør, det blåser (it's windy). Nobody is doing it, so det fills the subject slot.",
          examples: [
            { no: "Det blåser mye i dag.", en: "It's really windy today." },
            { no: "Det har snødd hele natta.", en: "It's been snowing all night." },
          ],
        },
        {
          title: "Forecasts: det blir, det er meldt",
          body: "'Det blir' = it's going to be. It's the everyday future of 'det er' (det er kaldt → det blir kaldt). 'Det skal bli' = it's supposed to be, according to the forecast. 'Det er meldt' = it's forecast.",
          examples: [
            { no: "Det blir sol i morgen.", en: "It'll be sunny tomorrow." },
            { no: "Det er meldt regn i helga.", en: "Rain is forecast for the weekend." },
          ],
        },
      ],
      words: [
        { no: "været", en: "the weather" },
        { no: "regn", en: "rain" },
        { no: "snø", en: "snow" },
        { no: "vind", en: "wind" },
        { no: "sola", en: "the sun", note: "Also solen." },
        { no: "varm", en: "warm" },
        { no: "kald", en: "cold" },
        { no: "en værmelding", en: "a weather forecast" },
        { no: "overskyet", en: "cloudy" },
        { no: "tåke", en: "fog" },
        { no: "minusgrader", en: "degrees below zero" },
      ],
    },
    lessons: [
      {
        id: "vaer",
        title: "Været",
        en: "The weather",
        tip:
          "Weather is Norway's default small talk, the way sports are in the US. And the proverb everyone eventually says to you: there's no bad weather, only bad clothes.",
        cards: [
          { no: "For et vær!", en: "What weather!" },
          { no: "Det regner.", en: "It's raining." },
          { no: "Det snør.", en: "It's snowing." },
          { no: "Det er pent vær i dag.", en: "The weather is nice today.", alt: ["Det er fint vær i dag."] },
          { no: "Sola skinner.", en: "The sun is shining.", alt: ["Solen skinner."] },
          { no: "Det er glatt ute.", en: "It's icy out.", note: "Glatt = slippery. Every winter warning." },
          { no: "Det finnes ikke dårlig vær, bare dårlige klær.", en: "There's no bad weather, only bad clothes." },
        ],
      },
      {
        id: "vaer-prat",
        title: "Værprat",
        en: "Weather small talk",
        tip:
          "Weather is the safest opener in Norway: at the door, in the shop, on the phone with family. Answer with a fact and something you'll do about it. Norway uses Celsius: 20 degrees is about 68°F, minus 10 is about 14°F.",
        cards: [
          { no: "Ja, det har regnet hele dagen.", en: "Yeah, it's rained all day.", cue: "For et vær, hva?", cueEn: "What weather, huh?" },
          { no: "Det er sol og tjue grader.", alt: ["Det er sol og 20 grader."], en: "It's sunny and twenty degrees.", cue: "Hvordan er været hos dere?", cueEn: "How's the weather where you are?" },
          { no: "Ja, værmeldingen sier sol.", en: "Yes, the forecast says sun.", cue: "Skal det bli fint i helga?", cueEn: "Is it going to be nice this weekend?" },
          { no: "Ja, det er minus ti. Ta på deg lue!", en: "Yes, it's minus ten. Put a hat on!", cue: "Er det kaldt ute?", cueEn: "Is it cold out?" },
          { no: "Nei, ikke ennå. Det har bare vært grått og vått.", alt: ["Nei, ikke enda. Det har bare vært grått og vått."], en: "No, not yet. It's just been gray and wet.", cue: "Har dere fått snø ennå?", cueEn: "Have you had snow yet?" },
          { no: "Ja, jeg holdt på å blåse bort!", en: "Yeah, I nearly blew away!", cue: "Det blåser noe voldsomt i dag.", cueEn: "It's blowing like crazy today.", note: "Holdt på å = nearly." },
          { no: "Det er meldt regn i morgen.", en: "Rain is forecast for tomorrow." },
          { no: "Det blir kaldere i kveld.", en: "It's going to get colder tonight." },
          { no: "Det klarner opp.", en: "It's clearing up." },
        ],
      },
      {
        id: "vaer-mer",
        title: "Mer om været",
        en: "Weather, in longer sentences",
        tip:
          "Now link weather to your life: when you were little, what you'll do if it's nice, how California compares. Watch the verb: when a time, place or whole clause comes first, the verb comes next.",
        cards: [
          { no: "Da jeg var liten, hadde vi mye mer snø.", en: "When I was little, we had a lot more snow.", note: "Da-clause first → the verb (hadde) right after it." },
          { no: "Hvis det er fint i morgen, går vi på tur.", en: "If it's nice tomorrow, we'll go hiking." },
          { no: "Selv om det regnet, hadde vi det kjempegøy.", en: "Even though it rained, we had a great time." },
          { no: "Det har vært en utrolig varm sommer i år.", en: "It's been an incredibly warm summer this year." },
          { no: "I California regner det nesten aldri.", en: "In California it almost never rains.", note: "Place first → verb second: regner det." },
          { no: "Jeg savner faktisk snøen.", en: "I actually miss the snow." },
          { no: "Det er så mørkt om vinteren at man blir sliten.", en: "It's so dark in winter that you get tired.", note: "Man = 'you' in general. Så ... at = so ... that." },
          { no: "Det er varmt og tørt nesten hele året.", en: "It's warm and dry almost all year.", cue: "Hvordan er været i California?", cueEn: "What's the weather like in California?" },
          { no: "Ja, men det tar tid å venne seg til mørket.", en: "Yes, but it takes time to get used to the dark.", cue: "Liker du vinteren i Norge?", cueEn: "Do you like winter in Norway?" },
          { no: "Klimaet har endret seg mye de siste årene.", en: "The climate has changed a lot in recent years." },
        ],
      },
    ],
  },
  {
    id: "familie",
    emoji: "👨‍👩‍👧‍👦",
    title: "Familien",
    en: "Talking with family",
    stage: "Stage 5 · Conversation",
    blurb:
      "Who's who, arriving at the door, the dinner table, catching up, and how Norwegians say 'love you'. Dialogue lessons have you answer what a relative says.",
    primer: {
      intro:
        "Before the family conversations: the grammar you'll use most with relatives, and the words for family life.",
      grammar: [
        {
          title: "Possessives go after the noun",
          body: "Mora mi, faren min, søstera mi, broren min (or moren min, søsteren min). The noun takes 'the' and the possessive follows. 'Min' in front (min bror) stresses whose it is.",
          examples: [
            { no: "Mora mi bor i Bergen.", en: "My mom lives in Bergen." },
            { no: "Faren min heter Ole.", en: "My dad is called Ole." },
          ],
        },
        {
          title: "'Hos' means at someone's place",
          body: "Hos mormor = at grandma's. There's no English single word for it, and it comes up at every family visit.",
          examples: [{ no: "Vi spiser middag hos mormor.", en: "We're having dinner at grandma's." }],
        },
        {
          title: "Du or dere",
          body: "Du is one person, dere is more than one. Asking a whole household 'Hvordan har dere det?' is warmer than asking just one person.",
          examples: [{ no: "Kommer dere i morgen?", en: "Are you (all) coming tomorrow?" }],
        },
      ],
      words: [
        { no: "å besøke", forms: "besøker – besøkte – har besøkt", en: "to visit" },
        { no: "å savne", forms: "savner – savnet – har savnet", en: "to miss (someone)" },
        { no: "å feire", forms: "feirer – feiret – har feiret", en: "to celebrate" },
        { no: "å ringe", forms: "ringer – ringte – har ringt", en: "to call (phone)" },
        { no: "å hilse på", en: "to say hello to, greet" },
        { no: "en bursdag", en: "a birthday" },
        { no: "et bryllup", en: "a wedding" },
        { no: "en konfirmasjon", en: "a confirmation", note: "A big family celebration in the year you turn 15, religious or civil (humanist)." },
        { no: "et familieselskap", en: "a family party" },
        { no: "et besøk", en: "a visit" },
        { no: "en gave", en: "a present" },
        { no: "sammen", en: "together" },
      ],
    },
    lessons: [
      {
        id: "naer",
        title: "De nærmeste",
        en: "Close family",
        tip:
          "Norwegian grandparents are precise: mormor is your mother's mother, farmor your father's mother, and the same pattern gives morfar and farfar. 'Søsken' (siblings) is an everyday word: 'Har du søsken?'",
        cards: [
          { no: "mamma", en: "mom", alt: ["mor"] },
          { no: "pappa", en: "dad", alt: ["far"] },
          { no: "foreldre", en: "parents" },
          { no: "søsken", en: "siblings" },
          { no: "bror", en: "brother" },
          { no: "søster", en: "sister" },
          { no: "besteforeldre", en: "grandparents" },
          { no: "mormor", en: "grandma (mom's mom)" },
          { no: "farmor", en: "grandma (dad's mom)" },
          { no: "morfar", en: "grandpa (mom's dad)" },
          { no: "farfar", en: "grandpa (dad's dad)" },
          { no: "Har du søsken?", en: "Do you have siblings?" },
        ],
      },
      {
        id: "storfamilien",
        title: "Storfamilien",
        en: "Extended family & in-laws",
        tip:
          "In-laws (your partner's family) start with 'sviger-': svigermor, svigerfar, svigerinne. A brother-in-law is 'svoger'. Cousins come in two genders, fetter and kusine, and 'søskenbarn' covers both. 'Samboer' (live-in partner) is normal: lots of Norwegian couples with kids never marry.",
        cards: [
          { no: "tante", en: "aunt" },
          { no: "onkel", en: "uncle" },
          { no: "fetter", en: "cousin (male)" },
          { no: "kusine", en: "cousin (female)" },
          { no: "søskenbarn", en: "cousin (any)" },
          { no: "nevø", en: "nephew" },
          { no: "niese", en: "niece" },
          { no: "svigermor", en: "mother-in-law" },
          { no: "svigerfar", en: "father-in-law" },
          { no: "svoger", en: "brother-in-law" },
          { no: "svigerinne", en: "sister-in-law" },
          { no: "samboer", en: "live-in partner" },
          { no: "kjæreste", en: "boyfriend / girlfriend" },
          { no: "barnebarn", en: "grandchild" },
        ],
      },
      {
        id: "dora",
        title: "Ved døra",
        en: "Arriving at the family's",
        tip:
          "Your first conversation in the door, every visit. These are replies: you'll hear what a relative says, and answer. 'Takk for at jeg fikk komme' (thanks for letting me come) is the polite goodbye after a visit.",
        cards: [
          { no: "Takk! Så hyggelig å se dere!", en: "Thanks! So nice to see you all!", cue: "Hei! Kom inn, kom inn!", cueEn: "Hi! Come in, come in!" },
          { no: "Den var lang, men fin.", en: "It was long, but nice.", cue: "Hvordan var turen?", cueEn: "How was the trip?", note: "'Turen' is an en-word, so 'it' is 'den'." },
          { no: "Ja takk, gjerne.", en: "Yes please, I'd love some.", cue: "Vil du ha kaffe?", cueEn: "Do you want coffee?" },
          { no: "Jeg blir i to uker.", en: "I'm staying for two weeks.", cue: "Hvor lenge blir du?", cueEn: "How long are you staying?" },
          { no: "Det går bra, men det er travelt.", en: "It's going well, but it's busy.", cue: "Hvordan går det med jobben?", cueEn: "How's work going?" },
          { no: "Takk, jeg øver hver dag.", en: "Thanks, I practice every day.", cue: "Du snakker jo godt norsk!", cueEn: "You speak good Norwegian!" },
          { no: "Ja, jeg er skrubbsulten!", en: "Yes, I'm starving!", cue: "Er du sulten?", cueEn: "Are you hungry?" },
          { no: "Takk for at jeg fikk komme.", en: "Thanks for having me.", cue: "Takk for at du kom!", cueEn: "Thanks for coming!" },
        ],
      },
      {
        id: "middag",
        title: "Rundt middagsbordet",
        en: "Around the dinner table",
        tip:
          "The one rule you can't skip: when you get up from the table, say 'Takk for maten!' to whoever cooked. They answer 'Velbekomme!'. People notice if you don't say it.",
        cards: [
          { no: "Maten er klar!", en: "Food's ready!" },
          { no: "Vær så god!", en: "Here you go! / Dig in!", alt: ["Værsågod!"], note: "Said when you hand something over or call people to eat." },
          { no: "Forsyn dere!", en: "Help yourselves!" },
          { no: "Kan du sende saltet?", en: "Can you pass the salt?" },
          { no: "Det smaker kjempegodt.", en: "This tastes really good." },
          { no: "Vil du ha mer?", en: "Do you want more?" },
          { no: "Nei takk, jeg er mett.", en: "No thanks, I'm full.", cue: "Vil du ha mer?", cueEn: "Do you want more?" },
          { no: "Skål!", en: "Cheers!" },
          { no: "Takk for maten!", en: "Thanks for the meal!", note: "Say it every time, when you leave the table." },
          { no: "Velbekomme!", cue: "Takk for maten!", cueEn: "Thanks for the meal!", en: "You're welcome! (reply to 'takk for maten')", alt: ["Vel bekomme!"] },
        ],
      },
      {
        id: "prat",
        title: "Lenge siden!",
        en: "Catching up",
        tip:
          "'Takk for sist' (literally 'thanks for last time') is what you say the first time you see someone again after meeting them before. It's polite and very Norwegian. Use it with every relative at the door.",
        cards: [
          { no: "Lenge siden!", en: "Long time no see!", alt: ["Lenge siden sist!"] },
          { no: "Takk for sist!", en: "Good to see you again!", note: "Literally 'thanks for last time'. The standard greeting for someone you've met before." },
          { no: "Hvordan har dere det?", en: "How are you all doing?", note: "'Dere' is plural you, for the whole household." },
          { no: "Bare bra, takk. Og du?", en: "Good, thanks. And you?", cue: "Hvordan går det?", cueEn: "How's it going?" },
          { no: "Hva har du drevet med?", en: "What have you been up to?" },
          { no: "Hils tante fra meg!", en: "Say hi to auntie from me!", alt: ["Hils til tante fra meg!"] },
          { no: "Vi savner dere.", en: "We miss you (all)." },
          { no: "Gratulerer med dagen!", en: "Happy birthday!", note: "Literally 'congratulations with the day'." },
          { no: "God jul og godt nyttår!", en: "Merry Christmas and Happy New Year!" },
          { no: "Kos dere!", en: "Have a nice time!" },
        ],
      },
      {
        id: "glad",
        title: "Glad i deg",
        en: "Love you, family",
        tip:
          "'Jeg er glad i deg' is the everyday love you say to parents, kids, grandparents and close friends. 'Jeg elsker deg' is stronger and mostly romantic. Ending a call with 'glad i deg!' is completely normal.",
        cards: [
          { no: "Jeg er så glad i deg.", en: "I love you so much. (family)", note: "Use this with family. 'Elsker deg' is mainly romantic, though many parents say it to their kids too." },
          { no: "Jeg elsker deg.", en: "I love you. (romantic)" },
          { no: "Jeg er stolt av deg.", en: "I'm proud of you." },
          { no: "Jeg tenker på deg.", en: "I'm thinking of you." },
          { no: "Ta vare på deg selv.", en: "Take care of yourself." },
          { no: "Gi meg en klem!", en: "Give me a hug!" },
          { no: "Vi ses snart!", en: "See you soon!" },
          { no: "Ha det bra!", en: "Bye, take care!", alt: ["Ha det!"] },
        ],
      },
    ],
  },
  {
    id: "hverdag",
    emoji: "🏔️",
    title: "Hverdagsprat",
    en: "Everyday conversation",
    stage: "Stage 5 · Conversation",
    blurb:
      "Small talk, cabin trips and 'koselig', and climbing talk for when you go out with family.",
    primer: {
      intro: "The words and patterns behind small talk: time, plans and getting out into nature.",
      grammar: [
        {
          title: "Telling time works from the half hour",
          body: "'Halv tre' is half TO three: 2:30. 'Kvart over' is quarter past, 'kvart på' quarter to.",
          examples: [
            { no: "Klokka er halv tre.", en: "It's 2:30." },
            { no: "Vi møtes kvart over fem.", en: "We're meeting at quarter past five." },
          ],
        },
        {
          title: "Going out: på tur, på ski, på hytta",
          body: "Outdoor life mostly uses 'på': gå på tur (go hiking), gå på ski (go skiing), dra på hytta (go to the cabin).",
          examples: [{ no: "Skal vi gå på tur i helga?", en: "Shall we go hiking this weekend?" }],
        },
      ],
      words: [
        { no: "et fjell", en: "a mountain" },
        { no: "en skog", en: "a forest" },
        { no: "en sjø", en: "a lake; the sea" },
        { no: "en tur", en: "a trip, hike, walk" },
        { no: "helga", en: "the weekend", note: "Also helgen." },
        { no: "ei hytte", en: "a cabin", note: "Also en hytte." },
        { no: "en peis", en: "a fireplace" },
        { no: "koselig", en: "cozy, nice" },
      ],
    },
    lessons: [
      {
        id: "smaprat",
        title: "Småprat",
        en: "Small talk",
        tip:
          "Norwegians are slow to start small talk with strangers, but once you're introduced, these questions come quickly. Answer with a full sentence and a question back, and the conversation keeps going.",
        cards: [
          { no: "Jeg jobber mye og klatrer i helgene.", en: "I work a lot and climb on weekends.", cue: "Hva driver du med for tiden?", cueEn: "What are you up to these days?" },
          { no: "Ja, mange ganger. Familien min bor her.", en: "Yes, many times. My family lives here.", cue: "Har du vært i Norge før?", cueEn: "Have you been to Norway before?" },
          { no: "Jeg liker å klatre og gå på tur.", en: "I like climbing and hiking.", cue: "Hva liker du å gjøre på fritiden?", cueEn: "What do you like to do in your free time?" },
          { no: "Gjerne! Når passer det for deg?", en: "Sure! When works for you?", cue: "Skal vi ta en kaffe en dag?", cueEn: "Shall we grab a coffee some day?" },
          { no: "Nei, jeg rakk det ikke.", en: "No, I didn't have time.", cue: "Så du kampen i går?", cueEn: "Did you see the game yesterday?" },
          { no: "Den var kjempefin, takk!", en: "It was great, thanks!", cue: "Hvordan var helga?", cueEn: "How was the weekend?" },
          { no: "Jeg har lært litt hjemme, men jeg vil bli flinkere.", en: "I learned some at home, but I want to get better.", cue: "Hvor har du lært norsk?", cueEn: "Where did you learn Norwegian?" },
        ],
      },
      {
        id: "hytta",
        title: "På hytta og på tur",
        en: "Cabin & outdoors",
        tip:
          "'Koselig' is the core Norwegian word: cozy, nice, pleasant, warm, all at once. A cabin weekend is koselig. Your aunt's living room is koselig. 'Å kose seg' means to have a nice, relaxed time.",
        cards: [
          { no: "Vi skal på hytta.", en: "We're going to the cabin.", alt: ["Vi skal på hytten."] },
          { no: "Skal vi gå en tur?", en: "Shall we go for a walk?" },
          { no: "gå på ski", en: "to go skiing", note: "Literally 'walk on skis'. Cross-country is the default." },
          { no: "Ut på tur, aldri sur.", en: "Out on a hike, never grumpy.", note: "A saying every Norwegian kid hears." },
          { no: "matpakke", en: "packed lunch" },
          { no: "Kan du tenne i peisen?", en: "Can you light the fireplace?" },
          { no: "Så koselig!", en: "How cozy! / How nice!" },
          { no: "Vi koser oss.", en: "We're having a lovely time." },
          { no: "utsikt", en: "view" },
        ],
      },
      {
        id: "klatring",
        title: "Klatring",
        en: "Climbing",
        tip:
          "For when the family wants to know what you do on weekends, or comes along to the crag. Norway has world-class climbing, from Flatanger to the walls around Oslo.",
        cards: [
          { no: "klatre", en: "to climb" },
          { no: "buldre", en: "to boulder" },
          { no: "tau", en: "rope" },
          { no: "sele", en: "harness" },
          { no: "klatresko", en: "climbing shoes" },
          { no: "sikre", en: "to belay" },
          { no: "Jeg klatrer tre ganger i uka.", en: "I climb three times a week.", alt: ["Jeg klatrer tre ganger i uken."] },
          { no: "Ruta er vanskelig.", en: "The route is hard.", alt: ["Ruten er vanskelig."] },
          { no: "Det var tungt!", en: "That was tough!", note: "Tungt = heavy. Used for anything physically hard." },
          { no: "Jeg er sliten.", en: "I'm tired." },
          { no: "Pass på!", en: "Watch out!" },
        ],
      },
    ],
  },
  {
    id: "dagen",
    emoji: "🏠",
    title: "Hverdagen",
    en: "Everyday life",
    stage: "Stage 5 · Conversation",
    blurb:
      "Your day, your routines, work and weekends: what you say when someone asks 'how was your day?', then longer answers with pleier å, mens and når.",
    primer: {
      intro: "The verbs and patterns for talking about an ordinary day: what you usually do, what you did today, and what's next.",
      grammar: [
        {
          title: "Pleier å = usually",
          body: "'Pleier å' + infinitive says what you usually do. It's the most natural way to talk about routines: Jeg pleier å trene om morgenen. In the past, 'pleide å' means 'used to'.",
          examples: [
            { no: "Jeg pleier å stå opp tidlig.", en: "I usually get up early." },
            { no: "Vi pleide å spise middag sammen.", en: "We used to eat dinner together." },
          ],
        },
        {
          title: "Time first, then the verb",
          body: "Etter jobb, om morgenen, i helga: when a time phrase starts the sentence, the verb comes next and the subject after it (the V2 rule).",
          examples: [
            { no: "Etter jobb trener jeg.", en: "After work I work out." },
            { no: "I helga sover jeg lenge.", en: "Over the weekend I sleep in." },
          ],
        },
        {
          title: "Har jobbet (today) vs jobbet (yesterday)",
          body: "For today or 'so far', use har + the past participle: Jeg har jobbet mye i dag. For a finished time, use the simple past: I går jobbet jeg sent.",
          examples: [
            { no: "Jeg har hatt en lang dag.", en: "I've had a long day." },
            { no: "I går jobbet jeg til åtte.", en: "Yesterday I worked until eight." },
          ],
        },
      ],
      words: [
        { no: "å stå opp", en: "to get up" },
        { no: "å legge seg", en: "to go to bed" },
        { no: "å trene", en: "to work out" },
        { no: "å handle", en: "to shop (for groceries)" },
        { no: "å rydde", en: "to tidy up" },
        { no: "å pendle", en: "to commute" },
        { no: "travel", en: "busy", note: "False friend: nothing to do with travelling." },
        { no: "vanligvis", en: "usually" },
        { no: "hjemmefra", en: "from home" },
      ],
    },
    lessons: [
      {
        id: "dag-si",
        title: "Dagen min",
        en: "My day",
        tip:
          "Short, true sentences about your own day are the backbone of real conversation. Notice how often the time comes first, and the verb jumps in front of 'jeg'.",
        cards: [
          { no: "Jeg står opp klokka sju.", en: "I get up at seven.", alt: ["Jeg står opp klokken sju.", "Jeg står opp klokka syv.", "Jeg står opp klokken syv."] },
          { no: "Jeg jobber hjemmefra i dag.", en: "I'm working from home today." },
          { no: "Etter jobb trener jeg.", en: "After work I work out." },
          { no: "Jeg må handle på vei hjem.", en: "I have to get groceries on the way home." },
          { no: "Jeg pleier å legge meg rundt elleve.", en: "I usually go to bed around eleven." },
          { no: "Jeg har hatt en lang dag.", en: "I've had a long day." },
          { no: "Jeg er helt ferdig.", en: "I'm completely beat.", note: "Ferdig = finished; about yourself, exhausted." },
          { no: "I helga sover jeg lenge.", en: "Over the weekend I sleep in.", alt: ["I helgen sover jeg lenge."] },
          { no: "Vi bestilte pizza i går.", en: "We ordered pizza yesterday." },
          { no: "Jeg har så mye å gjøre for tiden.", en: "I have so much to do these days." },
        ],
      },
      {
        id: "dag-prat",
        title: "Hvordan var dagen?",
        en: "How was your day?",
        tip:
          "The questions family asks every evening. Each card is what they say; answer like a person, not a textbook. A short answer plus one detail is perfect.",
        cards: [
          { no: "Lang, men bra. Jeg fikk gjort mye.", en: "Long, but good. I got a lot done.", cue: "Hvordan var dagen din?", cueEn: "How was your day?", note: "Få gjort = get done." },
          { no: "Ingenting spesielt. Bare slappe av.", alt: ["Ikke noe spesielt. Bare slappe av."], en: "Nothing special. Just relaxing.", cue: "Hva skal du i kveld?", cueEn: "What are you up to tonight?" },
          { no: "Ja, det er travelt for tiden.", en: "Yes, it's busy right now.", cue: "Har du mye å gjøre på jobb?", cueEn: "Do you have a lot on at work?" },
          { no: "Jeg pleier å klatre og treffe venner.", en: "I usually climb and see friends.", cue: "Hva gjør du vanligvis i helgene?", cueEn: "What do you usually do at weekends?" },
          { no: "Nei, ikke ennå. Jeg er skrubbsulten.", alt: ["Nei, ikke enda. Jeg er skrubbsulten."], en: "No, not yet. I'm starving.", cue: "Har du spist?", cueEn: "Have you eaten?" },
          { no: "Rundt seks, tror jeg.", en: "Around six, I think.", cue: "Når kommer du hjem?", cueEn: "When are you coming home?" },
          { no: "Nei, ikke så godt. Jeg våknet flere ganger.", en: "No, not great. I woke up several times.", cue: "Sov du godt?", cueEn: "Did you sleep well?" },
          { no: "Gjerne! Hva har du lyst til?", alt: ["Gjerne! Hva har du lyst til å gjøre?"], en: "Sure! What do you feel like doing?", cue: "Skal vi gjøre noe i helga?", cueEn: "Shall we do something this weekend?" },
        ],
      },
      {
        id: "dag-mer",
        title: "Mer om hverdagen",
        en: "Everyday life, in longer sentences",
        tip:
          "Now join things up: mens (while), når (when), hvis (if), siden (since), så (so). A sub-clause can go first, and then it fills slot 1 on its own, so the verb comes straight after the comma.",
        cards: [
          { no: "Jeg pleier å lage middag mens jeg hører på en podkast.", en: "I usually make dinner while I listen to a podcast." },
          { no: "Når jeg kommer hjem fra jobb, er jeg ofte for sliten til å trene.", en: "When I get home from work, I'm often too tired to work out." },
          { no: "Hvis jeg ikke trener om morgenen, blir det ikke noe av.", en: "If I don't work out in the morning, it doesn't happen.", note: "Det blir ikke noe av = it comes to nothing." },
          { no: "Jeg prøver å ikke se på telefonen før jeg legger meg.", en: "I try not to look at my phone before I go to bed.", note: "Ikke goes before the infinitive: å ikke se." },
          { no: "Det er deilig å ha en rolig kveld hjemme.", en: "It's lovely to have a quiet evening at home." },
          { no: "Jobben tar mye tid, så jeg har lite fritid.", en: "Work takes a lot of time, so I have little free time." },
          { no: "Siden jeg begynte å jobbe hjemmefra, har jeg mer tid til å klatre.", en: "Since I started working from home, I have more time to climb." },
          { no: "Jeg står opp tidlig, jobber til fem, og så trener jeg.", en: "I get up early, work until five, and then I work out.", cue: "Hvordan ser en vanlig dag ut for deg?", cueEn: "What does a normal day look like for you?", note: "Og så + verb + jeg: så takes slot 1." },
          { no: "Nei, absolutt ikke. Jeg trenger kaffe før jeg kan snakke.", en: "No, absolutely not. I need coffee before I can talk.", cue: "Er du et morgenmenneske?", cueEn: "Are you a morning person?" },
        ],
      },
    ],
  },
  {
    id: "tv",
    emoji: "📺",
    title: "TV, serier og film",
    en: "TV, series & film",
    stage: "Stage 5 · Conversation",
    blurb:
      "What you're watching, no spoilers, recommending shows, and real opinions: better than, worth it, overrated.",
    primer: {
      intro: "Shows and films are the easiest way into a longer conversation, and watching Norwegian TV is one of the best ways to learn.",
      grammar: [
        {
          title: "Se på = watch",
          body: "'Se på' is watching in progress: Hva ser du på? Jeg ser på TV. With a specific film or series, plain 'se' is normal: se en film, Har du sett den? = Have you seen (watched) it?",
          examples: [
            { no: "Hva ser du på?", en: "What are you watching?" },
            { no: "Har du sett den nye filmen?", en: "Have you seen the new movie?" },
          ],
        },
        {
          title: "Opinions: synes, and syntes in the past",
          body: "Use synes for your opinion of something you've watched. Its past tense is syntes (one letter different): Jeg syntes filmen var lang = I thought the movie was long.",
          examples: [
            { no: "Jeg synes den er kjempebra.", en: "I think it's really good." },
            { no: "Jeg syntes slutten var rar.", en: "I thought the ending was weird." },
          ],
        },
        {
          title: "Series and films are 'den'",
          body: "En serie, en film, en sesong are en-words, so 'it' is den: Den er sykt bra. Et program is an et-word, so it's det.",
          examples: [
            { no: "Filmen? Den var for lang.", en: "The movie? It was too long." },
            { no: "Programmet? Det er morsomt.", en: "The show? It's funny." },
          ],
        },
      ],
      words: [
        { no: "en serie", en: "a series" },
        { no: "en sesong", en: "a season" },
        { no: "en episode", en: "an episode" },
        { no: "en skuespiller", en: "an actor" },
        { no: "spennende", en: "exciting" },
        { no: "å anbefale", en: "to recommend" },
        { no: "undertekster", en: "subtitles", note: "Usually just 'tekst': med engelsk tekst." },
        { no: "å strømme", en: "to stream" },
        { no: "en krim", en: "a crime show or novel" },
      ],
    },
    lessons: [
      {
        id: "tv-si",
        title: "Hva ser du på?",
        en: "What are you watching?",
        tip:
          "The basics of TV talk: what you're watching, where you are in it, and please, no spoilers. 'Sykt' is slang for 'really': sykt bra, sykt spennende.",
        cards: [
          { no: "Hva ser du på for tiden?", en: "What are you watching at the moment?" },
          { no: "Jeg ser på en norsk serie.", en: "I'm watching a Norwegian series." },
          { no: "Den er sykt spennende.", en: "It's super exciting.", note: "Sykt = 'sick': slang for really." },
          { no: "Har du sett den?", en: "Have you seen it?" },
          { no: "Jeg er på tredje sesong.", alt: ["Jeg er på sesong tre."], en: "I'm on the third season." },
          { no: "Ikke si hva som skjer!", en: "Don't tell me what happens!", note: "Hva som skjer: som is needed because hva is the subject." },
          { no: "Den er på norsk med engelsk tekst.", en: "It's in Norwegian with English subtitles." },
          { no: "Skal vi se en film i kveld?", alt: ["Skal vi se film i kveld?"], en: "Shall we watch a movie tonight?" },
          { no: "Jeg sovnet midt i filmen.", en: "I fell asleep in the middle of the movie." },
          { no: "Den er verdt å se.", en: "It's worth watching." },
        ],
      },
      {
        id: "tv-prat",
        title: "Snakk om serier",
        en: "Chatting about shows",
        tip:
          "Each card is a question someone asks you about TV. NRK, the public broadcaster, streams most of its shows for free, so it's the first place a Norwegian will send you.",
        cards: [
          { no: "Ja, en norsk krimserie. Den er sykt spennende!", en: "Yes, a Norwegian crime series. It's super exciting!", cue: "Har du sett noe bra i det siste?", cueEn: "Have you seen anything good lately?" },
          { no: "Den handler om en politimann i Bergen.", en: "It's about a police officer in Bergen.", cue: "Hva handler den om?", cueEn: "What's it about?" },
          { no: "Den ligger på NRK. Den er gratis.", en: "It's on NRK. It's free.", cue: "Hvor kan jeg se den?", cueEn: "Where can I watch it?", note: "Ligger = 'is (available)' for things online." },
          { no: "Den var grei, men litt for lang.", en: "It was okay, but a bit too long.", cue: "Hvordan var filmen?", cueEn: "How was the movie?" },
          { no: "Ja! Jeg lærte mye norsk av den.", en: "Yes! I learned a lot of Norwegian from it.", cue: "Har du sett Skam?", cueEn: "Have you seen Skam?" },
          { no: "Jeg liker dokumentarer og krim.", en: "I like documentaries and crime shows.", cue: "Hva slags serier liker du?", cueEn: "What kind of shows do you like?" },
          { no: "Ja, bare én til!", en: "Yes, just one more!", cue: "Skal vi se neste episode?", cueEn: "Shall we watch the next episode?", note: "Én with an accent = the number one." },
          { no: "Jeg husker ikke hva han heter.", en: "I don't remember his name.", cue: "Hvem spiller hovedrollen?", cueEn: "Who plays the lead?" },
        ],
      },
      {
        id: "tv-mer",
        title: "Meninger om film og TV",
        en: "Opinions on film & TV",
        tip:
          "Real opinions: better than, not as good as, one of the best, overrated. Comparisons use enn (than) and ikke like ... som (not as ... as).",
        cards: [
          { no: "Jeg syntes slutten var skuffende.", en: "I thought the ending was disappointing.", note: "Syntes = past of synes." },
          { no: "Den første sesongen var bedre enn den andre.", alt: ["Første sesong var bedre enn andre."], en: "The first season was better than the second." },
          { no: "Jeg skjønner ikke hvorfor alle elsker den serien.", en: "I don't get why everyone loves that series.", note: "After hvorfor, normal order: alle elsker." },
          { no: "Hvis du liker krim, må du se den.", en: "If you like crime, you have to watch it." },
          { no: "Det var en av de beste filmene jeg har sett.", en: "It was one of the best films I've seen." },
          { no: "Boka var mye bedre enn filmen.", en: "The book was much better than the movie.", alt: ["Boken var mye bedre enn filmen."] },
          { no: "Jeg ble helt hekta etter første episode.", en: "I got totally hooked after the first episode.", note: "Hekta = hooked (colloquial)." },
          { no: "Den var morsom, men litt overvurdert.", en: "It was funny, but a bit overrated." },
          { no: "Den er ikke like bra som før, synes jeg.", en: "It's not as good as before, I think.", cue: "Hva synes du om den nye sesongen?", cueEn: "What do you think of the new season?", note: "Ikke like ... som = not as ... as." },
          { no: "Ja, men gi den noen episoder. Den tar seg opp.", en: "Yes, but give it a few episodes. It picks up.", cue: "Burde jeg se den?", cueEn: "Should I watch it?" },
        ],
      },
    ],
  },
  {
    id: "folk",
    emoji: "👥",
    title: "Folk i livet mitt",
    en: "People in my life",
    stage: "Stage 5 · Conversation",
    blurb:
      "Friends, partners, neighbors and family: who they are, what they're like, how you met, and how they're doing.",
    primer: {
      intro: "Talking about people takes three tools: er + adjective for personality, har for looks, and his/her/their own (sin, si, sitt, sine).",
      grammar: [
        {
          title: "Er for personality, har for looks",
          body: "Personality uses er: Hun er snill. Looks use har: Han har mørkt hår. Adjectives take -e in the plural: De er hyggelige.",
          examples: [
            { no: "Hun er rolig og morsom.", en: "She's calm and funny." },
            { no: "Han har blå øyne.", en: "He has blue eyes." },
          ],
        },
        {
          title: "Hverandre = each other",
          body: "When two people do something to each other, use hverandre: Vi kjenner hverandre. Vi ringer hverandre hver uke.",
          examples: [
            { no: "Vi har kjent hverandre lenge.", en: "We've known each other a long time." },
            { no: "De hjelper hverandre.", en: "They help each other." },
          ],
        },
        {
          title: "Hans or sin? His, or his own",
          body: "When 'his/her' points back to the subject of the same clause, use sin/si/sitt/sine: Han ringer mora si (his own mother). Hans or hennes is someone else's: Han ringer mora hans (another man's mother). Sin can never be part of the subject itself: Kona hans er lærer (not kona si). It works for they too: De besøker foreldrene sine.",
          examples: [
            { no: "Hun bor med kjæresten sin.", en: "She lives with her (own) partner." },
            { no: "Hun ringer broren hennes.", en: "She calls her (another woman's) brother." },
          ],
        },
      ],
      words: [
        { no: "en kjæreste", en: "a boyfriend or girlfriend" },
        { no: "en nabo", en: "a neighbor" },
        { no: "ei venninne", en: "a (female) friend", note: "Also en venninne." },
        { no: "en bestevenn", en: "a best friend" },
        { no: "sta", en: "stubborn" },
        { no: "sjenert", en: "shy" },
        { no: "pratsom", en: "talkative" },
        { no: "omtenksom", en: "thoughtful, caring" },
        { no: "å møtes", en: "to meet (each other)" },
      ],
    },
    lessons: [
      {
        id: "folk-si",
        title: "Hvem er det?",
        en: "Who's that?",
        tip:
          "Introduce and describe the people in your life. No 'a' before a job (Hun er lærer), and adjectives change with the noun: mørkt hår because hår is an et-word.",
        cards: [
          { no: "Dette er kjæresten min.", en: "This is my partner.", note: "Kjæreste = boyfriend or girlfriend, any gender." },
          { no: "Hun er en god venn av meg.", alt: ["Hun er en god venninne av meg."], en: "She's a good friend of mine." },
          { no: "Han er naboen vår.", en: "He's our neighbor." },
          { no: "Hun er utrolig snill.", en: "She's incredibly kind." },
          { no: "Han er morsom og litt sta.", en: "He's funny and a bit stubborn." },
          { no: "De er så hyggelige.", en: "They're so nice.", note: "-e on the adjective in the plural." },
          { no: "Han har mørkt hår og skjegg.", en: "He has dark hair and a beard.", note: "Hår is an et-word → mørkt." },
          { no: "Hun jobber som lærer.", alt: ["Hun er lærer."], en: "She works as a teacher.", note: "No 'a' before a job." },
          { no: "Vi har kjent hverandre i ti år.", en: "We've known each other for ten years." },
          { no: "Han bor i Oslo med kona si.", en: "He lives in Oslo with his wife.", alt: ["Han bor i Oslo med konen sin."], note: "Si = his own." },
        ],
      },
      {
        id: "folk-prat",
        title: "Snakk om folk",
        en: "Chatting about people",
        tip:
          "The questions relatives ask about the people in your life. 'For ... siden' means '... ago': for fem år siden = five years ago.",
        cards: [
          { no: "Vi møttes på jobb for fem år siden.", en: "We met at work five years ago.", cue: "Hvordan møttes dere?", cueEn: "How did you meet?" },
          { no: "Det er søsteren min og mannen hennes.", alt: ["Det er søstera mi og mannen hennes."], en: "That's my sister and her husband.", cue: "Hvem er det på bildet?", cueEn: "Who's that in the picture?", note: "Hennes, not sin: søsteren isn't the subject (det is), so sin can't be used." },
          { no: "Han er rolig og veldig flink med barn.", en: "He's calm and really good with kids.", cue: "Hvordan er han?", cueEn: "What's he like?" },
          { no: "Ja, vi gikk i samme klasse.", en: "Yes, we were in the same class.", cue: "Kjenner du henne godt?", cueEn: "Do you know her well?" },
          { no: "Bra, takk. Hun har nettopp blitt pensjonist.", alt: ["Bra, takk. Hun har nettopp gått av med pensjon."], en: "Good, thanks. She just retired.", cue: "Hvordan går det med moren din?", cueEn: "How's your mother doing?" },
          { no: "Nei, det er lenge siden. Jeg burde ringe ham.", alt: ["Nei, det er lenge siden. Jeg burde ringe han."], en: "No, it's been a long time. I should call him.", cue: "Har du snakket med Lars i det siste?", cueEn: "Have you talked to Lars lately?" },
          { no: "Hun fyller seks i mai.", alt: ["Hun blir seks i mai."], en: "She turns six in May.", cue: "Hvor gammel er niesen din nå?", cueEn: "How old is your niece now?", note: "Fylle = turn (an age)." },
          { no: "Ja, vi skal faktisk gifte oss til sommeren.", en: "Yes, we're actually getting married next summer.", cue: "Er dere fortsatt sammen?", cueEn: "Are you still together?" },
        ],
      },
      {
        id: "folk-mer",
        title: "Mer om folk",
        en: "People, in longer sentences",
        tip:
          "Describe people the way you really think about them: the kind of person they are, how you became friends, who they remind you of. Som links a description to a person: en person som alltid stiller opp.",
        cards: [
          { no: "Hun er den typen person som alltid stiller opp.", en: "She's the kind of person who's always there for you.", note: "Stille opp = show up for someone, help out." },
          { no: "Vi ble venner fordi vi begge elsker å klatre.", en: "We became friends because we both love climbing." },
          { no: "Han kan virke streng, men egentlig er han veldig snill.", en: "He can seem strict, but actually he's very kind.", note: "Egentlig first → verb next: er han." },
          { no: "Jeg har ikke sett henne siden bryllupet.", en: "I haven't seen her since the wedding." },
          { no: "Vi pleide å henge mye sammen da vi var yngre.", en: "We used to hang out a lot when we were younger.", note: "Pleide å = used to." },
          { no: "Det er lenge siden vi snakket sammen.", alt: ["Det er lenge siden vi har snakket sammen."], en: "It's been a long time since we talked." },
          { no: "Hun minner meg om mormor.", en: "She reminds me of Grandma.", note: "Mormor = mom's mom; farmor = dad's mom." },
          { no: "Jeg skulle ønske vi bodde nærmere hverandre.", alt: ["Jeg skulle ønske at vi bodde nærmere hverandre."], en: "I wish we lived closer to each other." },
          { no: "Det er koselig, men det kan bli litt kaotisk i jula.", en: "It's nice, but it can get a bit chaotic at Christmas.", cue: "Hvordan er det å ha en så stor familie?", cueEn: "What's it like having such a big family?", alt: ["Det er koselig, men det kan bli litt kaotisk i julen."] },
          { no: "Fetteren min, tror jeg. Vi er like gamle.", en: "My cousin, I think. We're the same age.", cue: "Hvem står du nærmest i familien?", cueEn: "Who are you closest to in the family?", note: "Like gamle = the same age." },
        ],
      },
    ],
  },
  {
    id: "dypere",
    emoji: "🧠",
    title: "Dypere samtaler",
    en: "Deeper conversation",
    stage: "Stage 6 · Complex conversation",
    blurb:
      "Getting past the basics: linking ideas into longer speech, giving and defending opinions, telling stories, what-ifs and wishes, and talking about feelings.",
    primer: {
      intro:
        "Going beyond basic conversation is mostly about connecting ideas and saying what you think. Here are the tools for that.",
      grammar: [
        {
          title: "Linking words, by job",
          body: "Cause: fordi, derfor. Contrast: men, likevel, derimot, selv om. Adding: dessuten, i tillegg. Example: for eksempel. Summing up: altså, til slutt. Adverbs like derfor, likevel, dessuten and altså take slot 1, so the verb comes next (Likevel gikk vi). But men, og and eller sit outside the slots (Men vi gikk), and fordi and selv om start a sub-clause (subject before verb).",
          examples: [
            { no: "Det regnet. Likevel gikk vi på tur.", en: "It was raining. We went hiking anyway." },
            { no: "Dessuten er det billig.", en: "Besides, it's cheap." },
          ],
        },
        {
          title: "Building a long sentence, clause by clause",
          body: "Each clause keeps its own rules. Sub-clauses (hvis, fordi, når, selv om, at) are subject → verb inside. A sub-clause at the start is slot 1, so the next main clause opens with its verb. Og, men and så ('so') just glue two main clauses together and take no slot.",
          examples: [
            { no: "Hvis det blir fint vær, drar vi på fjellet, og så kan vi bade.", en: "If the weather's nice, we'll go to the mountains, and then we can go swimming.", map: "[C:Hvis] [S:det] [V:blir] [R:fint vær] | [V:drar] [S:vi] [R:på fjellet] | [K:og] [X:så] [V:kan] [S:vi] [R:bade]" },
          ],
        },
        {
          title: "Saying what you think",
          body: "Synes = an opinion from experience (Jeg synes filmen var bra). Mener = a considered view (Jeg mener at skatten er for høy). Tror = a belief or guess (Jeg tror det blir regn).",
          examples: [{ no: "Jeg mener at alle bør lære et nytt språk.", en: "I believe everyone should learn a new language." }],
        },
        {
          title: "What-ifs",
          body: "Hypotheticals use the past: hvis jeg hadde tid… 'Would' is 'ville' + infinitive, or in speech often 'hadde' + participle.",
          examples: [{ no: "Hvis jeg hadde mer tid, hadde jeg reist mer.", en: "If I had more time, I'd travel more." }],
        },
      ],
      words: [
        { no: "å mene", forms: "mener – mente – har ment", en: "to believe, think; to mean" },
        { no: "å synes", forms: "synes – syntes – har syntes", en: "to think (opinion)" },
        { no: "å tro", forms: "tror – trodde – har trodd", en: "to believe, guess" },
        { no: "enig", en: "in agreement" },
        { no: "uenig", en: "in disagreement" },
        { no: "en grunn", en: "a reason" },
        { no: "et argument", en: "an argument (a point)" },
        { no: "en mening", en: "an opinion" },
        { no: "en følelse", en: "a feeling" },
        { no: "likevel", en: "anyway, nevertheless" },
        { no: "derimot", en: "on the other hand" },
        { no: "dessuten", en: "besides, moreover" },
      ],
    },
    lessons: [
      {
        id: "binde",
        title: "Dessuten, likevel, altså",
        en: "Linking words for longer speech",
        tip:
          "Getting past basic conversation is mostly about linking ideas instead of stopping after one sentence. These words do that. At the start of a sentence they count as the first element, so the verb comes straight after: 'Dessuten HAR vi ikke tid', never 'Dessuten vi har'.",
        cards: [
          { no: "I tillegg er det billig.", en: "In addition, it's cheap." },
          { no: "Dessuten har vi ikke tid.", map: "[X:Dessuten] [V:har] [S:vi] [N:ikke] [R:tid]", en: "Besides, we don't have time." },
          { no: "Likevel dro vi på tur.", map: "[X:Likevel] [V:dro] [S:vi] [R:på tur]", en: "We went hiking anyway.", note: "Likevel = nevertheless, even so." },
          { no: "Ellers går det bra.", en: "Otherwise, things are good." },
          { no: "Jeg liker fjellsport, for eksempel klatring.", en: "I like mountain sports, for example climbing." },
          { no: "Med andre ord må vi vente.", en: "In other words, we have to wait." },
          { no: "Derfor bestemte vi oss for å flytte.", en: "That's why we decided to move." },
          { no: "Det er altså ikke så enkelt.", en: "So it's not that simple.", note: "'Altså' = so, in other words. (The slang 'ass' comes from it.)" },
          { no: "Først og fremst må vi bli enige.", en: "First and foremost, we have to agree." },
          { no: "Oslo er dyrt. Bergen er derimot billigere.", en: "Oslo is expensive. Bergen, on the other hand, is cheaper.", alt: ["Oslo er dyrt. Bergen, derimot, er billigere."] },
        ],
      },
      {
        id: "stige-2",
        title: "Setningsstigen 2: lange setninger",
        en: "Sentence ladder 2: long sentences",
        tip:
          "Long sentences are short ones joined together, and each part keeps its own rules. A sub-clause (hvis, fordi, når, selv om, at, da) has subject → verb inside. If it comes first, it fills slot 1, so the next main clause starts with its verb. Og, men and så ('so') join two main clauses without taking a slot: 'så vi lagde'. But 'så' meaning 'then' is an ordinary slot-1 word: 'og så kan vi'. Da (when) is for one event in the past; når is for the future or for things that happen repeatedly.",
        cards: [
          { no: "Hvis det regner, klatrer vi inne.", map: "[C:Hvis] [S:det] [V:regner] | [V:klatrer] [S:vi] [R:inne]", en: "If it rains, we'll climb indoors." },
          { no: "Hvis det regner i morgen, blir vi hjemme og spiller kort.", map: "[C:Hvis] [S:det] [V:regner] [R:i morgen] | [V:blir] [S:vi] [R:hjemme og spiller kort]", en: "If it rains tomorrow, we'll stay home and play cards." },
          { no: "Vi kan kanskje dra på hytta fordi været skal bli bedre på søndag.", map: "[S:Vi] [V:kan] [R:kanskje dra på hytta] | [C:fordi] [S:været] [V:skal] [R:bli bedre på søndag]", en: "We might go to the cabin because the weather is supposed to get better on Sunday.", alt: ["Vi kan kanskje dra på hytten fordi været skal bli bedre på søndag."], note: "No comma before a fordi-clause that comes after the main clause." },
          { no: "Hvis vi rekker toget, kommer vi fram før middag.", alt: ["Hvis vi rekker toget, kommer vi frem før middag."], map: "[C:Hvis] [S:vi] [V:rekker] [R:toget] | [V:kommer] [S:vi] [R:fram før middag]", en: "If we catch the train, we'll get there before dinner." },
          { no: "Jeg tror at vi rekker det hvis vi går nå.", map: "[S:Jeg] [V:tror] | [C:at] [S:vi] [V:rekker] [R:det] | [C:hvis] [S:vi] [V:går] [R:nå]", en: "I think we'll make it if we leave now.", alt: ["Jeg tror vi rekker det hvis vi går nå."] },
          { no: "Selv om det er kaldt, vil jeg gå på tur fordi jeg trenger frisk luft.", map: "[C:Selv om] [S:det] [V:er] [R:kaldt] | [V:vil] [S:jeg] [R:gå på tur] | [C:fordi] [S:jeg] [V:trenger] [R:frisk luft]", en: "Even though it's cold, I want to go hiking because I need fresh air." },
          { no: "Hvis det blir fint vær, drar vi på fjellet, og så kan vi bade.", map: "[C:Hvis] [S:det] [V:blir] [R:fint vær] | [V:drar] [S:vi] [R:på fjellet] | [K:og] [X:så] [V:kan] [S:vi] [R:bade]", en: "If the weather's nice, we'll go to the mountains, and then we can go swimming.", note: "'Og' takes no slot; 'så' (then) is slot 1, so 'kan vi'." },
          { no: "Da vi kom hjem, var alle sultne, så vi lagde middag med en gang.", alt: ["Da vi kom hjem, var alle sultne, så vi laget middag med en gang.", "Da vi kom hjem, var alle sultne, så lagde vi middag med en gang."], map: "[C:Da] [S:vi] [V:kom] [R:hjem] | [V:var] [S:alle] [R:sultne] | [K:så] [S:vi] [V:lagde] [R:middag med en gang]", en: "When we got home, everyone was hungry, so we made dinner right away.", note: "Here 'så' means 'so' and takes no slot: så vi lagde. ('Så lagde vi', with så as 'then', is also very common in speech.) Da = when, for one event in the past." },
          { no: "Når jeg er i Norge, snakker jeg bare norsk, men det er ikke alltid lett.", map: "[C:Når] [S:jeg] [V:er] [R:i Norge] | [V:snakker] [S:jeg] [R:bare norsk] | [K:men] [S:det] [V:er] [N:ikke] [R:alltid lett]", en: "When I'm in Norway, I only speak Norwegian, but it's not always easy.", note: "Når = whenever, or in the future. 'Men' takes no slot." },
        ],
      },
      {
        id: "meninger",
        title: "Hva synes du?",
        en: "Opinions & discussion",
        tip:
          "Real discussion means agreeing, disagreeing and hedging. Notice how often the object comes first for emphasis: 'Det er jeg enig i', 'Det tror jeg ikke'. Whatever comes first, the verb is still second.",
        cards: [
          { no: "Etter min mening er det for dyrt.", map: "[X:Etter min mening] [V:er] [S:det] [R:for dyrt]", en: "In my opinion it's too expensive.", note: "'Etter min mening' is the first element, so the verb comes next: er det." },
          { no: "Det er et godt poeng.", en: "That's a good point." },
          { no: "Jeg skjønner hva du mener.", en: "I see what you mean." },
          { no: "Er du sikker på det?", en: "Are you sure about that?" },
          { no: "Det er jeg helt enig i.", map: "[X:Det] [V:er] [S:jeg] [R:helt enig i]", en: "I completely agree with that.", note: "'Det' is what 'i' refers to (enig i det). It moves to the front for emphasis and 'i' stays at the end. Then verb, then subject." },
          { no: "Det tror jeg ikke.", map: "[X:Det] [V:tror] [S:jeg] [N:ikke]", en: "I don't think so." },
          { no: "Jeg er ikke så sikker.", en: "I'm not so sure." },
          { no: "På den ene siden er det billig.", en: "On the one hand, it's cheap." },
          { no: "Uansett, hva skal vi gjøre?", en: "Anyway, what are we going to do?", note: "'Uansett' plus a comma stands outside the sentence, so it doesn't trigger inversion." },
        ],
      },
      {
        id: "historie",
        title: "Fortell en historie",
        en: "Tell a story",
        tip:
          "Telling stories is where word order and the past tense come together. Each time word (i går, plutselig, til slutt) moves the verb in front of the subject, exactly like in the first unit.",
        cards: [
          { no: "I går var jeg på jobb.", en: "Yesterday I was at work." },
          { no: "Forrige helg dro vi til fjellet.", en: "Last weekend we went to the mountains." },
          { no: "Plutselig begynte det å regne.", en: "Suddenly it started to rain." },
          { no: "Først spiste vi, så gikk vi en tur.", en: "First we ate, then we went for a walk." },
          { no: "Til slutt kom vi hjem.", en: "In the end we got home." },
          { no: "Det var kjempemorsomt.", en: "It was so much fun." },
          { no: "Jeg har bodd i USA hele livet.", en: "I've lived in the US my whole life." },
        ],
      },
      {
        id: "hypotetisk",
        title: "Hvis jeg hadde...",
        en: "What if: wishes & hypotheticals",
        tip:
          "Hypotheticals use the past tense, as in English: 'Hvis jeg hadde tid' (if I had time). 'Would' is 'ville' + infinitive (ville lese) or, more often in speech, 'ville' or 'hadde' + past participle (ville lest, hadde lest). A very Norwegian shortcut: 'hadde' twice, with no 'hvis' at all: 'Hadde jeg visst det, hadde jeg kommet' (had I known, I'd have come).",
        cards: [
          { no: "Hvis jeg hadde mer tid, ville jeg lest mer.", en: "If I had more time, I'd read more.", alt: ["Hvis jeg hadde mer tid, ville jeg lese mer.", "Hvis jeg hadde mer tid, hadde jeg lest mer."] },
          { no: "Jeg skulle ønske at jeg snakket bedre norsk.", en: "I wish I spoke better Norwegian.", alt: ["Jeg skulle ønske jeg snakket bedre norsk."] },
          { no: "Det hadde vært fint.", en: "That would be nice." },
          { no: "Hadde jeg visst det, hadde jeg kommet.", en: "Had I known, I would have come." },
          { no: "Kunne du tenke deg å bli med?", en: "Would you like to come along?" },
          { no: "Jeg blir gjerne med!", en: "I'd love to come along!" },
          { no: "Det kommer an på været.", en: "It depends on the weather." },
          { no: "Hva ville du gjort?", en: "What would you do? / What would you have done?" },
        ],
      },
      {
        id: "folelser",
        title: "Følelser",
        en: "Feelings",
        tip:
          "Talking about feelings is where family conversations get real. Watch the little words: 'lei meg' means sad or sorry, but 'lei av' means fed up with. 'Gruer meg' is the opposite of 'gleder meg': dreading something instead of looking forward to it.",
        cards: [
          { no: "Jeg er lei meg.", en: "I'm sad. / I'm sorry.", note: "For sympathy with someone else, say 'Jeg er så lei for det.' For a death: 'Kondolerer.'" },
          { no: "Jeg er lei av regnet.", en: "I'm fed up with the rain.", note: "'Lei av' = tired of. 'Lei meg' = sad." },
          { no: "Jeg gruer meg.", en: "I'm dreading it.", note: "The opposite of 'jeg gleder meg'." },
          { no: "Jeg ble så glad!", en: "I was so happy!", note: "'Bli' (became) for a change of feeling." },
          { no: "Jeg er bekymret for henne.", en: "I'm worried about her." },
          { no: "Det irriterer meg.", en: "That annoys me." },
          { no: "Jeg savner Norge.", en: "I miss Norway." },
          { no: "Det gjorde vondt.", en: "That hurt." },
          { no: "Jeg er nervøs.", en: "I'm nervous." },
        ],
      },
    ],
  },
  {
    id: "ordforrad",
    emoji: "📚",
    title: "Større ordforråd",
    en: "Richer vocabulary",
    stage: "Stage 6 · Complex conversation",
    blurb:
      "The words for ideas, not things: experience, solution, responsibility, to affect, to suggest. Then using them to talk about news and society at the dinner table.",
    primer: {
      intro:
        "Learn bigger words together with the words they normally appear with. 'Ta ansvar' (take responsibility) sticks much better than 'ansvar' alone, and it's how you'll actually say it.",
      grammar: [
        {
          title: "Words that travel in pairs",
          body: "Many verbs come with a fixed little word: ta hensyn til (take into account), legge merke til (notice), komme fram til (reach, arrive at), regne med (expect, count on). Get the little word wrong and native speakers notice.",
          examples: [
            { no: "Vi kom fram til en løsning.", en: "We arrived at a solution." },
            { no: "Jeg regner med at du kommer.", en: "I'm counting on you coming." },
          ],
        },
        {
          title: "'Seg' verbs",
          body: "Some verbs need 'seg' (oneself), which changes with the person: bestemme seg (decide), glede seg (look forward), endre seg (change). Jeg bestemmer meg, vi bestemmer oss.",
          examples: [{ no: "Hun har endret seg mye.", en: "She has changed a lot." }],
        },
      ],
      words: [
        { no: "å ta en beslutning", en: "to make a decision" },
        { no: "å ta ansvar", en: "to take responsibility" },
        { no: "å ta hensyn til", en: "to take into account" },
        { no: "å legge merke til", en: "to notice" },
        { no: "å komme fram til", en: "to reach, arrive at (a conclusion)" },
        { no: "å få til", en: "to manage, pull off" },
        { no: "å løse et problem", en: "to solve a problem" },
        { no: "å påvirke", en: "to affect, influence" },
        { no: "en utvikling", en: "a development" },
        { no: "et samfunn", en: "a society" },
        { no: "en mulighet", en: "an opportunity, possibility" },
        { no: "en utfordring", en: "a challenge" },
      ],
    },
    lessons: [
      {
        id: "ord-substantiv",
        title: "Større ord: ting og ideer",
        en: "Richer vocabulary: ideas",
        tip:
          "Basic conversation runs on concrete words: food, weather, family. Deeper conversation needs words for ideas. Learn each one inside a sentence, the way you'd actually use it, not as a word list.",
        cards: [
          { no: "Jeg har lang erfaring med salg.", en: "I have a lot of experience in sales.", note: "erfaring = experience (what you've learned). An experience you lived through is 'en opplevelse'." },
          { no: "Det er en stor forskjell.", en: "There's a big difference." },
          { no: "Det gir oss en mulighet.", en: "That gives us an opportunity." },
          { no: "Hva er fordelene og ulempene?", en: "What are the pros and cons?" },
          { no: "Vi må finne en løsning.", en: "We have to find a solution." },
          { no: "Hun tar ansvar for det.", en: "She takes responsibility for it." },
          { no: "Vi må ta hensyn til været.", en: "We have to take the weather into account." },
          { no: "Forholdet mellom dem er godt.", en: "The relationship between them is good.", note: "forhold = relationship, also 'conditions' (arbeidsforhold = working conditions)." },
          { no: "Samfunnet har endret seg mye.", en: "Society has changed a lot." },
          { no: "Det var en fantastisk opplevelse.", en: "It was an amazing experience." },
        ],
      },
      {
        id: "ord-verb",
        title: "Større ord: å gjøre og å tenke",
        en: "Richer vocabulary: verbs",
        tip:
          "These verbs let you explain, suggest and reason instead of just describing. Several come with a fixed little word attached (bestemme seg, regne med, avhenge av). Learn the pair together, because the small word is what native speakers notice when it's wrong.",
        cards: [
          { no: "Kan du forklare det?", en: "Can you explain that?" },
          { no: "Jeg foreslår at vi venter.", en: "I suggest we wait." },
          { no: "Vi må bestemme oss.", en: "We have to make up our minds.", note: "Bestemme seg = decide (for yourself). 'Seg' changes with the subject: jeg bestemmer meg, vi bestemmer oss." },
          { no: "Det påvirker alle.", en: "It affects everyone." },
          { no: "La oss sammenligne prisene.", en: "Let's compare the prices." },
          { no: "Jeg la merke til det.", en: "I noticed it." },
          { no: "Det handler om tillit.", en: "It's about trust." },
          { no: "Hun klarte det til slutt.", en: "She managed it in the end." },
          { no: "Jeg regner med at det går bra.", en: "I assume it'll go fine." },
          { no: "Det avhenger av prisen.", en: "It depends on the price." },
        ],
      },
      {
        id: "samfunn",
        title: "Nyheter og samfunn",
        en: "News & society at the table",
        tip:
          "Once the small talk is done, Norwegian family dinners turn to prices, housing, electricity bills and politics. These phrases let you join in and ask how things are in Norway, without needing to know every detail.",
        cards: [
          { no: "Alt har blitt så dyrt.", en: "Everything has gotten so expensive." },
          { no: "Boligprisene i Oslo er helt sinnssyke.", en: "Housing prices in Oslo are insane." },
          { no: "Strømprisen har gått opp igjen.", en: "The electricity price has gone up again.", note: "Strømprisen is a national obsession. Ask about it and everyone has an opinion." },
          { no: "Hva synes du om det?", en: "What do you think about that?" },
          { no: "Det er et vanskelig spørsmål.", en: "That's a difficult question." },
          { no: "Jeg leste om det i avisen.", en: "I read about it in the paper.", alt: ["Jeg leste om det i avisa."] },
          { no: "Folk er uenige om det.", en: "People disagree about it." },
          { no: "Det er mange som mener det.", en: "A lot of people think so." },
          { no: "Hvordan er det i USA?", en: "What's it like in the US?" },
          { no: "Det er ganske annerledes.", en: "It's quite different.", alt: ["Det er ganske forskjellig."], note: "'Annerledes' = different from here. 'Forskjellig' = varied, differing from each other." },
        ],
      },
    ],
  },
  {
    id: "slang",
    emoji: "🗣️",
    title: "Slang og småord",
    en: "Slang conversation",
    stage: "Stage 6 · Complex conversation",
    blurb:
      "What your cousins actually say: everyday slang, the little filler words, a real back-and-forth, Oslo street talk, and swear words, each marked by whether it's safe at the table.",
    primer: {
      intro:
        "Slang is about knowing your audience. Every phrase here is marked: family-safe, casual (cousins and friends), or strong (know it, use it carefully).",
      grammar: [
        {
          title: "Filler words carry tone",
          body: "Ass (from altså), liksom (like), da at the end of a sentence, and jo (as you know) change how a sentence feels, not what it means. Sprinkle, don't pour.",
          examples: [
            { no: "Det var gøy, ass.", en: "That was fun, man." },
            { no: "Kom igjen, da!", en: "Come on!" },
          ],
        },
        {
          title: "Spoken shortcuts",
          body: "In casual speech, words shrink: hva skjer, da → skjer'a; hvordan går det → åssen går'e; ikke noe → ikke no'. Recognize them before you use them.",
          examples: [{ no: "Ikke noe spes.", en: "Nothing special." }],
        },
      ],
      words: [
        { no: "digg", en: "great, delicious" },
        { no: "kjipt", en: "lame, sucks" },
        { no: "sykt", en: "insanely (intensifier)" },
        { no: "kleint", en: "awkward, cringe" },
        { no: "teit", en: "silly, dumb" },
        { no: "å gidde", en: "to bother (to do something)" },
        { no: "å orke", en: "to have the energy for" },
        { no: "å chille", en: "to chill, hang out" },
        { no: "en pils", en: "a beer (lager)" },
        { no: "en fest", en: "a party" },
      ],
    },
    lessons: [
      {
        id: "hverdagsslang",
        title: "Hverdagsslang",
        en: "Everyday slang",
        tip:
          "These are normal in casual speech at any age. 'Sykt' (literally 'sick') works like 'crazy' or 'super' in front of an adjective. 'Kleint' is what Norwegians say about anything awkward or cringe.",
        cards: [
          { no: "Så digg!", en: "So good! / Delicious!", level: "safe" },
          { no: "Så kjipt.", en: "That sucks.", level: "safe" },
          { no: "sykt bra", en: "insanely good", level: "safe", note: "Sykt = sick, used as 'crazy'. 'Sykt kaldt', 'sykt morsomt'." },
          { no: "Det var rått!", en: "That was awesome!", level: "safe" },
          { no: "Fett!", en: "Cool! / Sweet!", level: "safe", note: "Literally 'fat'." },
          { no: "Det var så kleint.", en: "That was so awkward.", level: "safe" },
          { no: "teit", en: "silly / dumb", level: "safe" },
          { no: "flaut", en: "embarrassing", level: "safe" },
          { no: "Jeg gidder ikke.", en: "I can't be bothered.", level: "safe" },
          { no: "Jeg orker ikke.", en: "I don't have the energy.", level: "safe" },
          { no: "Null stress.", en: "No stress at all.", level: "safe" },
          { no: "Ingen fare.", en: "No problem / no harm done.", level: "safe" },
        ],
      },
      {
        id: "smaord",
        title: "Småordene",
        en: "The little words",
        tip:
          "Fillers are what separate textbook Norwegian from real Norwegian. 'Ass' (from 'altså') and 'da' at the end of a sentence add tone the way 'man' or 'though' do in English. 'Hæ?' is the everyday 'huh?' among peers, but some older relatives find it rude. With grandma, say 'Hva sa du?'",
        cards: [
          { no: "Så bra, ass!", en: "So good, man!", level: "safe", note: "'Ass' is short for 'altså'. Pure attitude, nothing to do with English 'ass'." },
          { no: "Det var liksom helt rart.", en: "It was, like, totally weird.", level: "safe" },
          { no: "Sant?", en: "Right?", level: "safe" },
          { no: "Akkurat!", en: "Exactly!", level: "safe" },
          { no: "Javel.", en: "I see. / Okay then.", level: "safe" },
          { no: "Hæ?", en: "Huh? / What?", level: "mild", note: "Fine with cousins. Many parents correct it: 'Det heter ikke hæ, det heter hva!'" },
          { no: "Hva sa du?", en: "What did you say?", level: "safe", note: "The polite version for older relatives." },
          { no: "Kom igjen, da!", en: "Come on!", level: "safe", note: "'Da' at the end pushes or softens. Norwegians put it everywhere." },
          { no: "Herregud!", en: "Oh my god!", level: "safe" },
          { no: "Jøss!", en: "Wow! / Gosh!", level: "safe" },
          { no: "Æsj!", en: "Yuck!", level: "safe" },
          { no: "Uff!", en: "Ugh! / Oh dear!", level: "safe", note: "'Uff da' exists in Norway, but plain 'uff' is far more common. Say 'uff da' a lot and people will guess you're Norwegian-American." },
        ],
      },
      {
        id: "slangprat",
        title: "Prat med søskenbarna",
        en: "Hanging out with your cousins",
        tip:
          "Slang in a real exchange: your cousin says something, you answer like a local. Short answers, filler words and a lot of 'helt' and 'sykt'.",
        cards: [
          { no: "Ikke noe spes.", en: "Not much.", alt: ["Ikke noe spesielt."], level: "safe", cue: "Skjer'a?", cueEn: "What's up?" },
          { no: "Jeg er helt ødelagt.", en: "I'm totally wrecked.", level: "safe", cue: "Hvordan var festen i går?", cueEn: "How was the party last night?" },
          { no: "Ja, det var helt sykt!", en: "Yeah, it was crazy good!", alt: ["Det var helt sykt!"], level: "safe", cue: "Så du konserten?", cueEn: "Did you see the concert?" },
          { no: "Ja, jeg digger den!", en: "Yeah, I love it!", alt: ["Jeg digger den.", "Jeg digger det."], note: "'Serien' is an en-word, so 'it' is 'den'.", level: "safe", cue: "Liker du den nye serien?", cueEn: "Do you like the new show?" },
          { no: "Vi tar det på sparket.", en: "We'll play it by ear.", level: "safe", cue: "Hva skal vi gjøre i kveld?", cueEn: "What are we doing tonight?" },
          { no: "Gjerne, det trenger jeg!", en: "Sure, I need that!", level: "safe", cue: "Skal vi ta en pils?", cueEn: "Shall we grab a beer?" },
          { no: "Ikke stress, det går fint.", en: "Don't stress, it's fine.", level: "safe", cue: "Sorry, jeg er sen!", cueEn: "Sorry, I'm late!" },
          { no: "Jeg stikker. Snakkes!", en: "I'm heading off. See ya!", level: "safe" },
        ],
      },
      {
        id: "oslo",
        title: "Oslo-prat",
        en: "Oslo street talk",
        tip:
          "Young people in Oslo mix Norwegian with words from Arabic, Berber, Urdu and English. People call it 'kebabnorsk'. Your teenage cousins will use it, your aunt probably won't, and older relatives may smile if you do.",
        cards: [
          { no: "Halla!", en: "Hey!", level: "safe" },
          { no: "Skjer'a?", en: "What's up?", alt: ["Skjera?", "Hva skjer?", "Hva skjer, da?"], level: "safe", note: "From 'Hva skjer, da?'" },
          { no: "Åssen går'e?", en: "How's it going?", alt: ["Åssen går det?", "Hvordan går det?"], level: "safe", note: "Spoken form of 'Hvordan går det?'" },
          { no: "Snakkes!", en: "Talk soon! (bye)", level: "safe" },
          { no: "Wolla!", en: "I swear! / For real!", alt: ["Wallah!"], level: "mild", note: "From Arabic 'wallah'. Teen slang." },
          { no: "Skjer'a, bror?", en: "What's up, bro?", alt: ["Skjera, bror?", "Hva skjer, bror?"], level: "safe", note: "'Bror' (brother) used like 'bro' when talking to a friend." },
          { no: "sjofe", en: "to look / check out", level: "mild" },
          { no: "jalla", en: "cheap / half-assed", level: "mild", note: "From Arabic 'yalla' (come on). 'En jalla-løsning' is a quick-and-dirty fix. Some find the word a bit derogatory." },
          { no: "helt konge", en: "totally awesome", level: "safe", note: "Literally 'totally king'." },
          { no: "Vi bare chiller.", en: "We're just hanging out.", level: "safe" },
        ],
      },
      {
        id: "banning",
        title: "Sterke ord",
        en: "Swear words (know your audience)",
        tip:
          "Traditional Norwegian swearing is mostly about the devil and hell, with 'dritt' (crap) as the main bodily word. Sexual swear words exist but are cruder and less common. The words marked 'safe' are fine around grandma. The 'strong' ones are as heavy as the English f-word in mixed company: learn to recognize them, use them carefully.",
        cards: [
          { no: "Søren!", en: "Darn!", level: "safe" },
          { no: "Pokker heller!", en: "Darn it!", level: "safe" },
          { no: "Fy søren!", en: "Jeez! / Dang!", level: "safe" },
          { no: "Det var dritt.", en: "That was crap.", level: "mild" },
          { no: "drittkaldt", en: "freezing cold", level: "mild", note: "Dritt- in front of a word means 'crappy' or 'super': drittlei = sick and tired." },
          { no: "faen", en: "damn / f***", level: "strong", note: "From 'fanden', the devil. Common among friends, not something to say at the family table." },
          { no: "Fy faen!", en: "Holy sh*t! / F***!", level: "strong" },
          { no: "helvete", en: "hell", level: "strong" },
          { no: "jævlig bra", en: "damn good", level: "mild", note: "As an intensifier it's milder than faen or helvete, but still not grandma-safe." },
        ],
      },
    ],
  },
  {
    id: "jobb",
    emoji: "💼",
    title: "Norsk på jobben",
    en: "Business Norwegian",
    stage: "Stage 7 · Business",
    blurb:
      "Meetings, sales conversations and work email, plus how Norwegian work culture differs: flat, direct, consensus-driven, and on vacation for most of July.",
    primer: {
      intro:
        "Norwegian working life is informal in tone and direct in content. Here are the patterns and words for meetings, sales and email.",
      grammar: [
        {
          title: "Everyone is 'du'",
          body: "Use du and first names with everyone, the CEO included. The formal De exists but sounds old-fashioned or even odd today.",
          examples: [{ no: "Hei Kari, har du tid i dag?", en: "Hi Kari, do you have time today?" }],
        },
        {
          title: "Numbers, money and dates",
          body: "Prices are in kroner (kr). 1 000 = tusen, 1 000 000 = en million. Decimals use a comma: 2,5 prosent. Dates are day first: 16. april.",
          examples: [
            { no: "Det koster femti tusen kroner.", en: "It costs fifty thousand kroner." },
            { no: "Prisen gikk opp med 2,5 prosent.", en: "The price went up 2.5 percent." },
          ],
        },
        {
          title: "Softening a request",
          body: "Norwegians are direct but not blunt. 'Kunne du…' (could you) and 'Hadde det vært mulig å…' (would it be possible to) soften a request.",
          examples: [{ no: "Kunne du sende meg tallene?", en: "Could you send me the numbers?" }],
        },
      ],
      words: [
        { no: "et møte", en: "a meeting" },
        { no: "en kunde", en: "a customer" },
        { no: "et tilbud", en: "an offer, quote" },
        { no: "en avtale", en: "an agreement; an appointment" },
        { no: "en frist", en: "a deadline" },
        { no: "en kollega", en: "a colleague" },
        { no: "en leder", en: "a manager, leader" },
        { no: "et prosjekt", en: "a project" },
        { no: "å forhandle", en: "to negotiate" },
        { no: "å levere", en: "to deliver" },
        { no: "å følge opp", en: "to follow up" },
        { no: "lønnsom", en: "profitable" },
      ],
    },
    lessons: [
      {
        id: "mote",
        title: "Møter",
        en: "Meetings",
        tip:
          "Norwegian workplaces are flat. Everyone says 'du', including to the CEO, and first names are normal. Meetings start on time, decisions are made by consensus, and directness is expected. Don't oversell.",
        cards: [
          { no: "Skal vi sette opp et møte?", en: "Shall we set up a meeting?" },
          { no: "Passer det på tirsdag?", en: "Does Tuesday work?" },
          { no: "Jeg sender deg en kalenderinvitasjon.", en: "I'll send you a calendar invite.", alt: ["Jeg sender deg en møteinnkalling.", "Jeg sender deg en invitasjon."] },
          { no: "Kan vi ta det på video?", en: "Can we do it over video?" },
          { no: "Beklager at jeg er forsinket.", en: "Sorry I'm late.", alt: ["Beklager at jeg kom for sent."], note: "'Jeg er sen' is a common anglicism. At work, say 'forsinket'." },
          { no: "La oss komme i gang.", en: "Let's get started.", alt: ["Skal vi sette i gang?"] },
          { no: "Hva er neste steg?", en: "What's the next step?" },
          { no: "Jeg følger opp i morgen.", en: "I'll follow up tomorrow." },
          { no: "Har dere noen spørsmål?", en: "Do you have any questions?" },
          { no: "Vi tar lunsj klokka halv tolv.", en: "We have lunch at 11:30.", alt: ["Vi tar lunsj klokken halv tolv."], note: "'Halv tolv' means half TO twelve: 11:30, not 12:30. A classic trap. And yes, Norwegians eat lunch that early." },
        ],
      },
      {
        id: "salg",
        title: "Salg og kunder",
        en: "Sales & customers",
        tip:
          "Norwegian buyers dislike hype. Ask questions, listen, be concrete about value, and don't push. Discovery questions here translate straight from your GTM work.",
        cards: [
          { no: "Hva er den største utfordringen deres?", en: "What's your biggest challenge?" },
          { no: "Hvordan løser dere det i dag?", en: "How do you solve that today?" },
          { no: "Hvem tar beslutningen?", en: "Who makes the decision?" },
          { no: "Det høres interessant ut.", en: "That sounds interesting." },
          { no: "Kan du sende meg et tilbud?", en: "Can you send me a quote?" },
          { no: "Prisen er for høy.", en: "The price is too high." },
          { no: "Vi kan tilby en gratis prøveperiode.", en: "We can offer a free trial." },
          { no: "Vi må ta det opp med ledelsen.", en: "We need to raise it with management." },
          { no: "Jeg tar kontakt neste uke.", en: "I'll be in touch next week.", alt: ["Jeg tar kontakt i neste uke."] },
        ],
      },
      {
        id: "jobbprat",
        title: "Samtaler på jobben",
        en: "Conversations at work",
        tip:
          "Real exchanges with colleagues and clients: they say something, you answer. Keep it short, concrete and friendly. Norwegians value plain talk over polish.",
        cards: [
          { no: "Jeg bygger systemer som automatiserer salg.", alt: ["Jeg lager systemer som automatiserer salg."], en: "I build systems that automate sales.", cue: "Hva jobber du med?", cueEn: "What do you do?" },
          { no: "Det gikk bra, de vil ha et tilbud.", en: "It went well, they want a quote.", cue: "Hvordan gikk møtet?", cueEn: "How did the meeting go?" },
          { no: "Ja, men bare ti minutter.", alt: ["Ja, men bare i ti minutter.", "Ja, men jeg har bare ti minutter."], en: "Yes, but only ten minutes.", cue: "Har du tid til en kort prat?", cueEn: "Do you have time for a quick chat?" },
          { no: "Ja, det skal jeg få til.", en: "Yes, I'll make that happen.", cue: "Kan du ta det på mandag?", cueEn: "Can you take it on Monday?" },
          { no: "Vi er litt forsinket, men det går bra.", alt: ["Vi ligger litt etter skjema, men det går bra."], en: "We're a bit behind, but it's going fine.", cue: "Hva er status på prosjektet?", cueEn: "What's the status of the project?" },
          { no: "Fordi vi sparer dere tid, og det kan vi vise med tall.", en: "Because we save you time, and we can show it with numbers.", cue: "Hvorfor skal vi velge dere?", cueEn: "Why should we choose you?" },
          { no: "Ja, jeg sender den i dag.", en: "Yes, I'll send it today.", cue: "Kan du sende meg en oppsummering?", cueEn: "Can you send me a summary?" },
          { no: "Gjerne, jeg kommer om fem minutter.", alt: ["Ja, gjerne, jeg kommer om fem minutter."], en: "Sure, I'll be there in five minutes.", cue: "Skal vi ta lunsj?", cueEn: "Shall we have lunch?" },
        ],
      },
      {
        id: "epost",
        title: "E-post og jobbprat",
        en: "Email & talking about work",
        tip:
          "Norwegian work email is short and friendly. 'Hei' is a fine opener even to a stranger, and 'Mvh' (med vennlig hilsen) is the standard sign-off. In July almost everyone is on 'fellesferie', so nothing gets decided until August.",
        cards: [
          { no: "Takk for et godt møte.", en: "Thanks for a good meeting." },
          { no: "Vedlagt finner du presentasjonen.", en: "Please find the presentation attached.", note: "'Vedlagt' (attached) comes first, so the verb comes next: finner du." },
          { no: "Gi beskjed hvis du har spørsmål.", en: "Let me know if you have any questions.", alt: ["Gi beskjed om du har spørsmål.", "Gi beskjed hvis du har noen spørsmål."] },
          { no: "Med vennlig hilsen", en: "Kind regards", alt: ["Mvh"] },
          { no: "Ha en fin helg!", en: "Have a nice weekend!" },
          { no: "Jeg jobber med automatisering.", en: "I work with automation." },
          { no: "Jeg har ansvar for salgsprosessene.", en: "I'm responsible for the sales processes." },
          { no: "Hele kontoret har ferie i juli.", en: "The whole office is on vacation in July." },
        ],
      },
    ],
  },
  {
    id: "nordnorsk",
    emoji: "🌌",
    title: "Nordnorsk",
    en: "Northern Norwegian",
    stage: "Stage 8 · Northern Norwegian",
    requires: ["grunnmur", "kjonn-u", "boying", "setninger", "uttrykk"],
    blurb:
      "Understanding and talking like people in Tromsø, Bodø and Lofoten. Dialects change from town to town, so this teaches the features most northerners share. Each phrase shows the standard Bokmål too. Unlocks once you've finished the grammar, conjugation, sentence-structure and sayings stages.",
    primer: {
      intro:
        "Northern Norwegian uses the same grammar you already know, with different small words and shorter endings. Learn the swaps below and most of it becomes easy to follow.",
      grammar: [
        {
          title: "The pronoun swap",
          body: "jeg → æ, meg → mæ, deg → dæ, seg → sæ, hun → ho, dere → dokker, de/dem → dæm. 'Er' is often just 'e'.",
          examples: [{ no: "Æ e trøtt, men ho e ikkje trøtt.", en: "I'm tired, but she isn't." }],
        },
        {
          title: "Question words start with k",
          body: "hva → ka, hvor → kor, hvem → kem, hvordan → kordan or koss. Northerners also often skip verb-second in questions: Ka du sa?",
          examples: [{ no: "Ka du driv med?", en: "What are you up to?" }],
        },
        {
          title: "Shorter verbs",
          body: "The infinitive drops its -e (å spis, å kjør) and the present tense often drops its -r (æ spise). The meaning is the same as standard Bokmål.",
          examples: [{ no: "Ska vi gå og spis?", en: "Shall we go and eat?" }],
        },
      ],
      words: [
        { no: "æ", en: "I (jeg)" },
        { no: "mæ", en: "me (meg)" },
        { no: "dæ", en: "you, object (deg)" },
        { no: "ho", en: "she (hun)" },
        { no: "dokker", en: "you all (dere)" },
        { no: "dæm", en: "they, them (de, dem)" },
        { no: "ka", en: "what (hva)" },
        { no: "kor", en: "where (hvor)" },
        { no: "kem", en: "who (hvem)" },
        { no: "ikkje", en: "not (ikke)" },
      ],
    },
    lessons: [
      {
        id: "nord-ord",
        title: "Æ og dæ",
        en: "Pronouns & question words",
        tip:
          "The first thing you'll hear up north is the pronouns: jeg → æ, meg → mæ, deg → dæ, seg → sæ, hun → ho, dere → dokker, de/dem → dæm. Question words start with k: hva → ka, hvor → kor, hvem → kem, hvordan → kordan. 'Er' is often just 'e'. There's no official spelling, so people write it the way they say it, and spellings vary. Northerners also often skip verb-second in questions (ka du sa?, kor du bor?).",
        cards: [
          { no: "Æ e trøtt.", en: "I'm tired.", std: "Jeg er trøtt." },
          { no: "Ka sa du?", en: "What did you say?", alt: ["Ka du sa?"], std: "Hva sa du?" },
          { no: "Kor e du fra?", en: "Where are you from?", std: "Hvor er du fra?" },
          { no: "Kem e det?", en: "Who is it?", std: "Hvem er det?" },
          { no: "Kordan går det med dæ?", en: "How are you doing?", alt: ["Koss går det med dæ?"], std: "Hvordan går det med deg?" },
          { no: "Ho e fra Tromsø.", en: "She's from Tromsø.", std: "Hun er fra Tromsø." },
          { no: "Kor bor dokker?", en: "Where do you (all) live?", alt: ["Kor bor dåkker?"], std: "Hvor bor dere?" },
          { no: "Dæm kommer i mårra.", en: "They're coming tomorrow.", alt: ["Dæm kommer imårra.", "Dæm kommer i morra."], std: "De kommer i morgen." },
          { no: "Æ veit ikkje.", en: "I don't know.", std: "Jeg vet ikke.", note: "'Ikke' varies up north: ikkje and ikke are both common. (Itj is from Trøndelag.)" },
        ],
      },
      {
        id: "nord-verb",
        title: "Å snakk nordnorsk",
        en: "Verbs & sounds",
        tip:
          "Northern verbs drop endings. The infinitive loses its -e (å snakk, å spis, å kjør), and the present tense often loses its -r (æ snakke, du kjøre). You'll also hear 'softened' (palatalized) ll, nn, tt and dd sounds, strongest in Nordland and Troms, so 'kald' sounds closer to 'kaillj'. You don't need to produce that to be understood, but knowing it makes northerners much easier to follow.",
        cards: [
          { no: "Ska vi gå og spis?", en: "Shall we go and eat?", std: "Skal vi gå og spise?", note: "Infinitive without -e: spis, not spise." },
          { no: "Æ snakke litt nordnorsk.", en: "I speak a little Northern Norwegian.", std: "Jeg snakker litt nordnorsk.", note: "Present tense without -r." },
          { no: "Det e kaldt ute i dag.", en: "It's cold out today.", std: "Det er kaldt ute i dag." },
          { no: "Æ måtte jobb lenge.", en: "I had to work for a long time.", std: "Jeg måtte jobbe lenge." },
          { no: "Ska vi ta en tur på fjellet?", en: "Shall we go for a hike in the mountains?", std: "Skal vi ta en tur på fjellet?" },
          { no: "Æ har vært på jobb heile dagen.", en: "I've been at work all day.", std: "Jeg har vært på jobb hele dagen.", note: "Hele → heile: northern dialects keep the old diphthong." },
          { no: "Ta dæ en kaffe!", en: "Have a coffee!", std: "Ta deg en kaffe!" },
          { no: "Det e godt å vær heime.", en: "It's good to be home.", std: "Det er godt å være hjemme." },
        ],
      },
      {
        id: "nord-kultur",
        title: "Nordlys og mørketid",
        en: "Northern expressions & life",
        tip:
          "Northerners are known for being direct and warm, and for swearing casually: 'faen' is almost punctuation up north, though it's still not grandma-safe everywhere. Life is shaped by the light: mørketida (the polar night) in winter, and the midnight sun in summer.",
        cards: [
          { no: "Dæven døtte!", en: "Well I'll be! / Wow!", level: "safe", note: "A mild, old-fashioned exclamation of surprise, heard across Norway and very much up north." },
          { no: "mørketida", en: "the polar night (dark season)", alt: ["mørketiden"] },
          { no: "midnattssola", en: "the midnight sun", alt: ["midnattssolen"] },
          { no: "nordlyset", en: "the northern lights" },
          { no: "fjæra", en: "the shore at low tide", alt: ["fjæren"] },
          { no: "Det e ikkje så nøye.", en: "It's not that important.", std: "Det er ikke så nøye." },
          { no: "Ka faen?", en: "What the hell?", std: "Hva faen?", level: "strong" },
        ],
      },
    ],
  },
  {
    id: "bergen",
    emoji: "🎓",
    title: "Bergenstesten",
    en: "Bergen test prep",
    stage: "Stage 9 · Bergen test",
    blurb:
      "Preparing for Test i norsk – høyere nivå (B2/C1): the phrases and structures the written and oral tests reward, plus a grammar-trap drill. Practice the oral test with the tutor's exam mode in the Talk tab.",
    primer: {
      intro:
        "Test i norsk – høyere nivå (Bergenstesten) is run by Folkeuniversitetet and measures level B2 or C1: Bestått = B2, Godt bestått = C1, Ikke bestått = below B2. It has two separate tests. The written test takes about 5 to 5½ hours in two sittings with a break, and has five parts: reading comprehension, listening comprehension, summary (referat), grammar & vocabulary, and written production. You must pass every part to pass, and get 'Godt bestått' on at least three parts for 'Godt bestått' overall. The oral test takes about 15–20 minutes: describing a picture (sometimes a graph), giving and justifying your opinion on a statement, and a conversation with the examiner, often opened with a short presentation of yourself as a warm-up. Folkeuniversitetet's pages describe the parts slightly differently, so check the current description on folkeuniversitetet.no before you register.",
      grammar: [
        {
          title: "What B2 and C1 mean",
          body: "B2: you understand the main content of complex texts, take part in conversation fluently enough that it isn't a strain for native speakers, and write clear, detailed texts arguing for and against. C1: you understand long, demanding texts and implicit meaning, speak fluently without searching for words, and write well-structured texts using a variety of sentence patterns and linking words.",
          examples: [],
        },
        {
          title: "How to structure an essay",
          body: "Introduction (what you'll discuss), two or three body paragraphs (one argument each, with an example), and a conclusion with your view. Examiners look for linking words, varied sentence structure, correct verb-second and agreement, and a range of vocabulary beyond everyday words.",
          examples: [
            { no: "For det første… For det andre… Avslutningsvis…", en: "First… Second… In conclusion…" },
          ],
        },
        {
          title: "A summary (referat) is not an essay",
          body: "Retell the text's main points in your own words, with no opinions of your own. Use reporting verbs (forfatteren mener, hevder, skriver) and 'ifølge' (according to).",
          examples: [{ no: "Ifølge forfatteren er prisene for høye.", en: "According to the author, prices are too high." }],
        },
      ],
      words: [
        { no: "å drøfte", en: "to discuss (in writing)" },
        { no: "å hevde", en: "to claim" },
        { no: "å påstå", en: "to assert, claim" },
        { no: "en påstand", en: "a statement, claim" },
        { no: "en fordel", en: "an advantage" },
        { no: "en ulempe", en: "a disadvantage" },
        { no: "ifølge", en: "according to" },
        { no: "til tross for", en: "despite" },
        { no: "på grunn av", en: "because of" },
        { no: "dermed", en: "thus, consequently" },
        { no: "avslutningsvis", en: "in conclusion" },
        { no: "alt i alt", en: "all in all" },
      ],
    },
    lessons: [
      {
        id: "eksamen-skriving",
        title: "Skriftlig produksjon",
        en: "Writing: essay structure",
        tip:
          "The written test rewards clear structure and linking words. Each of these openers takes slot 1, so the verb follows: 'For det første ER det billigere', not 'For det første det er'.",
        cards: [
          { no: "I denne teksten skal jeg drøfte fordeler og ulemper ved hjemmekontor.", en: "In this text I will discuss the pros and cons of working from home." },
          { no: "For det første er det billigere.", map: "[X:For det første] [V:er] [S:det] [R:billigere]", en: "First, it's cheaper." },
          { no: "For det andre sparer man tid.", en: "Second, you save time." },
          { no: "På den annen side kan det bli ensomt.", en: "On the other hand, it can get lonely.", alt: ["På den andre siden kan det bli ensomt."] },
          { no: "Det finnes flere grunner til dette.", en: "There are several reasons for this." },
          { no: "Mange mener at det er for dyrt å bo i byen.", en: "Many people think it's too expensive to live in the city." },
          { no: "Til tross for dette velger mange å bo i Oslo.", map: "[X:Til tross for dette] [V:velger] [S:mange] [R:å bo i Oslo]", en: "Despite this, many choose to live in Oslo." },
          { no: "Avslutningsvis vil jeg si at begge deler har fordeler.", en: "In conclusion, I'd say both have advantages." },
          { no: "Alt i alt er jeg positiv.", en: "All in all, I'm positive." },
        ],
      },
      {
        id: "eksamen-referat",
        title: "Referat",
        en: "Summary: retelling a text",
        tip:
          "A referat retells the main points in your own words, without your own opinions. Use the present tense and reporting phrases: teksten handler om, forfatteren mener, ifølge artikkelen.",
        cards: [
          { no: "Teksten handler om boligmarkedet i Norge.", en: "The text is about the housing market in Norway." },
          { no: "Forfatteren mener at prisene er for høye.", en: "The author thinks prices are too high." },
          { no: "Ifølge artikkelen har prisene steget med ti prosent.", en: "According to the article, prices have risen by ten percent." },
          { no: "Hovedpoenget er at unge ikke har råd.", en: "The main point is that young people can't afford it.", note: "Ha råd (til) = afford." },
          { no: "Videre peker forfatteren på flere løsninger.", en: "Furthermore, the author points to several solutions." },
          { no: "Artikkelen konkluderer med at noe må gjøres.", en: "The article concludes that something must be done." },
          { no: "Forfatteren hevder at staten bør bygge flere boliger.", en: "The author claims the state should build more housing." },
        ],
      },
      {
        id: "eksamen-muntlig",
        title: "Muntlig: presentasjon og bilde",
        en: "Oral: presenting yourself & a picture",
        tip:
          "The core of the oral test is describing a picture: move from the big picture to details (i forgrunnen, i bakgrunnen), then say what you think is happening. Be ready to say a little about yourself too, as a warm-up.",
        cards: [
          { no: "Jeg kommer fra USA, men familien min er norsk.", en: "I'm from the US, but my family is Norwegian." },
          { no: "Jeg lærer norsk fordi jeg vil snakke med familien min.", en: "I'm learning Norwegian because I want to talk with my family." },
          { no: "På bildet ser jeg en familie som spiser middag.", en: "In the picture I see a family having dinner." },
          { no: "I forgrunnen er det et stort bord.", en: "In the foreground there's a big table." },
          { no: "I bakgrunnen kan man se fjell.", en: "In the background you can see mountains." },
          { no: "Det ser ut som om de har det hyggelig.", en: "It looks like they're having a nice time.", alt: ["Det ser ut som de har det hyggelig."] },
          { no: "Det er sikkert jul.", en: "It's probably Christmas." },
        ],
      },
      {
        id: "eksamen-pastand",
        title: "Muntlig: mening om en påstand",
        en: "Oral: your opinion on a statement",
        tip:
          "You'll get a statement and have to take a position. Examiners want a clear opinion, reasons, and some nuance: agree partly, give an argument for and against, and finish with your view.",
        cards: [
          { no: "Jeg er delvis enig i påstanden.", en: "I partly agree with the statement." },
          { no: "Det er mye som taler for det.", en: "There's a lot to be said for it." },
          { no: "Et argument mot er at det koster mye.", en: "An argument against is that it costs a lot." },
          { no: "Samtidig må vi huske at ikke alle har råd.", en: "At the same time, we have to remember that not everyone can afford it." },
          { no: "Personlig synes jeg at det er en god idé.", en: "Personally, I think it's a good idea." },
          { no: "Det kommer an på situasjonen.", en: "It depends on the situation." },
          { no: "Kan du gjenta spørsmålet?", en: "Could you repeat the question?", note: "Fine to ask in the exam. Better than guessing." },
          { no: "Mener du at det er for dyrt?", en: "Do you mean it's too expensive?" },
        ],
      },
      {
        id: "eksamen-grammatikk",
        title: "Grammatikkfeller",
        en: "Grammar traps on the test",
        tip:
          "The grammar part tests the patterns that separate B1 from B2. Expect sin vs hans, the pluperfect with verb-second, relative clauses with 'som', indirect questions with 'om', the passive, and 'jo… desto'. Each card in this lesson is one of those patterns.",
        cards: [
          { no: "Han tok med seg kona si.", en: "He brought his (own) wife.", alt: ["Han tok med seg kona sin.", "Han tok med seg konen sin."], note: "Si/sin = his own." },
          { no: "Etter at vi hadde spist, gikk vi en tur.", map: "[C:Etter at] [S:vi] [V:hadde] [R:spist] | [V:gikk] [S:vi] [R:en tur]", en: "After we had eaten, we went for a walk.", note: "Pluperfect (hadde spist), then the main clause starts with its verb." },
          { no: "Boka som jeg leste, var spennende.", en: "The book I read was exciting.", alt: ["Boken som jeg leste, var spennende.", "Boka jeg leste, var spennende."] },
          { no: "Jo mer jeg øver, desto bedre blir jeg.", en: "The more I practice, the better I get.", alt: ["Jo mer jeg øver, jo bedre blir jeg."] },
          { no: "Hun spurte om jeg ville komme.", en: "She asked if I wanted to come.", note: "Indirect yes/no question: om." },
          { no: "Huset ble bygget i 1950.", en: "The house was built in 1950.", alt: ["Huset ble bygd i 1950."], note: "Passive with bli + participle." },
          { no: "Møtet må utsettes.", en: "The meeting has to be postponed.", note: "The s-passive: common after modal verbs." },
          { no: "Jeg har aldri vært i Bergen.", en: "I've never been to Bergen.", note: "Aldri sits where ikke would." },
        ],
      },
    ],
  },
];

export const ALL_LESSONS: { unit: Unit; lesson: Lesson }[] = UNITS.flatMap((unit) =>
  unit.lessons.map((lesson) => ({ unit, lesson })),
);

export const ALL_CARDS: Card[] = ALL_LESSONS.flatMap(({ lesson }) => lesson.cards);

/** Primer word-list entries as practice cards (the inflected forms go in the note). */
export const wordCard = (w: PrimerWord): Card => ({ no: w.no, en: w.en, note: [w.forms, w.note].filter(Boolean).join(". ") || undefined });

export const ALL_WORDS: Card[] = UNITS.flatMap((u) => (u.primer?.words ?? []).map(wordCard));

/** Every practisable card by its key: lesson phrases first, then primer words not already a phrase. */
export const CARD_BY_NO: Map<string, Card> = new Map([...ALL_WORDS, ...ALL_CARDS].map((c) => [c.no, c]));

export const LEVEL_LABEL: Record<Level, string> = {
  safe: "family-safe",
  mild: "casual",
  strong: "strong",
};
