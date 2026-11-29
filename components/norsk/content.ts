/*
 * Course content for the Norwegian tutor. Bokmål, Oslo-ish spoken norm.
 *
 * The order is the curriculum: grammar first, then common sayings, conversation, deeper
 * conversation and vocabulary, Northern Norwegian dialect (locked until the basics are done),
 * slang, and business Norwegian.
 *
 * Every card's `no` string must be unique across the whole course: it is the key the
 * spaced-repetition store uses. `alt` lists other Norwegian answers accepted when typing.
 * `level` only appears on slang and swearing, and says whether it is safe at a family table.
 */

export type Level = "safe" | "mild" | "strong";

export type Card = {
  no: string;
  en: string;
  note?: string;
  alt?: string[];
  level?: Level;
  /** For dialect cards: the standard Bokmål version. Shown alongside, and accepted when speaking. */
  std?: string;
  /** For dialogue cards: what the other person says. The card itself is your reply. */
  cue?: string;
  cueEn?: string;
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
      "How Norwegian is built: verbs that don't change for the person, nouns that carry 'the' on the end, adjectives that agree, and how questions work. Short sentences, drilled until they're automatic.",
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
      {
        id: "sporsmal",
        title: "Spørsmål",
        en: "Asking questions",
        tip:
          "For a yes/no question, put the verb first: Du snakker norsk → Snakker du norsk? No 'do' needed. For other questions, start with a question word, then the verb: Hvor bor du? Most question words start with hv-, pronounced as v: hva (what), hvor (where), hvem (who), hvorfor (why), hvordan (how), hvilken (which). The odd one out is når (when).",
        cards: [
          { no: "Snakker du norsk?", en: "Do you speak Norwegian?", note: "Verb first = a question. No 'do'." },
          { no: "Har du barn?", en: "Do you have children?" },
          { no: "Hvor bor du?", en: "Where do you live?", note: "Hv- is pronounced v: 'vor'." },
          { no: "Hva gjør du i morgen?", en: "What are you doing tomorrow?" },
          { no: "Når kommer dere?", en: "When are you (all) coming?" },
          { no: "Hvem er det?", en: "Who is it?" },
          { no: "Hvorfor er du trøtt?", en: "Why are you sleepy?" },
          { no: "Hvordan sier man det?", en: "How do you say that?", note: "'Man' is the general 'you/one'." },
          { no: "Hvilken bil er din?", en: "Which car is yours?" },
          { no: "Hvor mye koster det?", en: "How much does it cost?" },
        ],
      },
    ],
  },
  {
    id: "setninger",
    emoji: "🏗️",
    title: "Setningsbygging",
    en: "Building sentences",
    stage: "Stage 1 · Grammar",
    blurb:
      "Where English speakers go wrong: the verb-second rule, where 'ikke' goes, can/must/want, the past tense, 'sin' vs 'hans', and sentences with because, if and when.",
    lessons: [
      {
        id: "v2",
        title: "Verbet på plass nummer to",
        en: "The verb comes second",
        tip:
          "The biggest giveaway of an American accent isn't the R. It's word order. Think of a Norwegian sentence as slots: the verb that carries the tense ALWAYS sits in slot 2. Slot 1 can hold anything: the subject (Jeg | jobber), a time (I dag | jobber | jeg), a place, even an object (Fisk | spiser | jeg ikke). If the subject isn't in slot 1, it moves to just after the verb. That's why it's 'I dag skal jeg jobbe' and never 'I dag jeg skal'. English used to work this way too ('Here comes the bus' is a leftover).",
        cards: [
          { no: "I dag skal jeg jobbe.", en: "Today I'll be working.", note: "Slot 1: I dag. Slot 2: skal (the verb with the tense). Then jeg, then the rest. 'I dag jeg jobbe' has two slips: jeg is in the verb's slot, and jobbe is missing its -r. Either 'I dag skal jeg jobbe' (with skal, jobbe stays as is) or 'I dag jobber jeg'." },
          { no: "I dag jobber jeg hjemme.", en: "Today I'm working from home.", note: "No skal, so the main verb itself takes slot 2, with its present-tense -r: jobber." },
          { no: "Fisk spiser jeg ikke.", en: "Fish, I don't eat.", note: "Even an object can go in slot 1 for emphasis. The verb still comes second." },
          { no: "I morgen drar vi på hytta.", en: "Tomorrow we're going to the cabin.", alt: ["I morgen drar vi på hytten."] },
          { no: "Nå må vi gå.", en: "Now we have to go." },
          { no: "Etter middagen går vi en tur.", en: "After dinner we'll go for a walk.", alt: ["Etter middag går vi en tur."], note: "Present tense is normal for plans. No 'will' needed." },
          { no: "Derfor kom jeg ikke.", en: "That's why I didn't come.", note: "'Derfor' (therefore) at the start flips the subject and verb too." },
          { no: "Heldigvis var det sol.", en: "Luckily it was sunny." },
          { no: "Hjemme snakker vi norsk.", en: "At home we speak Norwegian." },
        ],
      },
      {
        id: "ikke",
        title: "Hvor går 'ikke'?",
        en: "Where 'not' goes",
        tip:
          "Norwegian has no 'do' helper. 'I don't like' is just 'jeg liker ikke'. 'Ikke' goes right after the conjugated verb (or after the subject, when the subject comes after the verb: 'Derfor kom jeg ikke'). But in a subordinate clause (after at, hvis, fordi, når) it moves in front of the verb. And when someone asks a negative question, 'yes' is 'jo', not 'ja'.",
        cards: [
          { no: "Jeg liker ikke kaffe.", en: "I don't like coffee.", note: "No 'do'. Verb, then ikke." },
          { no: "Jeg har ikke sett den.", en: "I haven't seen it.", alt: ["Jeg har ikke sett det."], note: "With two verbs, ikke goes after the first one." },
          { no: "Vi skal ikke dra ennå.", en: "We're not leaving yet.", alt: ["Vi skal ikke dra enda."] },
          { no: "Jeg vet at han ikke kommer.", en: "I know that he isn't coming.", alt: ["Jeg vet han ikke kommer."], note: "'At' is just English 'that': I know THAT he isn't coming. English usually drops it, and Norwegian can too in speech ('Jeg vet han ikke kommer'). What matters is the order inside: subject, then ikke, then the verb: at han ikke kommer." },
          { no: "Hvis du ikke vil, er det greit.", en: "If you don't want to, that's fine.", note: "Two lessons in one: ikke before 'vil' inside the hvis-clause, and the main clause flips to 'er det'." },
          { no: "Jo!", en: "Yes! (to a negative question)", note: "'Kommer du ikke?' 'Jo!' Answering 'ja' to a negative question sounds confused. 'Jo' means 'yes, contrary to what you said'." },
          { no: "Kommer du ikke?", en: "Aren't you coming?" },
        ],
      },
      {
        id: "modal",
        title: "Kan, vil, skal, må",
        en: "Can, want, will, must",
        tip:
          "After kan (can), vil (want to), skal (will / be going to), må (must) and bør (should), the next verb is a bare infinitive, without 'å': Jeg kan snakke. Most other verbs that take an infinitive need 'å': Jeg liker å lese. (A few, like 'la', don't: La oss gå.) Note 'vil' means want to, not will. The future is usually 'skal' (a plan) or 'kommer til å' (a prediction).",
        cards: [
          { no: "Jeg kan snakke litt norsk.", en: "I can speak a little Norwegian.", note: "Kan + infinitive, no 'å'." },
          { no: "Vi må dra snart.", en: "We have to leave soon." },
          { no: "Hun vil ha kaffe.", en: "She wants coffee.", note: "'Vil' = want. It's NOT the English 'will'." },
          { no: "Skal vi spise?", en: "Shall we eat?" },
          { no: "Du bør hvile.", en: "You should rest." },
          { no: "Det kommer til å regne.", en: "It's going to rain.", note: "'Kommer til å' = a prediction about the future." },
          { no: "Jeg liker å lese.", en: "I like to read.", note: "Not a modal, so it needs 'å'." },
          { no: "Det er gøy å lære norsk.", en: "It's fun to learn Norwegian." },
          { no: "Jeg prøver å forstå.", en: "I'm trying to understand." },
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
          { no: "I går jobbet jeg hjemme.", en: "Yesterday I worked from home.", note: "jobbe → jobbet. And V2: I går jobbet jeg." },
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
        id: "preposisjoner",
        title: "På, i, til – og hjemme, hjem",
        en: "Little place & time words",
        tip:
          "Prepositions don't map one-to-one from English, so learn them in phrases. 'I' is for inside and for cities, countries and months: i Oslo, i USA, i juli. 'På' is for work, shops, events, islands, languages and weekdays: på jobb, på butikken, på kino, på norsk, på mandag. 'Til' is the direction you're heading: til Oslo, til butikken. But with places that take 'på', the 'på' often stays even when you're going there: jeg skal på jobb, på kino, på hytta (til hytta works too). 'Hjemme' is where you are (at home); 'hjem' is where you're going (home). For time: 'om' is in the future (om en time = in an hour), and 'for … siden' is 'ago'.",
        cards: [
          { no: "Jeg er hjemme.", en: "I'm at home.", note: "Hjemme = at home (where you are)." },
          { no: "Jeg går hjem nå.", en: "I'm heading home now (leaving now).", note: "Hjem = home (where you're going). No 'til' needed." },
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
        id: "leddsetning",
        title: "Fordi, hvis, når",
        en: "Linking ideas",
        tip:
          "Words like at (that), fordi (because), hvis (if), når (when), om (whether), mens (while) and selv om (even though) start a sub-clause. 'At' is the one English speakers trip on: it's simply 'that' in 'I know that…', 'she says that…'. English usually leaves 'that' out; Norwegian usually keeps 'at', though it can be dropped in speech. Inside it, the word order is subject, then 'ikke', then the verb. And when the sub-clause comes first, it counts as the first element, so the main clause starts with its verb: Hvis det regner, blir vi hjemme.",
        cards: [
          { no: "Jeg kommer ikke fordi jeg er syk.", en: "I'm not coming because I'm sick." },
          { no: "Hvis det regner, blir vi hjemme.", en: "If it rains, we'll stay home.", note: "Sub-clause first → the main clause starts with its verb: blir vi." },
          { no: "Når jeg er ferdig, ringer jeg deg.", en: "When I'm done, I'll call you." },
          { no: "Jeg vet ikke om hun kommer.", en: "I don't know if she's coming.", note: "'Om' = whether. 'Hvis' is only for conditions." },
          { no: "Hun sier at hun er trøtt.", en: "She says she's tired.", alt: ["Hun sier hun er trøtt."] },
          { no: "Mens jeg lagde mat, ringte mamma.", en: "While I was cooking, mom called.", alt: ["Mens jeg laget mat, ringte mamma."] },
          { no: "Selv om det er kaldt, går vi på tur.", en: "Even though it's cold, we're going hiking." },
          { no: "Jeg tror at du har rett.", en: "I think you're right.", alt: ["Jeg tror du har rett."], note: "'At' = 'that' (I think that you're right). Often dropped in speech, just like in English." },
          { no: "Jeg håper at du kommer.", en: "I hope you'll come.", alt: ["Jeg håper du kommer."], note: "Håper at… = hope that…. With 'at', the verb stays in the present: kommer." },
          { no: "Det er synd at du må dra.", en: "It's a shame you have to leave.", alt: ["Det er synd du må dra."] },
        ],
      },
    ],
  },
  {
    id: "uttrykk",
    emoji: "💬",
    title: "Vanlige uttrykk",
    en: "Common sayings",
    stage: "Stage 2 · Sayings",
    blurb:
      "The fixed phrases Norwegians use every day: courtesy, sounding natural rather than textbook, false friends, and the sayings your family repeats.",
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
    id: "familie",
    emoji: "👨‍👩‍👧‍👦",
    title: "Familien",
    en: "Talking with family",
    stage: "Stage 3 · Conversation",
    blurb:
      "Who's who, arriving at the door, the dinner table, catching up, and how Norwegians say 'love you'. Dialogue lessons have you answer what a relative says.",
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
    stage: "Stage 3 · Conversation",
    blurb:
      "Keeping a conversation going, small talk, the weather, cabin trips and 'koselig', and climbing talk for when you go out with family.",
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
          { no: "Kan du snakke litt saktere?", en: "Could you speak a little slower?" },
          { no: "Hva mener du?", en: "What do you mean?" },
          { no: "Jeg skjønner.", en: "I get it.", alt: ["Jeg forstår."] },
          { no: "Jeg er enig.", en: "I agree." },
          { no: "Jeg er uenig.", en: "I disagree." },
          { no: "Det kommer an på.", en: "It depends." },
          { no: "Det spiller ingen rolle.", en: "It doesn't matter." },
        ],
      },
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
    id: "dypere",
    emoji: "🧠",
    title: "Dypere samtaler",
    en: "Deeper conversation",
    stage: "Stage 4 · Complex conversation",
    blurb:
      "Getting past the basics: linking ideas into longer speech, giving and defending opinions, telling stories, what-ifs and wishes, and talking about feelings.",
    lessons: [
      {
        id: "binde",
        title: "Dessuten, likevel, altså",
        en: "Linking words for longer speech",
        tip:
          "Getting past basic conversation is mostly about linking ideas instead of stopping after one sentence. These words do that. At the start of a sentence they count as the first element, so the verb comes straight after: 'Dessuten HAR vi ikke tid', never 'Dessuten vi har'.",
        cards: [
          { no: "I tillegg er det billig.", en: "In addition, it's cheap." },
          { no: "Dessuten har vi ikke tid.", en: "Besides, we don't have time." },
          { no: "Likevel dro vi på tur.", en: "We went hiking anyway.", note: "Likevel = nevertheless, even so." },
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
        id: "meninger",
        title: "Hva synes du?",
        en: "Opinions & discussion",
        tip:
          "Real discussion means agreeing, disagreeing and hedging. Notice how often the object comes first for emphasis: 'Det er jeg enig i', 'Det tror jeg ikke'. Whatever comes first, the verb is still second.",
        cards: [
          { no: "Etter min mening er det for dyrt.", en: "In my opinion it's too expensive.", note: "'Etter min mening' is the first element, so the verb comes next: er det." },
          { no: "Det er et godt poeng.", en: "That's a good point." },
          { no: "Jeg skjønner hva du mener.", en: "I see what you mean." },
          { no: "Er du sikker på det?", en: "Are you sure about that?" },
          { no: "Det er jeg helt enig i.", en: "I completely agree with that.", note: "Object first for emphasis, then verb, then subject." },
          { no: "Det tror jeg ikke.", en: "I don't think so." },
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
    stage: "Stage 4 · Complex conversation",
    blurb:
      "The words for ideas, not things: experience, solution, responsibility, to affect, to suggest. Then using them to talk about news and society at the dinner table.",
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
    id: "nordnorsk",
    emoji: "🌌",
    title: "Nordnorsk",
    en: "Northern Norwegian",
    stage: "Stage 5 · Dialect",
    requires: ["grunnmur", "setninger", "uttrykk"],
    blurb:
      "Understanding and talking like people in Tromsø, Bodø and Lofoten. Dialects change from town to town, so this teaches the features most northerners share. Each phrase shows the standard Bokmål too. Unlocks once you've finished the grammar and sayings stages.",
    lessons: [
      {
        id: "nord-ord",
        title: "Æ og dæ",
        en: "Pronouns & question words",
        tip:
          "The first thing you'll hear up north is the pronouns: jeg → æ, meg → mæ, deg → dæ, seg → sæ, hun → ho, dere → dokker, de/dem → dæm. Question words start with k: hva → ka, hvor → kor, hvem → kem, hvordan → kordan. 'Er' is often just 'e'. There's no official spelling, so people write it the way they say it, and spellings vary. Northerners also often skip verb-second in questions: Ka du sa? Kor du bor?",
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
    id: "slang",
    emoji: "🗣️",
    title: "Slang og småord",
    en: "Slang conversation",
    stage: "Stage 6 · Slang",
    blurb:
      "What your cousins actually say: everyday slang, the little filler words, a real back-and-forth, Oslo street talk, and swear words, each marked by whether it's safe at the table.",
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
];

export const ALL_LESSONS: { unit: Unit; lesson: Lesson }[] = UNITS.flatMap((unit) =>
  unit.lessons.map((lesson) => ({ unit, lesson })),
);

export const ALL_CARDS: Card[] = ALL_LESSONS.flatMap(({ lesson }) => lesson.cards);

export const CARD_BY_NO: Map<string, Card> = new Map(ALL_CARDS.map((c) => [c.no, c]));

export const LEVEL_LABEL: Record<Level, string> = {
  safe: "family-safe",
  mild: "casual",
  strong: "strong",
};
