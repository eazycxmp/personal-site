/*
 * Course content for the Norwegian tutor. Bokmål, Oslo-ish spoken norm.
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
  blurb: string;
  lessons: Lesson[];
};

export const UNITS: Unit[] = [
  {
    id: "fiks",
    emoji: "🇺🇸",
    title: "Fiks amerikansk-norsken",
    en: "Fix your American Norwegian",
    blurb:
      "You can already talk. These are the habits that give away an English speaker: word order, where 'ikke' goes, and false friends.",
    lessons: [
      {
        id: "v2",
        title: "Verbet på plass nummer to",
        en: "The verb comes second",
        tip:
          "The biggest giveaway of an American accent isn't the R. It's word order. In a main clause the verb is always the second element. Start with anything except the subject (a time, a place, 'derfor') and the subject moves behind the verb: 'I dag skal jeg', never 'I dag jeg skal'.",
        cards: [
          { no: "I dag skal jeg jobbe.", en: "Today I'm working.", note: "Time first, verb second, subject third. 'I dag jeg skal' is the classic English-speaker slip." },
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
          { no: "Jeg vet at han ikke kommer.", en: "I know that he isn't coming.", note: "After 'at', ikke goes BEFORE the verb: at han ikke kommer." },
          { no: "Hvis du ikke vil, er det greit.", en: "If you don't want to, that's fine.", note: "Two lessons in one: ikke before 'vil' inside the hvis-clause, and the main clause flips to 'er det'." },
          { no: "Jo!", en: "Yes! (to a negative question)", note: "'Kommer du ikke?' 'Jo!' Answering 'ja' to a negative question sounds confused. 'Jo' means 'yes, contrary to what you said'." },
          { no: "Kommer du ikke?", en: "Aren't you coming?" },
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
          { no: "bilen min", en: "my car", note: "The noun takes its definite form, then the possessive. 'Min bil' means MY car (not yours)." },
          { no: "kona mi", en: "my wife", alt: ["kona min", "konen min"] },
          { no: "mannen min", en: "my husband" },
          { no: "Beklager!", en: "I apologize! (formal sorry)", note: "'Unnskyld' is both 'excuse me' and the everyday 'sorry' (use it with family). 'Beklager' is a more formal 'I apologize / I'm sorry to say': 'Beklager, vi er utsolgt.'" },
          { no: "Det går fint.", en: "That's fine / that works." },
        ],
      },
    ],
  },
  {
    id: "familie",
    emoji: "👨‍👩‍👧‍👦",
    title: "Familien",
    en: "The family",
    blurb: "Who's who, the dinner table, catching up with relatives, and how Norwegians say 'love you' to family.",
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
          { no: "Nei takk, jeg er mett.", en: "No thanks, I'm full." },
          { no: "Skål!", en: "Cheers!" },
          { no: "Takk for maten!", en: "Thanks for the meal!", note: "Say it every time, when you leave the table." },
          { no: "Velbekomme!", en: "You're welcome! (reply to 'takk for maten')", alt: ["Vel bekomme!"] },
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
          { no: "Bare bra, takk. Og du?", en: "Good, thanks. And you?" },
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
    id: "slang",
    emoji: "🗣️",
    title: "Slang og småord",
    en: "Slang & filler words",
    blurb:
      "What your cousins actually say. Everyday slang, the little words that make you sound native, Oslo street talk, and swear words, each marked by whether it's safe at the table.",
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
          { no: "Null stress.", en: "No stress / no worries.", level: "safe" },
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
        id: "oslo",
        title: "Oslo-prat",
        en: "Oslo street talk",
        tip:
          "Young people in Oslo mix Norwegian with words from Arabic, Berber, Urdu and English. People call it 'kebabnorsk'. Your teenage cousins will use it, your aunt probably won't, and older relatives may smile if you do.",
        cards: [
          { no: "Halla!", en: "Hey!", level: "safe" },
          { no: "Skjer'a?", en: "What's up?", alt: ["Skjera?", "Hva skjer?", "Hva skjer, da?"], level: "safe", note: "From 'Hva skjer, da?'" },
          { no: "Åssen går'e?", en: "How's it going?", alt: ["Åssen går det?", "Hvordan går det?"], level: "safe", note: "Spoken form of 'Hvordan går det?'" },
          { no: "Snakkes!", en: "Talk soon!", level: "safe" },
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
    id: "hverdag",
    emoji: "🏔️",
    title: "Hverdag og friluft",
    en: "Everyday life & outdoors",
    blurb: "Small talk about the weather, cabin trips, the word 'koselig', and climbing vocabulary for when you go with family.",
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
    id: "flytende",
    emoji: "💬",
    title: "Mot flytende",
    en: "Toward fluency",
    blurb: "Keeping a conversation going: agreeing, asking someone to slow down, and telling a story in the past tense.",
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
          { no: "Jeg jobber med automatisering.", en: "I work with automation." },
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
