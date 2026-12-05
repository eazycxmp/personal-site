/*
 * The verb gym: every verb written out by conjugation group, the rule for each group, drills that
 * make you produce the forms, and the nouns and phrases each verb usually comes with.
 * Pure data and functions, tested in Node.
 */
import { normalize, shuffle, type Rng } from "./engine";

export type Tense = "inf" | "pres" | "past" | "perf";
export type Pair = { no: string; en: string; alt?: string[] };

export type Verb = {
  inf: string;
  pres: string;
  past: string;
  /** The participle, without har. */
  perf: string;
  en: string;
  /** Other accepted spellings, e.g. snakka for snakket. */
  alt?: Partial<Record<Tense, string[]>>;
  /** What usually comes after the verb, each with the whole phrase in English. The first one is used in gap sentences. */
  with: Pair[];
  /** Things you'll hear people say with this verb. */
  heard: Pair[];
  /**
   * A state rather than an action (bo, kjenne, vite): gap sentences use nå / før / lenge
   * instead of i dag / i går.
   */
  state?: boolean;
  /** Which forms the gap sentences ask for (modals have no natural perfect or infinitive frame). */
  frames?: Tense[];
  /** Subject for gap sentences when it can't be "jeg" (det for weather, sola for skinne). */
  subj?: string;
};

export type VerbGroup = {
  id: string;
  emoji: string;
  title: string;
  en: string;
  /** The pattern in one line, e.g. "-er · -et · har -et". */
  pattern: string;
  /** How to recognise the group and what happens to the verb, as short points. */
  rule: string[];
  verbs: Verb[];
};

/* Regular -et verbs also allow -a in Bokmål (snakka, har snakka), which is very common in speech. */
const a = (past: string) => ({ past: [past.replace(/et$/, "a")], perf: [past.replace(/et$/, "a")] });

export const VERB_GROUPS: VerbGroup[] = [
  {
    id: "et",
    emoji: "1️⃣",
    title: "Gruppe 1: -et",
    en: "The biggest group: past and perfect end in -et",
    pattern: "snakke → snakker → snakket → har snakket",
    rule: [
      "This is the default group. Most verbs belong here, and new verbs (like å google) join it.",
      "There's a tendency, not a rule: many have two consonants before the -e (snakke, jobbe, vaske), but lage and bade are here too, and tenke and ringe are -te verbs. When unsure, -et is the safe guess.",
      "Present: add -r to the infinitive (snakker). Past and perfect: drop the -e and add -et (snakket, har snakket).",
      "In speech, and in writing too, -a is just as correct: snakka, har snakka.",
      "lage can also go -de: lagde, har lagd.",
    ],
    verbs: [
      { inf: "snakke", pres: "snakker", past: "snakket", perf: "snakket", en: "talk, speak", alt: a("snakket"),
        with: [{ no: "med mormor", en: "talk to grandma" }, { no: "norsk", en: "speak Norwegian" }, { no: "i telefonen", en: "talk on the phone" }],
        heard: [{ no: "Vi snakkes!", en: "Talk soon!" }, { no: "Hva snakker du om?", en: "What are you talking about?" }] },
      { inf: "jobbe", pres: "jobber", past: "jobbet", perf: "jobbet", en: "work", alt: a("jobbet"),
        with: [{ no: "hjemmefra", en: "work from home" }, { no: "på kontoret", en: "work at the office" }, { no: "overtid", en: "work overtime" }],
        heard: [{ no: "Jobber du i morgen?", en: "Are you working tomorrow?" }, { no: "Jeg har jobbet hele dagen.", en: "I've worked all day." }] },
      { inf: "vaske", pres: "vasker", past: "vasket", perf: "vasket", en: "wash", alt: a("vasket"),
        with: [{ no: "opp", en: "do the dishes" }, { no: "klær", en: "wash clothes" }, { no: "bilen", en: "wash the car" }],
        heard: [{ no: "Kan du vaske opp?", en: "Can you do the dishes?" }] },
      { inf: "klatre", pres: "klatrer", past: "klatret", perf: "klatret", en: "climb", alt: a("klatret"),
        with: [{ no: "inne", en: "climb indoors" }, { no: "ute", en: "climb outdoors" }, { no: "i fjellet", en: "climb in the mountains" }],
        heard: [{ no: "Skal vi klatre i helga?", en: "Shall we climb this weekend?" }] },
      { inf: "handle", pres: "handler", past: "handlet", perf: "handlet", en: "shop", alt: a("handlet"),
        with: [{ no: "mat", en: "buy groceries" }, { no: "på butikken", en: "shop at the store" }, { no: "inn", en: "do the shopping" }],
        heard: [{ no: "Jeg må handle på vei hjem.", en: "I have to get groceries on the way home." }] },
      { inf: "huske", pres: "husker", past: "husket", perf: "husket", en: "remember", alt: a("husket"),
        with: [{ no: "nøklene", en: "remember the keys" }, { no: "navnet", en: "remember the name" }, { no: "bursdagen hennes", en: "remember her birthday" }],
        heard: [{ no: "Husker du meg?", en: "Do you remember me?" }, { no: "Jeg husker ikke.", en: "I don't remember." }] },
      { inf: "vente", pres: "venter", past: "ventet", perf: "ventet", en: "wait", alt: a("ventet"),
        with: [{ no: "på bussen", en: "wait for the bus" }, { no: "på deg", en: "wait for you" }, { no: "litt", en: "wait a bit" }],
        heard: [{ no: "Vent litt!", en: "Wait a sec!" }, { no: "Hvor lenge har du ventet?", en: "How long have you been waiting?" }] },
      { inf: "åpne", pres: "åpner", past: "åpnet", perf: "åpnet", en: "open", alt: a("åpnet"),
        with: [{ no: "døra", alt: ["døren"], en: "open the door" }, { no: "vinduet", en: "open the window" }, { no: "en flaske vin", en: "open a bottle of wine" }],
        heard: [{ no: "Kan du åpne døra?", en: "Can you open the door?" }] },
      { inf: "savne", pres: "savner", past: "savnet", perf: "savnet", en: "miss", alt: a("savnet"), state: true,
        with: [{ no: "familien", en: "miss my family" }, { no: "deg", en: "miss you" }, { no: "Norge", en: "miss Norway" }],
        heard: [{ no: "Jeg savner deg.", en: "I miss you." }] },
      { inf: "lage", pres: "lager", past: "laget", perf: "laget", en: "make", alt: { past: ["lagde", "laga"], perf: ["lagd", "laga"] },
        with: [{ no: "middag", en: "make dinner" }, { no: "mat", en: "cook" }, { no: "kaffe", en: "make coffee" }],
        heard: [{ no: "Hva lager du?", en: "What are you making?" }] },
      { inf: "bade", pres: "bader", past: "badet", perf: "badet", en: "swim, bathe", alt: a("badet"),
        with: [{ no: "i sjøen", en: "swim in the sea" }, { no: "i vannet", en: "swim in the lake" }],
        heard: [{ no: "Skal vi bade?", en: "Shall we go for a swim?" }] },
      { inf: "hente", pres: "henter", past: "hentet", perf: "hentet", en: "pick up, fetch", alt: a("hentet"),
        with: [{ no: "barna", en: "pick up the kids" }, { no: "en pakke", en: "pick up a package" }, { no: "deg på stasjonen", en: "pick you up at the station" }],
        heard: [{ no: "Kan du hente meg?", en: "Can you pick me up?" }] },
      { inf: "regne", pres: "regner", past: "regnet", perf: "regnet", en: "rain", alt: a("regnet"), subj: "det",
        with: [{ no: "hele dagen", en: "rain all day" }, { no: "mye", en: "rain a lot" }],
        heard: [{ no: "Det regner igjen.", en: "It's raining again." }] },
      { inf: "våkne", pres: "våkner", past: "våknet", perf: "våknet", en: "wake up", alt: a("våknet"),
        with: [{ no: "tidlig", en: "wake up early" }, { no: "av vekkerklokka", en: "wake up to the alarm" }],
        heard: [{ no: "Er du våken?", en: "Are you awake?" }] },
      { inf: "miste", pres: "mister", past: "mistet", perf: "mistet", en: "lose", alt: {past: ["mista"], perf: ["mista"]},
        with: [{ no: "telefonen", en: "lose the phone" }, { no: "bussen", en: "miss the bus" }, { no: "nøklene", en: "lose the keys" }],
        heard: [{ no: "Jeg har mistet lommeboka.", en: "I've lost my wallet." }, { no: "Ikke mist motet!", en: "Don't lose heart!" }] },
      { inf: "beklage", pres: "beklager", past: "beklaget", perf: "beklaget", en: "apologise, be sorry", alt: {past: ["beklaga"], perf: ["beklaga"]},
        with: [{ no: "det", en: "be sorry about it" }, { no: "forsinkelsen", en: "apologise for the delay" }],
        heard: [{ no: "Beklager!", en: "Sorry!" }, { no: "Vi beklager forsinkelsen.", en: "We apologise for the delay." }] },
      { inf: "takke", pres: "takker", past: "takket", perf: "takket", en: "thank", alt: {past: ["takka"], perf: ["takka"]},
        with: [{ no: "for maten", en: "say thanks for the meal" }, { no: "for hjelpen", en: "thank someone for the help" }, { no: "ja", en: "accept (say yes, thanks)" }],
        heard: [{ no: "Jeg vil takke deg for alt.", en: "I want to thank you for everything." }, { no: "Hun takket nei til festen.", en: "She turned down the party." }] },
      { inf: "lukte", pres: "lukter", past: "luktet", perf: "luktet", en: "smell", alt: {past: ["lukta"], perf: ["lukta"]},
        with: [{ no: "godt", en: "smell good" }, { no: "vondt", en: "smell bad" }, { no: "på blomstene", en: "smell the flowers" }],
        heard: [{ no: "Det lukter godt her!", en: "It smells good in here!" }, { no: "Hva er det som lukter?", en: "What's that smell?" }] },
      { inf: "endre", pres: "endrer", past: "endret", perf: "endret", en: "change", alt: {past: ["endra"], perf: ["endra"]},
        with: [{ no: "planene", en: "change the plans" }, { no: "mening", en: "change your mind" }, { no: "seg", en: "change (itself)" }],
        heard: [{ no: "Klimaet endrer seg.", en: "The climate is changing." }, { no: "Vi har endret planene.", en: "We've changed the plans." }] },
      { inf: "heie", pres: "heier", past: "heiet", perf: "heiet", en: "cheer (for), support", alt: {past: ["heia"], perf: ["heia"]},
        with: [{ no: "på laget", en: "cheer for the team" }, { no: "på deg", en: "cheer you on" }],
        heard: [{ no: "Hvem heier du på?", en: "Who do you support?" }, { no: "Vi heier på deg!", en: "We're cheering you on!" }] },
      { inf: "lytte", pres: "lytter", past: "lyttet", perf: "lyttet", en: "listen", alt: {past: ["lytta"], perf: ["lytta"]},
        with: [{ no: "til musikk", en: "listen to music" }, { no: "til en podkast", en: "listen to a podcast" }],
        heard: [{ no: "Lytter du?", en: "Are you listening?" }, { no: "Jeg lytter til en podkast.", en: "I'm listening to a podcast." }] },
      { inf: "sjekke", pres: "sjekker", past: "sjekket", perf: "sjekket", en: "check", alt: {past: ["sjekka"], perf: ["sjekka"]},
        with: [{ no: "inn", en: "check in" }, { no: "ut", en: "check out" }, { no: "e-posten", en: "check your email" }],
        heard: [{ no: "Når må vi sjekke ut?", en: "When do we have to check out?" }, { no: "Jeg skal bare sjekke en ting.", en: "I'll just check one thing." }] },
      { inf: "lande", pres: "lander", past: "landet", perf: "landet", en: "land", alt: {past: ["landa"], perf: ["landa"]},
        with: [{ no: "i Bergen", en: "land in Bergen" }, { no: "sent", en: "land late" }],
        heard: [{ no: "Når lander flyet?", en: "When does the plane land?" }, { no: "Vi har akkurat landet.", en: "We've just landed." }] },
      { inf: "klage", pres: "klager", past: "klaget", perf: "klaget", en: "complain", alt: {past: ["klagde", "klaga"], perf: ["klagd", "klaga"]},
        with: [{ no: "på maten", en: "complain about the food" }, { no: "til kundeservice", en: "complain to customer service" }],
        heard: [{ no: "Jeg vil gjerne klage.", en: "I'd like to make a complaint." }, { no: "Hun klager alltid på været.", en: "She always complains about the weather." }] },
      { inf: "tulle", pres: "tuller", past: "tullet", perf: "tullet", en: "joke around, kid", alt: {past: ["tulla"], perf: ["tulla"]},
        with: [{ no: "med deg", en: "kid you, tease you" }, { no: "litt", en: "joke around a bit" }],
        heard: [{ no: "Tuller du?", en: "Are you kidding?" }, { no: "Jeg bare tuller!", en: "I'm just kidding!" }] },
    ],
  },
  {
    id: "et-2",
    emoji: "🔁",
    title: "Gruppe 1: -et (flere)",
    en: "More -et verbs: same rule, more verbs",
    pattern: "snakke → snakker → snakket → har snakket",
    rule: [
      "This is the default group. Most verbs belong here, and new verbs (like å google) join it.",
      "There's a tendency, not a rule: many have two consonants before the -e (snakke, jobbe, vaske), but lage and bade are here too, and tenke and ringe are -te verbs. When unsure, -et is the safe guess.",
      "Present: add -r to the infinitive (snakker). Past and perfect: drop the -e and add -et (snakket, har snakket).",
      "In speech, and in writing too, -a is just as correct: snakka, har snakka.",
      "lage can also go -de: lagde, har lagd.",
    ],
    verbs: [
      { inf: "dusje", pres: "dusjer", past: "dusjet", perf: "dusjet", en: "shower", alt: a("dusjet"),
        with: [{ no: "om morgenen", en: "shower in the morning" }, { no: "etter trening", en: "shower after working out" }],
        heard: [{ no: "Jeg må bare dusje først.", en: "I just have to shower first." }] },
      { inf: "slutte", pres: "slutter", past: "sluttet", perf: "sluttet", en: "stop, end, quit", alt: a("sluttet"),
        with: [{ no: "klokka fire", en: "finish at four" }, { no: "å røyke", en: "quit smoking" }, { no: "i jobben", en: "quit the job" }],
        heard: [{ no: "Når slutter du i dag?", en: "When do you finish today?" }] },
      { inf: "gifte", pres: "gifter", past: "giftet", perf: "giftet", en: "marry (gifte seg = get married)", alt: a("giftet"),
        with: [{ no: "seg", en: "get married" }, { no: "seg i sommer", en: "get married this summer" }],
        heard: [{ no: "De giftet seg i fjor.", en: "They got married last year." }] },
      { inf: "flytte", pres: "flytter", past: "flyttet", perf: "flyttet", en: "move (house)", alt: a("flyttet"),
        with: [{ no: "til Oslo", en: "move to Oslo" }, { no: "hjemmefra", en: "move out (of your parents' home)" }],
        heard: [{ no: "Når flyttet dere hit?", en: "When did you move here?" }] },
      { inf: "ligne", pres: "ligner", past: "lignet", perf: "lignet", en: "look like (ligne på)", alt: a("lignet"), state: true,
        with: [{ no: "på pappa", en: "look like dad" }, { no: "på deg", en: "look like you" }, { no: "på faren sin", en: "look like his/her dad" }],
        heard: [{ no: "Du ligner på mora di!", en: "You look like your mom!" }] },
      { inf: "sikre", pres: "sikrer", past: "sikret", perf: "sikret", en: "belay; secure", alt: a("sikret"),
        with: [{ no: "deg", en: "belay you" }, { no: "klatreren", en: "belay the climber" }],
        heard: [{ no: "Kan du sikre meg?", en: "Can you belay me?" }] },
      { inf: "koste", pres: "koster", past: "kostet", perf: "kostet", en: "cost", alt: a("kostet"), subj: "den",
        with: [{ no: "hundre kroner", en: "cost a hundred kroner" }, { no: "mye", en: "cost a lot" }],
        heard: [{ no: "Hvor mye koster den?", en: "How much does it cost?" }] },
      { inf: "feire", pres: "feirer", past: "feiret", perf: "feiret", en: "celebrate", alt: a("feiret"),
        with: [{ no: "jul", en: "celebrate Christmas" }, { no: "bursdagen", en: "celebrate the birthday" }],
        heard: [{ no: "Hvordan feirer dere 17. mai?", en: "How do you celebrate May 17th?" }] },
      { inf: "pynte", pres: "pynter", past: "pyntet", perf: "pyntet", en: "decorate; dress up", alt: a("pyntet"),
        with: [{ no: "juletreet", en: "decorate the Christmas tree" }, { no: "seg", en: "dress up" }],
        heard: [{ no: "Skal vi pynte juletreet i kveld?", en: "Shall we decorate the tree tonight?" }] },
      { inf: "kutte", pres: "kutter", past: "kuttet", perf: "kuttet", en: "cut", alt: a("kuttet"),
        with: [{ no: "løken", en: "cut the onion" }, { no: "brødet", en: "slice the bread" }],
        heard: [{ no: "Kutt løken i små biter.", en: "Cut the onion into small pieces." }] },
      { inf: "passe", pres: "passer", past: "passet", perf: "passet", en: "look after; suit, fit", alt: a("passet"),
        with: [{ no: "barna", en: "babysit the kids" }, { no: "godt", en: "suit well, fit well" }],
        heard: [{ no: "Passer det på søndag?", en: "Does Sunday work?" }] },
      { inf: "tegne", pres: "tegner", past: "tegnet", perf: "tegnet", en: "draw", alt: a("tegnet"),
        with: [{ no: "et bilde", en: "draw a picture" }, { no: "en hund", en: "draw a dog" }],
        heard: [{ no: "Se hva jeg har tegnet!", en: "Look what I drew!" }] },
      { inf: "krangle", pres: "krangler", past: "kranglet", perf: "kranglet", en: "argue, squabble", alt: a("kranglet"), frames: ["past", "perf"],
        with: [{ no: "med broren min", en: "argue with my brother" }, { no: "om leker", en: "fight over toys" }],
        heard: [{ no: "Ikke krangle!", en: "Don't fight!" }] },
      { inf: "rydde", pres: "rydder", past: "ryddet", perf: "ryddet", en: "tidy up, clean up", alt: a("ryddet"),
        with: [{ no: "rommet", en: "tidy the room" }, { no: "opp etter seg", en: "clean up after yourself" }],
        heard: [{ no: "Kan du rydde rommet ditt?", en: "Can you tidy your room?" }] },
      { inf: "håpe", pres: "håper", past: "håpet", perf: "håpet", en: "hope", alt: {past: ["håpa"], perf: ["håpa"]},
        with: [{ no: "på godt vær", en: "hope for good weather" }, { no: "det beste", en: "hope for the best" }],
        heard: [{ no: "Jeg håper alt er bra med deg.", en: "I hope all is well with you." }, { no: "Det håper jeg!", en: "I hope so!" }] },
    ],
  },
  {
    id: "et-3",
    emoji: "💼",
    title: "Gruppe 1: -et (på jobb)",
    en: "-et verbs for work: meetings, projects, arguments",
    pattern: "teste → tester → testet → har testet",
    rule: [
      "The same rule as the other -et groups: present -r (tester), past and perfect -et (testet, har testet).",
      "-a is just as correct in speech and writing: testa, har testa.",
      "Verbs ending in -de or -te usually go -et too: hevde → hevdet, rette → rettet, lede → ledet, drøfte → drøftet.",
    ],
    verbs: [
      { inf: "fikse", pres: "fikser", past: "fikset", perf: "fikset", en: "fix, sort out", alt: {past: ["fiksa"], perf: ["fiksa"]},
        with: [{ no: "feilen", en: "fix the bug" }, { no: "det", en: "sort it out" }, { no: "sykkelen", en: "fix the bike" }],
        heard: [{ no: "Jeg fikser det!", en: "I'll sort it out!" }, { no: "Har du fikset feilen?", en: "Have you fixed the bug?" }] },
      { inf: "teste", pres: "tester", past: "testet", perf: "testet", en: "test", alt: {past: ["testa"], perf: ["testa"]},
        with: [{ no: "løsningen", en: "test the fix" }, { no: "med ekte data", en: "test with real data" }],
        heard: [{ no: "Vi har testet alt grundig.", en: "We've tested everything thoroughly." }, { no: "Kan du teste den nye versjonen?", en: "Can you test the new version?" }] },
      { inf: "avslutte", pres: "avslutter", past: "avsluttet", perf: "avsluttet", en: "finish, end, wrap up", alt: {past: ["avslutta"], perf: ["avslutta"]},
        with: [{ no: "møtet", en: "close the meeting" }, { no: "presentasjonen", en: "finish the presentation" }, { no: "prosjektet", en: "wrap up the project" }],
        heard: [{ no: "Jeg vil avslutte med et spørsmål.", en: "I'd like to finish with a question." }, { no: "Vi avsluttet prosjektet i mai.", en: "We wrapped up the project in May." }] },
      { inf: "sammenligne", pres: "sammenligner", past: "sammenlignet", perf: "sammenlignet", en: "compare", alt: {past: ["sammenligna"], perf: ["sammenligna"]},
        with: [{ no: "tallene", en: "compare the numbers" }, { no: "med i fjor", en: "compare with last year" }],
        heard: [{ no: "Sammenlignet med i fjor er det bra.", en: "Compared with last year, it's good." }, { no: "Du kan ikke sammenligne epler og pærer.", en: "You can't compare apples and pears." }] },
      { inf: "drøfte", pres: "drøfter", past: "drøftet", perf: "drøftet", en: "discuss (weigh up, in writing)", alt: {past: ["drøfta"], perf: ["drøfta"]},
        with: [{ no: "et spørsmål", en: "discuss a question" }, { no: "fordeler og ulemper", en: "weigh pros and cons" }],
        heard: [{ no: "Drøft fordeler og ulemper ved hjemmekontor.", en: "Discuss the pros and cons of working from home." }, { no: "Vi drøftet saken på møtet.", en: "We discussed the matter at the meeting." }] },
      { inf: "hevde", pres: "hevder", past: "hevdet", perf: "hevdet", en: "claim, maintain", alt: {past: ["hevda"], perf: ["hevda"]},
        with: [{ no: "det motsatte", en: "claim the opposite" }, { no: "at det er feil", en: "claim that it's wrong" }],
        heard: [{ no: "Noen hevder at hjemmekontor gir mer stress.", en: "Some claim that working from home causes more stress." }, { no: "Han har alltid hevdet det.", en: "He has always maintained that." }] },
      { inf: "begrunne", pres: "begrunner", past: "begrunnet", perf: "begrunnet", en: "give reasons for, justify", alt: {past: ["begrunna"], perf: ["begrunna"]},
        with: [{ no: "valget", en: "justify the choice" }, { no: "svaret", en: "give reasons for the answer" }],
        heard: [{ no: "Husk å begrunne meningen din.", en: "Remember to give reasons for your opinion." }, { no: "Hvordan begrunnet hun det?", en: "How did she justify it?" }] },
      { inf: "påvirke", pres: "påvirker", past: "påvirket", perf: "påvirket", en: "influence, affect", alt: {past: ["påvirka"], perf: ["påvirka"]},
        with: [{ no: "miljøet", en: "affect the environment" }, { no: "andre", en: "influence others" }, { no: "helsa", en: "affect your health" }],
        heard: [{ no: "Det påvirker oss alle.", en: "It affects us all." }, { no: "Hvordan har teknologien påvirket deg?", en: "How has technology affected you?" }] },
      { inf: "rette", pres: "retter", past: "rettet", perf: "rettet", en: "correct; straighten", alt: {past: ["retta"], perf: ["retta"]},
        with: [{ no: "stilen", en: "mark the essay" }, { no: "feilene", en: "correct the mistakes" }, { no: "på noe", en: "correct something" }],
        heard: [{ no: "Kan du rette teksten min?", en: "Can you correct my text?" }, { no: "Læreren har rettet alle stilene.", en: "The teacher has marked all the essays." }] },
      { inf: "lede", pres: "leder", past: "ledet", perf: "ledet", en: "lead, manage, chair", alt: {past: ["leda"], perf: ["leda"]},
        with: [{ no: "et prosjekt", en: "lead a project" }, { no: "et team", en: "lead a team" }, { no: "møtet", en: "chair the meeting" }],
        heard: [{ no: "Hvem leder prosjektet?", en: "Who's leading the project?" }, { no: "Hun har ledet teamet i tre år.", en: "She has led the team for three years." }] },
      { inf: "samarbeide", pres: "samarbeider", past: "samarbeidet", perf: "samarbeidet", en: "work together, cooperate", alt: {past: ["samarbeida"], perf: ["samarbeida"]},
        with: [{ no: "med kolleger", en: "work with colleagues" }, { no: "tett", en: "work closely together" }, { no: "på tvers av avdelinger", en: "work across departments" }],
        heard: [{ no: "Vi samarbeider tett med salgsteamet.", en: "We work closely with the sales team." }, { no: "Hvordan samarbeider dere i teamet?", en: "How do you work together in the team?" }] },
    ],
  },
  {
    id: "te",
    emoji: "2️⃣",
    title: "Gruppe 2: -te",
    en: "Past ends in -te, perfect in -t",
    pattern: "spise → spiser → spiste → har spist",
    rule: [
      "Usually one consonant before the final -e (spise, lese, kjøpe), or a double consonant that gets simplified (spille → spilte, glemme → glemte).",
      "Present: add -r (spiser). Past: drop the -e and add -te (spiste). Perfect: drop the -e and add -t (har spist).",
      "Many everyday verbs live here: eat, read, buy, drive, hear, learn, call, think.",
      "Quick check: if 'spiste' sounds right, the perfect is 'har spist'. The -te and -t go together.",
    ],
    verbs: [
      { inf: "spise", pres: "spiser", past: "spiste", perf: "spist", en: "eat",
        with: [{ no: "middag", en: "eat dinner" }, { no: "frokost", en: "eat breakfast" }, { no: "ute", en: "eat out" }],
        heard: [{ no: "Har du spist?", en: "Have you eaten?" }, { no: "Vi spiser klokka fem.", en: "We eat at five." }] },
      { inf: "lese", pres: "leser", past: "leste", perf: "lest", en: "read",
        with: [{ no: "avisa", en: "read the paper" }, { no: "en bok", en: "read a book" }, { no: "nyhetene", en: "read the news" }],
        heard: [{ no: "Har du lest den?", en: "Have you read it?" }] },
      { inf: "kjøpe", pres: "kjøper", past: "kjøpte", perf: "kjøpt", en: "buy",
        with: [{ no: "mat", en: "buy food" }, { no: "billetter", en: "buy tickets" }, { no: "en gave", en: "buy a present" }],
        heard: [{ no: "Hva kjøpte du?", en: "What did you buy?" }] },
      { inf: "kjøre", pres: "kjører", past: "kjørte", perf: "kjørt", en: "drive",
        with: [{ no: "til jobben", en: "drive to work" }, { no: "bil", en: "drive (a car)" }, { no: "forsiktig", en: "drive carefully" }],
        heard: [{ no: "Kjør forsiktig!", en: "Drive safe!" }] },
      { inf: "høre", pres: "hører", past: "hørte", perf: "hørt", en: "hear, listen",
        with: [{ no: "på musikk", en: "listen to music" }, { no: "på en podkast", en: "listen to a podcast" }, { no: "nyhetene", en: "hear the news" }],
        heard: [{ no: "Har du hørt?", en: "Have you heard?" }, { no: "Hører du?", en: "Are you listening?" }] },
      { inf: "lære", pres: "lærer", past: "lærte", perf: "lært", en: "learn",
        with: [{ no: "noe nytt", en: "learn something new" }, { no: "norsk", en: "learn Norwegian" }, { no: "av feilene sine", en: "learn from your mistakes" }],
        heard: [{ no: "Lærer du norsk?", en: "Are you learning Norwegian?" }] },
      { inf: "ringe", pres: "ringer", past: "ringte", perf: "ringt", en: "call",
        with: [{ no: "mamma", en: "call mom" }, { no: "legen", en: "call the doctor" }, { no: "tilbake", en: "call back" }],
        heard: [{ no: "Jeg ringer deg i kveld.", en: "I'll call you tonight." }, { no: "Ring meg!", en: "Call me!" }] },
      { inf: "tenke", pres: "tenker", past: "tenkte", perf: "tenkt", en: "think",
        with: [{ no: "på det", en: "think about it" }, { no: "på deg", en: "think about you" }, { no: "høyt", en: "think out loud" }],
        heard: [{ no: "Hva tenker du på?", en: "What are you thinking about?" }] },
      { inf: "bruke", pres: "bruker", past: "brukte", perf: "brukt", en: "use",
        with: [{ no: "telefonen", en: "use the phone" }, { no: "mye tid", en: "spend a lot of time" }, { no: "penger", en: "spend money" }],
        heard: [{ no: "Jeg bruker for mye tid på telefonen.", en: "I spend too much time on my phone." }] },
      { inf: "reise", pres: "reiser", past: "reiste", perf: "reist", en: "travel, leave",
        with: [{ no: "til Norge", en: "travel to Norway" }, { no: "med tog", en: "travel by train" }, { no: "mye", en: "travel a lot" }],
        heard: [{ no: "Når reiser du?", en: "When are you leaving?" }] },
      { inf: "begynne", pres: "begynner", past: "begynte", perf: "begynt", en: "begin, start",
        with: [{ no: "i ny jobb", en: "start a new job" }, { no: "på skolen", en: "start school" }, { no: "klokka åtte", en: "start at eight" }],
        heard: [{ no: "Når begynner filmen?", en: "When does the movie start?" }] },
      { inf: "glemme", pres: "glemmer", past: "glemte", perf: "glemt", en: "forget",
        with: [{ no: "nøklene", en: "forget the keys" }, { no: "navnet hans", en: "forget his name" }, { no: "å ringe", en: "forget to call" }],
        heard: [{ no: "Glem det!", en: "Forget it!" }, { no: "Jeg glemte det helt.", en: "I totally forgot." }] },
      { inf: "spille", pres: "spiller", past: "spilte", perf: "spilt", en: "play",
        with: [{ no: "fotball", en: "play soccer" }, { no: "gitar", en: "play guitar" }, { no: "kort", en: "play cards" }],
        heard: [{ no: "Skal vi spille kort?", en: "Shall we play cards?" }] },
      { inf: "kjenne", pres: "kjenner", past: "kjente", perf: "kjent", en: "know (a person or place)", state: true,
        with: [{ no: "henne", en: "know her" }, { no: "byen godt", en: "know the town well" }, { no: "noen her", en: "know someone here" }],
        heard: [{ no: "Kjenner du ham?", en: "Do you know him?" }] },
      { inf: "sende", pres: "sender", past: "sendte", perf: "sendt", en: "send, pass",
        with: [{ no: "en melding", en: "send a message" }, { no: "meg saltet", en: "pass me the salt" }, { no: "et bilde", en: "send a picture" }],
        heard: [{ no: "Kan du sende meg brødet?", en: "Can you pass me the bread?" }] },
      { inf: "like", pres: "liker", past: "likte", perf: "likt", en: "like", state: true,
        with: [{ no: "fisk", en: "like fish" }, { no: "å lage mat", en: "like cooking" }, { no: "deg", en: "like you" }],
        heard: [{ no: "Liker du det?", en: "Do you like it?" }] },
      { inf: "spare", pres: "sparer", past: "sparte", perf: "spart", en: "save (time, money)",
        with: [{ no: "tid", en: "save time" }, { no: "penger", en: "save money" }, { no: "til ferie", en: "save up for a holiday" }],
        heard: [{ no: "Det sparer oss for mye tid.", en: "That saves us a lot of time." }, { no: "Vi sparer ti timer i uka.", en: "We save ten hours a week." }] },
      { inf: "lure", pres: "lurer", past: "lurte", perf: "lurt", en: "wonder (lure på); trick",
        with: [{ no: "på noe", en: "wonder about something" }, { no: "på om …", en: "wonder whether …" }],
        heard: [{ no: "Jeg lurer på om du har tid.", en: "I wonder if you have time." }, { no: "Jeg lurte på en ting.", en: "I was wondering about something." }] },
      { inf: "løse", pres: "løser", past: "løste", perf: "løst", en: "solve, fix",
        with: [{ no: "problemet", en: "solve the problem" }, { no: "saken", en: "sort the matter out" }, { no: "oppgaven", en: "solve the task" }],
        heard: [{ no: "Vi har løst problemet.", en: "We've solved the problem." }, { no: "Det løser seg.", en: "It'll sort itself out." }] },
      { inf: "innrømme", pres: "innrømmer", past: "innrømte", perf: "innrømt", en: "admit",
        with: [{ no: "en feil", en: "admit a mistake" }, { no: "at du tar feil", en: "admit you're wrong" }],
        heard: [{ no: "Det innrømmer jeg gjerne.", en: "I'll gladly admit that." }, { no: "Han innrømte at han hadde glemt det.", en: "He admitted he'd forgotten it." }] },
      { inf: "uttale", pres: "uttaler", past: "uttalte", perf: "uttalt", en: "pronounce",
        with: [{ no: "ordet riktig", en: "pronounce the word correctly" }, { no: "navnet", en: "pronounce the name" }],
        heard: [{ no: "Hvordan uttaler man dette ordet?", en: "How do you pronounce this word?" }, { no: "Du uttaler det nesten perfekt.", en: "You pronounce it almost perfectly." }] },
      { inf: "søke", pres: "søker", past: "søkte", perf: "søkt", en: "apply (for); search",
        with: [{ no: "på en jobb", en: "apply for a job" }, { no: "om arbeidstillatelse", en: "apply for a work permit" }, { no: "etter informasjon", en: "search for information" }],
        heard: [{ no: "Hvorfor søkte du på denne stillingen?", en: "Why did you apply for this position?" }, { no: "Mange har søkt på jobben.", en: "Lots of people have applied for the job." }] },
    ],
  },
  {
    id: "te-2",
    emoji: "🔢",
    title: "Gruppe 2: -te (flere)",
    en: "More -te verbs: same rule, more verbs",
    pattern: "spise → spiser → spiste → har spist",
    rule: [
      "Usually one consonant before the final -e (spise, lese, kjøpe), or a double consonant that gets simplified (spille → spilte, glemme → glemte).",
      "Present: add -r (spiser). Past: drop the -e and add -te (spiste). Perfect: drop the -e and add -t (har spist).",
      "Many everyday verbs live here: eat, read, buy, drive, hear, learn, call, think.",
      "Quick check: if 'spiste' sounds right, the perfect is 'har spist'. The -te and -t go together.",
    ],
    verbs: [
      { inf: "smake", pres: "smaker", past: "smakte", perf: "smakt", en: "taste",
        with: [{ no: "på suppa", en: "taste the soup" }, { no: "godt", en: "taste good" }],
        heard: [{ no: "Det smaker godt!", en: "It tastes good!" }] },
      { inf: "hilse", pres: "hilser", past: "hilste", perf: "hilst", en: "greet, say hello",
        with: [{ no: "på mormor", en: "say hello to grandma" }, { no: "på alle", en: "say hello to everyone" }],
        heard: [{ no: "Hils fra meg!", en: "Say hi from me!" }] },
      { inf: "vise", pres: "viser", past: "viste", perf: "vist", en: "show",
        with: [{ no: "deg huset", en: "show you the house" }, { no: "bildene", en: "show the pictures" }],
        heard: [{ no: "Kom, så skal jeg vise deg rommet ditt.", en: "Come, I'll show you your room." }] },
      { inf: "blåse", pres: "blåser", past: "blåste", perf: "blåst", en: "blow (wind)", subj: "det",
        with: [{ no: "kaldt", en: "blow cold" }, { no: "hele natta", en: "blow all night" }],
        heard: [{ no: "Det blåser noe voldsomt!", en: "It's blowing like crazy!" }] },
      { inf: "skinne", pres: "skinner", past: "skinte", perf: "skint", en: "shine", alt: { past: ["skein"] }, subj: "sola",
        with: [{ no: "hele dagen", en: "shine all day" }, { no: "i dag", en: "shine today" }],
        heard: [{ no: "Sola skinner!", en: "The sun is shining!" }] },
      { inf: "møte", pres: "møter", past: "møtte", perf: "møtt", en: "meet",
        with: [{ no: "en venn", en: "meet a friend" }, { no: "kollegene", en: "meet my colleagues" }],
        heard: [{ no: "Hvor møttes dere?", en: "Where did you meet?" }] },
      { inf: "anbefale", pres: "anbefaler", past: "anbefalte", perf: "anbefalt", en: "recommend",
        with: [{ no: "en serie", en: "recommend a series" }, { no: "en bok", en: "recommend a book" }],
        heard: [{ no: "Kan du anbefale noe?", en: "Can you recommend something?" }] },
      { inf: "studere", pres: "studerer", past: "studerte", perf: "studert", en: "study (at university)", state: true,
        with: [{ no: "jus", en: "study law" }, { no: "i Bergen", en: "study in Bergen" }],
        heard: [{ no: "Hva studerer du?", en: "What are you studying?" }] },
      { inf: "kose", pres: "koser", past: "koste", perf: "kost", en: "cuddle (kose seg = have a cozy time)",
        with: [{ no: "seg", en: "have a cozy time" }, { no: "seg på hytta", en: "have a nice time at the cabin" }],
        heard: [{ no: "Kos deg!", en: "Enjoy! Have a nice time!" }] },
      { inf: "tenne", pres: "tenner", past: "tente", perf: "tent", en: "light",
        with: [{ no: "i peisen", en: "light the fire" }, { no: "lys", en: "light candles" }],
        heard: [{ no: "Kan du tenne i peisen?", en: "Can you light the fire?" }] },
      { inf: "trene", pres: "trener", past: "trente", perf: "trent", en: "work out, train",
        with: [{ no: "styrke", en: "do strength training" }, { no: "tre ganger i uka", en: "work out three times a week" }],
        heard: [{ no: "Hvor ofte trener du?", en: "How often do you work out?" }] },
      { inf: "hvile", pres: "hviler", past: "hvilte", perf: "hvilt", en: "rest",
        with: [{ no: "litt", en: "rest a bit" }, { no: "armene", en: "rest your arms" }],
        heard: [{ no: "Hvil litt og prøv igjen.", en: "Rest a bit and try again." }] },
      { inf: "betale", pres: "betaler", past: "betalte", perf: "betalt", en: "pay",
        with: [{ no: "regningen", en: "pay the bill" }, { no: "med kort", en: "pay by card" }],
        heard: [{ no: "Vil du betale med kort?", en: "Would you like to pay by card?" }] },
      { inf: "trenge", pres: "trenger", past: "trengte", perf: "trengt", en: "need", state: true,
        with: [{ no: "hjelp", en: "need help" }, { no: "en ny jakke", en: "need a new jacket" }],
        heard: [{ no: "Trenger du noe?", en: "Do you need anything?" }] },
      { inf: "besøke", pres: "besøker", past: "besøkte", perf: "besøkt", en: "visit",
        with: [{ no: "mormor", en: "visit grandma" }, { no: "familien i Norge", en: "visit the family in Norway" }],
        heard: [{ no: "Når kommer du og besøker oss?", en: "When are you coming to visit us?" }] },
      { inf: "leke", pres: "leker", past: "lekte", perf: "lekt", en: "play (as children do)",
        with: [{ no: "ute", en: "play outside" }, { no: "med hunden", en: "play with the dog" }],
        heard: [{ no: "Barna leker i hagen.", en: "The kids are playing in the garden." }] },
      { inf: "skrelle", pres: "skreller", past: "skrelte", perf: "skrelt", en: "peel", alt: { past: ["skrellet", "skrella"], perf: ["skrellet", "skrella"] },
        with: [{ no: "potetene", en: "peel the potatoes" }, { no: "en appelsin", en: "peel an orange" }],
        heard: [{ no: "Kan du skrelle potetene?", en: "Can you peel the potatoes?" }] },
      { inf: "koke", pres: "koker", past: "kokte", perf: "kokt", en: "boil, cook",
        with: [{ no: "vann", en: "boil water" }, { no: "poteter", en: "boil potatoes" }],
        heard: [{ no: "Vannet koker!", en: "The water's boiling!" }] },
      { inf: "steke", pres: "steker", past: "stekte", perf: "stekt", en: "fry, roast",
        with: [{ no: "fisk", en: "fry fish" }, { no: "egg", en: "fry eggs" }],
        heard: [{ no: "Skal vi steke fisken?", en: "Shall we fry the fish?" }] },
      { inf: "male", pres: "maler", past: "malte", perf: "malt", en: "paint",
        with: [{ no: "gjerdet", en: "paint the fence" }, { no: "huset", en: "paint the house" }],
        heard: [{ no: "Vi maler huset i sommer.", en: "We're painting the house this summer." }] },
      { inf: "føle", pres: "føler", past: "følte", perf: "følt", en: "feel (føle seg = feel, of yourself)", frames: ["pres", "past", "perf"],
        with: [{ no: "seg syk", en: "feel sick" }, { no: "seg bedre", en: "feel better" }],
        heard: [{ no: "Hvordan føler du deg?", en: "How are you feeling?" }] },
      { inf: "diskutere", pres: "diskuterer", past: "diskuterte", perf: "diskutert", en: "discuss",
        with: [{ no: "politikk", en: "discuss politics" }, { no: "saken", en: "discuss the matter" }],
        heard: [{ no: "Vi diskuterte det i lunsjen.", en: "We discussed it at lunch." }, { no: "Det kan vi diskutere senere.", en: "We can discuss that later." }] },
    ],
  },
  {
    id: "te-3",
    emoji: "🔣",
    title: "Gruppe 2: -te (enda flere)",
    en: "Even more -te verbs: opinions, plans and talking",
    pattern: "mene → mener → mente → har ment",
    rule: [
      "The same rule as the other -te groups: present -r (mener), past -te (mente), perfect -t (har ment).",
      "A double consonant is simplified before -te and -t: stemme → stemte, bestemme → bestemte, bestille → bestilte, skjønne → skjønte.",
      "Verbs ending in -ere (invitere, diskutere, studere) always go here: inviterte, har invitert.",
    ],
    verbs: [
      { inf: "mene", pres: "mener", past: "mente", perf: "ment", en: "mean; think (have an opinion)", state: true,
        with: [{ no: "det samme", en: "think the same" }, { no: "noe annet", en: "think differently" }, { no: "det alvorlig", en: "mean it seriously" }],
        heard: [{ no: "Hva mener du?", en: "What do you mean? / What do you think?" }, { no: "Jeg mener at vi bør vente.", en: "I think we should wait." }] },
      { inf: "invitere", pres: "inviterer", past: "inviterte", perf: "invitert", en: "invite",
        with: [{ no: "på fest", en: "invite to a party" }, { no: "på middag", en: "invite to dinner" }, { no: "noen hjem", en: "invite someone over" }],
        heard: [{ no: "Takk for at du inviterte meg!", en: "Thanks for inviting me!" }, { no: "Vi er invitert i bryllup.", en: "We're invited to a wedding." }] },
      { inf: "stemme", pres: "stemmer", past: "stemte", perf: "stemt", en: "vote; be right/correct",
        with: [{ no: "ved valget", en: "vote in the election" }, { no: "på et parti", en: "vote for a party" }],
        heard: [{ no: "Det stemmer!", en: "That's right!" }, { no: "Har du stemt?", en: "Have you voted?" }] },
      { inf: "øke", pres: "øker", past: "økte", perf: "økt", en: "increase, rise",
        with: [{ no: "prisene", en: "raise the prices" }, { no: "farten", en: "speed up" }],
        heard: [{ no: "Prisene øker igjen.", en: "Prices are rising again." }, { no: "Strømprisen har økt mye.", en: "The electricity price has gone up a lot." }] },
      { inf: "tape", pres: "taper", past: "tapte", perf: "tapt", en: "lose (a game)",
        with: [{ no: "kampen", en: "lose the match" }, { no: "mot dem", en: "lose to them" }],
        heard: [{ no: "Vi tapte igjen.", en: "We lost again." }, { no: "Jeg hater å tape.", en: "I hate losing." }] },
      { inf: "avlyse", pres: "avlyser", past: "avlyste", perf: "avlyst", en: "cancel",
        with: [{ no: "turen", en: "cancel the trip" }, { no: "møtet", en: "cancel the meeting" }],
        heard: [{ no: "Konserten er avlyst.", en: "The concert is cancelled." }, { no: "Vi må avlyse turen.", en: "We have to cancel the trip." }] },
      { inf: "bestemme", pres: "bestemmer", past: "bestemte", perf: "bestemt", en: "decide, choose",
        with: [{ no: "seg", en: "make up one's mind" }, { no: "filmen", en: "choose the film" }],
        heard: [{ no: "Du bestemmer!", en: "You decide!" }, { no: "Har du bestemt deg?", en: "Have you made up your mind?" }] },
      { inf: "bestille", pres: "bestiller", past: "bestilte", perf: "bestilt", en: "order, book",
        with: [{ no: "billetter", en: "book tickets" }, { no: "et bord", en: "book a table" }, { no: "mat", en: "order food" }],
        heard: [{ no: "Har du bestilt?", en: "Have you ordered?" }, { no: "Jeg har bestilt et rom.", en: "I've booked a room." }] },
      { inf: "forklare", pres: "forklarer", past: "forklarte", perf: "forklart", en: "explain",
        with: [{ no: "veien", en: "explain the way" }, { no: "problemet", en: "explain the problem" }, { no: "det for meg", en: "explain it to me" }],
        heard: [{ no: "Kan du forklare det en gang til?", en: "Can you explain it one more time?" }, { no: "Det er vanskelig å forklare.", en: "It's hard to explain." }] },
      { inf: "skjønne", pres: "skjønner", past: "skjønte", perf: "skjønt", en: "understand, get",
        with: [{ no: "ingenting", en: "not understand a thing" }, { no: "hva du mener", en: "get what you mean" }, { no: "vitsen", en: "get the joke" }],
        heard: [{ no: "Skjønner du?", en: "Do you get it?" }, { no: "Det skjønner jeg ikke.", en: "I don't get that." }, { no: "Jeg skjønte ingenting.", en: "I didn't understand a thing." }] },
      { inf: "svare", pres: "svarer", past: "svarte", perf: "svart", en: "answer, reply",
        with: [{ no: "på meldingen", en: "reply to the message" }, { no: "på spørsmålet", en: "answer the question" }, { no: "i telefonen", en: "answer the phone" }],
        heard: [{ no: "Hvorfor svarer du ikke?", en: "Why aren't you answering?" }, { no: "Hun har ikke svart ennå.", en: "She hasn't replied yet." }] },
      { inf: "automatisere", pres: "automatiserer", past: "automatiserte", perf: "automatisert", en: "automate",
        with: [{ no: "en prosess", en: "automate a process" }, { no: "kjedelige oppgaver", en: "automate boring tasks" }, { no: "fakturaene", en: "automate the invoices" }],
        heard: [{ no: "Vi har automatisert hele prosessen.", en: "We've automated the whole process." }, { no: "Kan vi automatisere dette?", en: "Can we automate this?" }] },
      { inf: "oppdatere", pres: "oppdaterer", past: "oppdaterte", perf: "oppdatert", en: "update",
        with: [{ no: "CRM-systemet", en: "update the CRM system" }, { no: "tallene", en: "update the numbers" }, { no: "appen", en: "update the app" }],
        heard: [{ no: "Har du oppdatert tallene?", en: "Have you updated the numbers?" }, { no: "Jeg oppdaterer deg etter møtet.", en: "I'll update you after the meeting." }] },
      { inf: "presentere", pres: "presenterer", past: "presenterte", perf: "presentert", en: "present",
        with: [{ no: "tallene", en: "present the numbers" }, { no: "en plan", en: "present a plan" }, { no: "seg selv", en: "introduce oneself" }],
        heard: [{ no: "Hun presenterte resultatene i møtet.", en: "She presented the results in the meeting." }, { no: "Kan du presentere deg selv?", en: "Can you introduce yourself?" }] },
      { inf: "oppsummere", pres: "oppsummerer", past: "oppsummerte", perf: "oppsummert", en: "sum up, summarise",
        with: [{ no: "møtet", en: "sum up the meeting" }, { no: "kort", en: "sum up briefly" }],
        heard: [{ no: "Kan du oppsummere?", en: "Can you sum up?" }, { no: "Da oppsummerer jeg.", en: "Then I'll sum up." }] },
      { inf: "levere", pres: "leverer", past: "leverte", perf: "levert", en: "deliver, hand in",
        with: [{ no: "i tide", en: "deliver on time" }, { no: "en rapport", en: "hand in a report" }],
        heard: [{ no: "Når kan du levere?", en: "When can you deliver?" }, { no: "Vi leverte for sent.", en: "We delivered too late." }] },
      { inf: "argumentere", pres: "argumenterer", past: "argumenterte", perf: "argumentert", en: "argue (make a case)",
        with: [{ no: "for et standpunkt", en: "argue for a position" }, { no: "mot forslaget", en: "argue against the proposal" }],
        heard: [{ no: "I denne teksten vil jeg argumentere for at …", en: "In this text I will argue that …" }, { no: "Hun argumenterte godt for saken.", en: "She argued the case well." }] },
      { inf: "konkludere", pres: "konkluderer", past: "konkluderte", perf: "konkludert", en: "conclude",
        with: [{ no: "med at …", en: "conclude that …" }, { no: "for tidlig", en: "conclude too early" }],
        heard: [{ no: "Jeg konkluderer med at fordelene er størst.", en: "I conclude that the advantages are the greatest." }, { no: "Hva konkluderte dere med?", en: "What did you conclude?" }] },
      { inf: "redusere", pres: "reduserer", past: "reduserte", perf: "redusert", en: "reduce, cut",
        with: [{ no: "utslippene", en: "cut emissions" }, { no: "skjermtiden", en: "cut down on screen time" }, { no: "kostnadene", en: "reduce costs" }],
        heard: [{ no: "Vi må redusere utslippene.", en: "We have to cut emissions." }, { no: "Vi har redusert forbruket.", en: "We've cut our consumption." }] },
    ],
  },
  {
    id: "de",
    emoji: "3️⃣",
    title: "Gruppe 3: -de",
    en: "Past ends in -de, perfect in -d",
    pattern: "prøve → prøver → prøvde → har prøvd",
    rule: [
      "A small group: verbs whose stem ends in -v or -g, or in a diphthong like ei or øy (prøve, øve, bygge, eie, leie).",
      "Present: add -r (prøver). Past: drop the -e and add -de (prøvde). Perfect: drop the -e and add -d (har prøvd).",
      "The -de and -d go together, just like -te and -t in group 2. A few also allow -et: bygget, øvet.",
    ],
    verbs: [
      { inf: "prøve", pres: "prøver", past: "prøvde", perf: "prøvd", en: "try",
        with: [{ no: "brunost", en: "try brown cheese" }, { no: "på nytt", en: "try again" }, { no: "jakka", en: "try on the jacket" }],
        heard: [{ no: "Prøv igjen!", en: "Try again!" }, { no: "Har du prøvd brunost?", en: "Have you tried brown cheese?" }] },
      { inf: "øve", pres: "øver", past: "øvde", perf: "øvd", en: "practice", alt: { past: ["øvet"], perf: ["øvet"] },
        with: [{ no: "på norsk", en: "practice Norwegian" }, { no: "til konserten", en: "practice for the concert" }, { no: "hver dag", en: "practice every day" }],
        heard: [{ no: "Øvelse gjør mester.", en: "Practice makes perfect." }] },
      { inf: "bygge", pres: "bygger", past: "bygde", perf: "bygd", en: "build", alt: { past: ["bygget"], perf: ["bygget"] },
        with: [{ no: "en snømann", en: "build a snowman" }, { no: "en hytte", en: "build a cabin" }, { no: "et hus", en: "build a house" }],
        heard: [{ no: "Bestefar bygde hytta selv.", en: "Grandpa built the cabin himself." }] },
      { inf: "eie", pres: "eier", past: "eide", perf: "eid", en: "own", state: true,
        with: [{ no: "huset", en: "own the house" }, { no: "en bil", en: "own a car" }, { no: "ingenting", en: "own nothing" }],
        heard: [{ no: "Hvem eier hytta?", en: "Who owns the cabin?" }] },
      { inf: "leie", pres: "leier", past: "leide", perf: "leid", en: "rent", state: true,
        with: [{ no: "leilighet", en: "rent an apartment" }, { no: "en hytte", en: "rent a cabin" }, { no: "bil", en: "rent a car" }],
        heard: [{ no: "Vi leier en hytte i sommer.", en: "We're renting a cabin this summer." }] },
      { inf: "greie", pres: "greier", past: "greide", perf: "greid", en: "manage",
        with: [{ no: "det", en: "manage it" }, { no: "eksamen", en: "pass the exam" }, { no: "seg selv", en: "manage on your own" }],
        heard: [{ no: "Jeg greier det!", en: "I can manage!" }, { no: "Greide du det?", en: "Did you manage it?" }] },
      { inf: "pleie", pres: "pleier", past: "pleide", perf: "pleid", en: "usually (pleie å); used to (pleide å)", state: true, frames: ["pres", "past"],
        with: [{ no: "å trene", en: "usually work out" }, { no: "å bade om sommeren", en: "usually swim in summer" }],
        heard: [{ no: "Vi pleide å bade hver dag.", en: "We used to swim every day." }] },
      { inf: "kreve", pres: "krever", past: "krevde", perf: "krevd", en: "demand, require",
        with: [{ no: "mye tid", en: "take a lot of time" }, { no: "erfaring", en: "require experience" }, { no: "et svar", en: "demand an answer" }],
        heard: [{ no: "Jobben krever godt norsk.", en: "The job requires good Norwegian." }, { no: "Det krever mye av deg.", en: "It demands a lot of you." }] },
    ],
  },
  {
    id: "dde",
    emoji: "4️⃣",
    title: "Gruppe 4: -dde",
    en: "Short verbs ending in a vowel: past -dde, perfect -dd",
    pattern: "bo → bor → bodde → har bodd",
    rule: [
      "Short verbs that end in a stressed vowel: bo, tro, nå, sy (and snø, bety).",
      "Present: just add -r (bor, tror). Past: add -dde (bodde). Perfect: add -dd (har bodd).",
      "The o is short (like 'good') and the dd is held a little: bodde ≈ 'BOOD-deh'.",
    ],
    verbs: [
      { inf: "bo", pres: "bor", past: "bodde", perf: "bodd", en: "live (somewhere)", state: true,
        with: [{ no: "i Oslo", en: "live in Oslo" }, { no: "hjemme", en: "live at home (with parents)" }, { no: "sammen", en: "live together" }],
        heard: [{ no: "Hvor bor du?", en: "Where do you live?" }] },
      { inf: "tro", pres: "tror", past: "trodde", perf: "trodd", en: "believe, think", state: true,
        with: [{ no: "på deg", en: "believe in you" }, { no: "det", en: "think so" }, { no: "på julenissen", en: "believe in Santa" }],
        heard: [{ no: "Jeg tror det.", en: "I think so." }, { no: "Tror du det?", en: "Do you think so?" }] },
      { inf: "nå", pres: "når", past: "nådde", perf: "nådd", en: "reach, make it",
        with: [{ no: "toppen", en: "reach the top" }, { no: "bussen", en: "make the bus" }, { no: "fram", alt: ["frem"], en: "get there" }],
        heard: [{ no: "Vi nådde toppen!", en: "We reached the top!" }] },
      { inf: "sy", pres: "syr", past: "sydde", perf: "sydd", en: "sew",
        with: [{ no: "i en knapp", en: "sew on a button" }, { no: "klær", en: "sew clothes" }],
        heard: [{ no: "Kan du sy på en knapp?", en: "Can you sew on a button?" }] },
      { inf: "snø", pres: "snør", past: "snødde", perf: "snødd", en: "snow", subj: "det",
        with: [{ no: "mye", en: "snow a lot" }, { no: "hele natta", en: "snow all night" }],
        heard: [{ no: "Det snør!", en: "It's snowing!" }] },
      { inf: "kle", pres: "kler", past: "kledde", perf: "kledd", en: "dress (kle seg = get dressed)",
        with: [{ no: "seg godt", en: "dress warmly" }, { no: "på seg", en: "get dressed" }],
        heard: [{ no: "Kle deg godt, det er kaldt!", en: "Dress warmly, it's cold!" }] },
      { inf: "skje", pres: "skjer", past: "skjedde", perf: "skjedd", en: "happen",
        with: [{ no: "noe", en: "something happens" }, { no: "i går", en: "happen yesterday" }],
        heard: [{ no: "Hva skjer?", en: "What's up? / What's happening?" }, { no: "Hva har skjedd?", en: "What has happened?" }] },
    ],
  },
  {
    id: "sterke",
    emoji: "⭐",
    title: "Sterke verb: de 12 viktigste",
    en: "The 12 irregular verbs you use every day",
    pattern: "gå → går → gikk → har gått",
    rule: [
      "The most common verbs don't follow a group. Many change the vowel in the past instead of getting an ending (gå → gikk, se → så, ta → tok); others are just irregular (ha → hadde, gjøre → gjorde, vite → visste).",
      "The present is still easy: add -r (går, ser, tar). The exceptions are er (være), gjør (gjøre) and vet (vite), and si adds -er: sier.",
      "There's no rule to learn here, just these 12. They're in almost every sentence you say, so they stick fast.",
    ],
    verbs: [
      { inf: "være", pres: "er", past: "var", perf: "vært", en: "be",
        with: [{ no: "hjemme", en: "be at home" }, { no: "sliten", en: "be tired" }, { no: "på jobb", en: "be at work" }],
        heard: [{ no: "Hvor er du?", en: "Where are you?" }, { no: "Det var hyggelig!", en: "That was nice!" }] },
      { inf: "ha", pres: "har", past: "hadde", perf: "hatt", en: "have",
        with: [{ no: "det gøy", en: "have fun" }, { no: "tid", en: "have time" }, { no: "lyst på kaffe", en: "feel like a coffee" }],
        heard: [{ no: "Ha det!", en: "Bye!" }, { no: "Har du det bra?", en: "Are you doing well?" }] },
      { inf: "gjøre", pres: "gjør", past: "gjorde", perf: "gjort", en: "do",
        with: [{ no: "lekser", en: "do homework" }, { no: "ingenting", en: "do nothing" }, { no: "det", en: "do it" }],
        heard: [{ no: "Hva gjør du?", en: "What are you doing?" }, { no: "Det gjør ingenting.", en: "No worries." }] },
      { inf: "si", pres: "sier", past: "sa", perf: "sagt", en: "say",
        with: [{ no: "hei til mormor", en: "say hi to grandma" }, { no: "ifra", alt: ["fra"], en: "let someone know" }, { no: "unnskyld", en: "say sorry" }],
        heard: [{ no: "Hva sa du?", en: "What did you say?" }, { no: "Si ifra hvis du trenger noe.", en: "Let me know if you need anything." }] },
      { inf: "gå", pres: "går", past: "gikk", perf: "gått", en: "go, walk",
        with: [{ no: "på tur", en: "go for a hike" }, { no: "hjem", en: "go home" }, { no: "på kino", en: "go to the movies" }],
        heard: [{ no: "Hvordan går det?", en: "How's it going?" }, { no: "Det går bra.", en: "It's going fine." }] },
      { inf: "komme", pres: "kommer", past: "kom", perf: "kommet", en: "come",
        with: [{ no: "hjem", en: "come home" }, { no: "for sent", en: "be late" }, { no: "på besøk", en: "come to visit" }],
        heard: [{ no: "Kom inn!", en: "Come in!" }, { no: "Når kommer du?", en: "When are you coming?" }] },
      { inf: "se", pres: "ser", past: "så", perf: "sett", en: "see, watch",
        with: [{ no: "en film", en: "watch a movie" }, { no: "på TV", en: "watch TV" }, { no: "deg", en: "see you" }],
        heard: [{ no: "Vi ses!", en: "See you!" }, { no: "Ser du?", en: "See?" }] },
      { inf: "få", pres: "får", past: "fikk", perf: "fått", en: "get",
        with: [{ no: "en gave", en: "get a present" }, { no: "lov", en: "be allowed" }, { no: "besøk", en: "have visitors" }],
        heard: [{ no: "Kan jeg få en kaffe?", en: "Can I have a coffee?" }] },
      { inf: "ta", pres: "tar", past: "tok", perf: "tatt", en: "take",
        with: [{ no: "bussen", en: "take the bus" }, { no: "en kaffe", en: "grab a coffee" }, { no: "bilder", en: "take pictures" }],
        heard: [{ no: "Ta det med ro!", en: "Take it easy!" }, { no: "Jeg tar den.", en: "I'll take it." }] },
      { inf: "gi", pres: "gir", past: "ga", perf: "gitt", en: "give", alt: { past: ["gav"] },
        with: [{ no: "mormor en gave", en: "give grandma a present" }, { no: "beskjed", en: "let someone know" }, { no: "opp", en: "give up" }],
        heard: [{ no: "Ikke gi opp!", en: "Don't give up!" }] },
      { inf: "bli", pres: "blir", past: "ble", perf: "blitt", en: "become, stay", alt: { past: ["blei"] },
        with: [{ no: "hjemme", en: "stay home" }, { no: "med", en: "come along" }, { no: "sliten", en: "get tired" }],
        heard: [{ no: "Blir du med?", en: "Are you coming along?" }] },
      { inf: "vite", pres: "vet", past: "visste", perf: "visst", en: "know (a fact)", state: true,
        with: [{ no: "svaret", en: "know the answer" }, { no: "det", en: "know it" }, { no: "hvor han bor", en: "know where he lives" }],
        heard: [{ no: "Jeg vet ikke.", en: "I don't know." }, { no: "Visste du det?", en: "Did you know that?" }] },
    ],
  },
  {
    id: "sterke-2",
    emoji: "🌟",
    title: "Sterke verb: flere",
    en: "More irregular verbs",
    pattern: "drikke → drikker → drakk → har drukket",
    rule: [
      "More verbs that change the vowel: drikke → drakk → drukket, skrive → skrev → skrevet, finne → fant → funnet.",
      "Many end in -et in the perfect (skrevet, sovet, funnet), but the past has no ending at all (skrev, sov, fant).",
      "A few are irregular in a different way: spørre → spør (no -r added), selge → solgte, fortelle → fortalte, legge → la.",
    ],
    verbs: [
      { inf: "drikke", pres: "drikker", past: "drakk", perf: "drukket", en: "drink",
        with: [{ no: "kaffe", en: "drink coffee" }, { no: "vann", en: "drink water" }, { no: "en øl", en: "have a beer" }],
        heard: [{ no: "Vil du ha noe å drikke?", en: "Would you like something to drink?" }] },
      { inf: "skrive", pres: "skriver", past: "skrev", perf: "skrevet", en: "write", alt: { past: ["skreiv"] },
        with: [{ no: "en melding", en: "write a message" }, { no: "et brev", en: "write a letter" }, { no: "på norsk", en: "write in Norwegian" }],
        heard: [{ no: "Skriv til meg!", en: "Text me! / Write to me!" }] },
      { inf: "sove", pres: "sover", past: "sov", perf: "sovet", en: "sleep",
        with: [{ no: "lenge", en: "sleep in" }, { no: "godt", en: "sleep well" }, { no: "middag", en: "take an afternoon nap" }],
        heard: [{ no: "Sov godt!", en: "Sleep well!" }] },
      { inf: "finne", pres: "finner", past: "fant", perf: "funnet", en: "find",
        with: [{ no: "nøklene", en: "find the keys" }, { no: "en jobb", en: "find a job" }, { no: "veien", en: "find the way" }],
        heard: [{ no: "Fant du det?", en: "Did you find it?" }] },
      { inf: "sitte", pres: "sitter", past: "satt", perf: "sittet", en: "sit",
        with: [{ no: "på sofaen", en: "sit on the couch" }, { no: "ved bordet", en: "sit at the table" }, { no: "fast", en: "be stuck" }],
        heard: [{ no: "Hvor sitter du?", en: "Where are you sitting?" }] },
      { inf: "ligge", pres: "ligger", past: "lå", perf: "ligget", en: "lie, be (located)",
        with: [{ no: "i senga", en: "lie in bed" }, { no: "på stranda", en: "lie on the beach" }, { no: "syk", en: "be sick in bed" }],
        heard: [{ no: "Hvor ligger det?", en: "Where is it?" }] },
      { inf: "stå", pres: "står", past: "sto", perf: "stått", en: "stand", alt: { past: ["stod"] },
        with: [{ no: "opp tidlig", en: "get up early" }, { no: "i kø", en: "stand in line" }, { no: "på ski", en: "ski (downhill)" }],
        heard: [{ no: "Når står du opp?", en: "When do you get up?" }] },
      { inf: "dra", pres: "drar", past: "dro", perf: "dratt", en: "go, leave",
        with: [{ no: "hjem", en: "head home" }, { no: "på hytta", en: "go to the cabin" }, { no: "til byen", en: "go into town" }],
        heard: [{ no: "Jeg må dra.", en: "I have to go." }] },
      { inf: "spørre", pres: "spør", past: "spurte", perf: "spurt", en: "ask",
        with: [{ no: "om veien", en: "ask for directions" }, { no: "om hjelp", en: "ask for help" }, { no: "mamma", en: "ask mom" }],
        heard: [{ no: "Kan jeg spørre deg om noe?", en: "Can I ask you something?" }] },
      { inf: "selge", pres: "selger", past: "solgte", perf: "solgt", en: "sell",
        with: [{ no: "bilen", en: "sell the car" }, { no: "huset", en: "sell the house" }, { no: "alt", en: "sell everything" }],
        heard: [{ no: "De har solgt hytta.", en: "They've sold the cabin." }] },
      { inf: "fortelle", pres: "forteller", past: "fortalte", perf: "fortalt", en: "tell",
        with: [{ no: "en historie", en: "tell a story" }, { no: "om turen", en: "tell (someone) about the trip" }, { no: "sannheten", en: "tell the truth" }],
        heard: [{ no: "Fortell!", en: "Tell me!" }] },
      { inf: "legge", pres: "legger", past: "la", perf: "lagt", en: "lay, put",
        with: [{ no: "barna", en: "put the kids to bed" }, { no: "nøklene på bordet", en: "put the keys on the table" }, { no: "seg", en: "go to bed" }],
        heard: [{ no: "Når legger du deg?", en: "When do you go to bed?" }] },
      { inf: "treffe", pres: "treffer", past: "traff", perf: "truffet", en: "meet",
        with: [{ no: "venner", en: "meet friends" }, { no: "familien", en: "see my family" }, { no: "noen nye", en: "meet someone new" }],
        heard: [{ no: "Hyggelig å treffe deg!", en: "Nice to meet you!" }] },
      { inf: "hjelpe", pres: "hjelper", past: "hjalp", perf: "hjulpet", en: "help",
        with: [{ no: "med oppvasken", en: "help with the dishes" }, { no: "deg", en: "help you" }],
        heard: [{ no: "Skal jeg hjelpe deg?", en: "Shall I help you?" }] },
      { inf: "synes", pres: "synes", past: "syntes", perf: "syntes", en: "think (opinion)", state: true, frames: ["pres"],
        with: [{ no: "det er gøy", en: "think it's fun" }, { no: "maten er god", en: "think the food is good" }],
        heard: [{ no: "Hva synes du?", en: "What do you think?" }] },
      { inf: "henge", pres: "henger", past: "hang", perf: "hengt", en: "hang", alt: { past: ["hengte"] },
        with: [{ no: "jakka i gangen", en: "hang the jacket in the hall" }, { no: "med venner", en: "hang out with friends" }],
        heard: [{ no: "Du kan henge jakka der.", en: "You can hang your jacket there." }] },
      { inf: "hete", pres: "heter", past: "het", perf: "hett", en: "be called", state: true, frames: ["pres"],
        with: [{ no: "Espen", en: "be called Espen" }, { no: "noe annet", en: "be called something else" }],
        heard: [{ no: "Hva heter du?", en: "What's your name?" }] },
      { inf: "falle", pres: "faller", past: "falt", perf: "falt", en: "fall", frames: ["past", "perf"],
        with: [{ no: "på isen", en: "fall on the ice" }, { no: "ned", en: "fall down" }],
        heard: [{ no: "Pass på så du ikke faller!", en: "Careful you don't fall!" }] },
      { inf: "holde", pres: "holder", past: "holdt", perf: "holdt", en: "hold",
        with: [{ no: "i tauet", en: "hold the rope" }, { no: "fast", en: "hold on" }],
        heard: [{ no: "Hold fast!", en: "Hold on!" }] },
      { inf: "synge", pres: "synger", past: "sang", perf: "sunget", en: "sing",
        with: [{ no: "en sang", en: "sing a song" }, { no: "i kor", en: "sing in a choir" }],
        heard: [{ no: "Vi synger rundt juletreet.", en: "We sing around the Christmas tree." }] },
      { inf: "sette", pres: "setter", past: "satte", perf: "satt", en: "put, set (sette seg = sit down)",
        with: [{ no: "på kaffe", en: "put the coffee on" }, { no: "seg", en: "sit down" }],
        heard: [{ no: "Sett deg!", en: "Sit down!" }] },
      { inf: "be", pres: "ber", past: "ba", perf: "bedt", en: "ask (for), request", alt: { past: ["bad"] },
        with: [{ no: "om hjelp", en: "ask for help" }, { no: "om regningen", en: "ask for the bill" }],
        heard: [{ no: "Mormor ba meg hilse.", en: "Grandma asked me to say hi." }] },
      { inf: "vinne", pres: "vinner", past: "vant", perf: "vunnet", en: "win",
        with: [{ no: "kampen", en: "win the match" }, { no: "over dem", en: "beat them" }],
        heard: [{ no: "Hvem vant?", en: "Who won?" }, { no: "Vi vant tre–null!", en: "We won three–nil!" }] },
      { inf: "forstå", pres: "forstår", past: "forsto", perf: "forstått", en: "understand", alt: {past: ["forstod"]},
        with: [{ no: "norsk", en: "understand Norwegian" }, { no: "spørsmålet", en: "understand the question" }, { no: "dialekten", en: "understand the dialect" }],
        heard: [{ no: "Forstår du hva jeg sier?", en: "Do you understand what I'm saying?" }, { no: "Jeg forsto ikke et ord.", en: "I didn't understand a word." }] },
    ],
  },
  {
    id: "sterke-3",
    emoji: "🧩",
    title: "Sterke verb: sammensatte",
    en: "Irregular verbs built from verbs you know",
    pattern: "foreslå → foreslår → foreslo → har foreslått",
    rule: [
      "Many verbs are a short verb with a prefix, and they bend exactly like the short verb: slå → slo, so foreslå → foreslo; ta → tok, so gjenta → gjentok.",
      "The same goes for planlegge (legge → la → lagt), fortsette (sette → satte → satt) and bestå (stå → sto → stått).",
      "A few others are irregular on their own: rekke → rakk → rukket, synke → sank → sunket, velge → valgte → valgt, følge → fulgte → fulgt.",
    ],
    verbs: [
      { inf: "planlegge", pres: "planlegger", past: "planla", perf: "planlagt", en: "plan",
        with: [{ no: "et møte", en: "plan a meeting" }, { no: "ferien", en: "plan the holiday" }, { no: "dugnaden", en: "plan the dugnad" }],
        heard: [{ no: "Hvem planlegger julebordet?", en: "Who's planning the Christmas party?" }, { no: "Det var ikke planlagt.", en: "That wasn't planned." }] },
      { inf: "rekke", pres: "rekker", past: "rakk", perf: "rukket", en: "make it (in time), manage in time; reach",
        with: [{ no: "det før fredag", en: "make it before Friday" }, { no: "bussen", en: "catch the bus" }, { no: "møtet", en: "make it to the meeting" }],
        heard: [{ no: "Rekker du det?", en: "Will you make it?" }, { no: "Jeg rakk ikke toget.", en: "I didn't make the train." }, { no: "Jeg har ikke rukket å se på det ennå.", en: "I haven't had time to look at it yet." }] },
      { inf: "foreslå", pres: "foreslår", past: "foreslo", perf: "foreslått", en: "suggest, propose", alt: {past: ["foreslog"]},
        with: [{ no: "en løsning", en: "suggest a solution" }, { no: "at vi venter", en: "suggest that we wait" }],
        heard: [{ no: "Hva foreslår du?", en: "What do you suggest?" }, { no: "Jeg foreslår at vi tar en pause.", en: "I suggest we take a break." }] },
      { inf: "følge", pres: "følger", past: "fulgte", perf: "fulgt", en: "follow; (følge opp) follow up",
        with: [{ no: "opp kunden", en: "follow up with the customer" }, { no: "med", en: "pay attention, keep up" }, { no: "planen", en: "follow the plan" }],
        heard: [{ no: "Jeg følger opp neste uke.", en: "I'll follow up next week." }, { no: "Har du fulgt opp saken?", en: "Have you followed up on the matter?" }] },
      { inf: "synke", pres: "synker", past: "sank", perf: "sunket", en: "sink; drop, go down",
        with: [{ no: "med ti prosent", en: "drop by ten percent" }, { no: "til bunns", en: "sink to the bottom" }],
        heard: [{ no: "Prisene sank i fjor.", en: "Prices dropped last year." }, { no: "Salget har sunket litt.", en: "Sales have dropped a bit." }] },
      { inf: "velge", pres: "velger", past: "valgte", perf: "valgt", en: "choose, pick; elect",
        with: [{ no: "en løsning", en: "choose a solution" }, { no: "å lage det selv", en: "choose to make it yourself" }, { no: "riktig", en: "choose right" }],
        heard: [{ no: "Hvorfor valgte dere det?", en: "Why did you choose that?" }, { no: "Du må velge.", en: "You have to choose." }] },
      { inf: "gjenta", pres: "gjentar", past: "gjentok", perf: "gjentatt", en: "repeat",
        with: [{ no: "spørsmålet", en: "repeat the question" }, { no: "det en gang til", en: "repeat it one more time" }],
        heard: [{ no: "Kan du gjenta det?", en: "Can you repeat that?" }, { no: "Hun gjentok spørsmålet, men sakte.", en: "She repeated the question, but slowly." }] },
      { inf: "fortsette", pres: "fortsetter", past: "fortsatte", perf: "fortsatt", en: "continue, keep going",
        with: [{ no: "med norsken", en: "keep going with Norwegian" }, { no: "å øve", en: "keep practising" }, { no: "der vi slapp", en: "continue where we left off" }],
        heard: [{ no: "Bare fortsett sånn!", en: "Just keep it up!" }, { no: "Vi fortsetter i morgen.", en: "We'll continue tomorrow." }] },
      { inf: "bestå", pres: "består", past: "besto", perf: "bestått", en: "pass (a test); consist (of)", alt: {past: ["bestod"]},
        with: [{ no: "testen", en: "pass the test" }, { no: "eksamen", en: "pass the exam" }, { no: "av tre deler", en: "consist of three parts" }],
        heard: [{ no: "Jeg håper jeg har bestått!", en: "I hope I've passed!" }, { no: "Testen består av fire deler.", en: "The test consists of four parts." }] },
    ],
  },
  {
    id: "modal",
    emoji: "🎯",
    title: "Modalverb",
    en: "Can, want, will, must, should",
    pattern: "kunne → kan → kunne → har kunnet",
    rule: [
      "Five small verbs that go in front of another verb: kan (can), vil (want to), skal (will, going to), må (must), bør (should).",
      "The present has no -r: kan, vil, skal, må, bør. The past looks like the infinitive: kunne, ville, skulle, måtte, burde.",
      "The verb after them is the plain infinitive, without å: Jeg kan komme. Jeg må gå. Never 'jeg kan å komme'.",
      "With a place, skal and må often drop the 'go': Jeg skal på jobb. Jeg må hjem.",
      "In speech, burde is also used for 'should' right now: Du burde prøve det!",
    ],
    verbs: [
      { inf: "kunne", pres: "kan", past: "kunne", perf: "kunnet", en: "can, be able to", state: true, frames: ["pres", "past"],
        with: [{ no: "svømme", en: "can swim" }, { no: "norsk", en: "know Norwegian" }, { no: "komme", en: "can come" }],
        heard: [{ no: "Kan du hjelpe meg?", en: "Can you help me?" }, { no: "Jeg kan ikke.", en: "I can't." }] },
      { inf: "ville", pres: "vil", past: "ville", perf: "villet", en: "want to", state: true, frames: ["pres", "past"],
        with: [{ no: "reise", en: "want to travel" }, { no: "hjem", en: "want to go home" }, { no: "ha kaffe", en: "want coffee" }],
        heard: [{ no: "Vil du være med?", en: "Do you want to come along?" }] },
      { inf: "skulle", pres: "skal", past: "skulle", perf: "skullet", en: "will, be going to", frames: ["pres", "past"],
        with: [{ no: "på jobb", en: "be going to work" }, { no: "ut i kveld", en: "be going out tonight" }, { no: "reise", en: "be going to travel" }],
        heard: [{ no: "Hva skal du i helga?", en: "What are you doing this weekend?" }] },
      { inf: "måtte", pres: "må", past: "måtte", perf: "måttet", en: "must, have to", frames: ["pres", "past"],
        with: [{ no: "jobbe", en: "have to work" }, { no: "gå", en: "have to go" }, { no: "på do", en: "need the bathroom" }],
        heard: [{ no: "Jeg må gå nå.", en: "I have to go now." }] },
      { inf: "burde", pres: "bør", past: "burde", perf: "burdet", en: "should", state: true, frames: ["pres"],
        with: [{ no: "trene mer", en: "should work out more" }, { no: "ringe mamma", en: "should call mom" }, { no: "sove", en: "should sleep" }],
        heard: [{ no: "Du burde prøve det!", en: "You should try it!" }] },
    ],
  },
];

export const TENSE_LABEL: Record<Tense, string> = { inf: "infinitive", pres: "present (now)", past: "past (yesterday)", perf: "perfect (have done)" };

/** Every accepted spelling of a form. */
export function formsOf(v: Verb, t: Tense): string[] {
  return [v[t], ...(v.alt?.[t] ?? [])];
}

/** Split a form into the part shared with the infinitive and the part that changed, for highlighting. */
export function ending(inf: string, form: string): { stem: string; end: string } {
  let i = 0;
  while (i < inf.length && i < form.length && inf[i] === form[i]) i++;
  // Keep at least the first letter as stem so short irregulars (er, var) show as changed.
  return { stem: form.slice(0, i), end: form.slice(i) };
}

/** A gap sentence that needs a given form, with the time word that signals it. */
export function frame(v: Verb, t: Tense): { before: string; after: string; cue: string } {
  const S = v.subj ?? "jeg";
  const Cap = S[0].toUpperCase() + S.slice(1);
  // Reflexives agree with the subject: gifte seg → jeg gifter meg.
  const rest = S === "jeg" ? v.with[0].no.replace(/\bseg\b/g, "meg") : v.with[0].no;
  const tail = rest ? ` ${rest}.` : ".";
  if (v.state) {
    if (t === "pres") return { before: "Nå", after: `${S}${tail}`, cue: "nå = now → present" };
    if (t === "past") return { before: "Før", after: `${S}${tail}`, cue: "før = before, back then → past" };
    if (t === "perf") return { before: `${Cap} har`, after: `${rest} lenge.`.trim(), cue: "har → perfect" };
    return { before: `${Cap} vil`, after: tail.slice(1), cue: "after vil → infinitive" };
  }
  if (t === "pres") return { before: "I dag", after: `${S}${tail}`, cue: "i dag = today → present" };
  if (t === "past") return { before: "I går", after: `${S}${tail}`, cue: "i går = yesterday → past" };
  if (t === "perf") return { before: `${Cap} har`, after: tail.slice(1), cue: "har → perfect" };
  return { before: `${Cap} skal`, after: tail.slice(1), cue: "after skal → infinitive" };
}

export function framesFor(v: Verb): Tense[] {
  if (v.frames) return v.frames;
  return v.state ? ["pres", "past", "perf"] : ["pres", "past", "perf", "inf"];
}

/* ---------- drills ---------- */

export type Q =
  /** Type a form of the verb. */
  | { kind: "form"; verb: Verb; tense: Tense }
  /** Pick the right form for a gap sentence. */
  | { kind: "gap"; verb: Verb; tense: Tense; options: string[] }
  /** Type the Norwegian for a common verb + noun phrase. */
  | { kind: "phrase"; verb: Verb; item: Pair }
  /** Read something people say, pick what it means. */
  | { kind: "heard"; verb: Verb; item: Pair; options: string[] };

export const MAX_DRILL = 25;

/** The four forms of a verb as distinct options (a gap question needs at least two different ones). */
function formOptions(v: Verb, rng: Rng): string[] {
  return shuffle([...new Set([v.inf, v.pres, v.past, v.perf])], rng);
}

/**
 * A forms drill for one group: every verb gets a gap sentence and a typed past; the rest of the
 * budget goes to typed perfect and present forms, round-robin across the verbs.
 */
export function formDrill(g: VerbGroup, rng: Rng, max = MAX_DRILL): Q[] {
  const verbs = shuffle(g.verbs, rng);
  const rounds: ((v: Verb, k: number) => Q | null)[] = [
    (v, k) => {
      const fr = framesFor(v);
      return { kind: "gap", verb: v, tense: fr[k % fr.length], options: formOptions(v, rng) };
    },
    (v) => ({ kind: "form", verb: v, tense: "past" }),
    (v) => (framesFor(v).includes("perf") ? { kind: "form", verb: v, tense: "perf" } : { kind: "form", verb: v, tense: "pres" }),
    (v, k) => {
      const fr = framesFor(v);
      return { kind: "gap", verb: v, tense: fr[(k + 1) % fr.length], options: formOptions(v, rng) };
    },
    (v) => ({ kind: "form", verb: v, tense: "pres" }),
  ];
  const out: Q[] = [];
  for (const round of rounds) {
    for (let k = 0; k < verbs.length && out.length < max; k++) {
      const q = round(verbs[k], k);
      if (q) out.push(q);
    }
  }
  return spread(out, rng);
}

/** A phrases drill: type the common verb + noun phrases, and read what people say. Every verb gets a phrase first. */
export function phraseDrill(g: VerbGroup, rng: Rng, max = MAX_DRILL): Q[] {
  const heardAll = g.verbs.flatMap((v) => v.heard.map((h) => ({ v, h })));
  const verbs = shuffle(g.verbs, rng);
  const depth = Math.max(...g.verbs.map((v) => Math.max(v.with.length, v.heard.length)));
  const out: Q[] = [];
  for (let d = 0; d < depth; d++) {
    for (const v of verbs) if (d < v.with.length && out.length < max) out.push({ kind: "phrase", verb: v, item: v.with[d] });
    for (const v of verbs) {
      if (d >= v.heard.length || out.length >= max) continue;
      const h = v.heard[d];
      const wrong = shuffle(heardAll.filter((x) => x.h.en !== h.en), rng).slice(0, 3).map((x) => x.h.en);
      out.push({ kind: "heard", verb: v, item: h, options: shuffle([h.en, ...wrong], rng) });
    }
  }
  return spread(out, rng);
}

/** Random order, but never the same verb twice in a row when it can be avoided (greedy, with a few restarts). */
function spread(qs: Q[], rng: Rng): Q[] {
  let best: Q[] = qs;
  let bestRep = Infinity;
  for (let t = 0; t < 20 && bestRep > 0; t++) {
    const left = shuffle(qs, rng);
    const out: Q[] = [];
    let rep = 0;
    while (left.length) {
      // Prefer a different verb, and among those the verb with the most questions left.
      const counts = new Map<Verb, number>();
      for (const q of left) counts.set(q.verb, (counts.get(q.verb) ?? 0) + 1);
      let k = -1;
      for (let i = 0; i < left.length; i++) {
        if (out.length && left[i].verb === out[out.length - 1].verb) continue;
        if (k < 0 || counts.get(left[i].verb)! > counts.get(left[k].verb)!) k = i;
      }
      if (k < 0) (k = 0), rep++;
      out.push(left.splice(k, 1)[0]);
    }
    if (rep < bestRep) (best = out), (bestRep = rep);
  }
  return best;
}

/** The accepted answers for a question. */
export function answers(q: Q): string[] {
  if (q.kind === "form" || q.kind === "gap") return formsOf(q.verb, q.tense);
  if (q.kind === "phrase") return [q.item.no, ...(q.item.alt ?? [])].flatMap((n) => [`${q.verb.inf} ${n}`, `å ${q.verb.inf} ${n}`, `${q.verb.pres} ${n}`]);
  return [q.item.en];
}

/** Grade a typed or picked answer. Case, spacing and end punctuation don't matter; spelling does. */
export function isRight(q: Q, given: string): boolean {
  const g = normalize(given);
  return answers(q).some((a) => normalize(a) === g);
}

/* ---------- progress ---------- */

export type VerbProgress = Record<string, { forms?: number; phrases?: number }>;
export const VERB_STORE = "norsk:verbs";

export function parseVerbProgress(raw: string | null): VerbProgress {
  try {
    const p = raw ? JSON.parse(raw) : {};
    return p && typeof p === "object" && !Array.isArray(p) ? p : {};
  } catch {
    return {};
  }
}
