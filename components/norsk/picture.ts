/*
 * Picture strips: every word of a sentence with an icon, its English meaning, and its job
 * (who, doing, what, where, when, describing, not). Pure lookup, tested in Node.
 *
 * The lexicon lists base forms; inflected forms are generated (bilen, biler, bilene; spiser,
 * spiste, spist). Generating a few forms that don't exist is harmless: they're never looked up.
 */

export type Kind = "who" | "doing" | "what" | "where" | "when" | "describe" | "not" | "ask" | "link";
export type Gloss = { icon: string; en: string; kind: Kind };
export type StripWord = { text: string; gloss?: Gloss };

const LEX = new Map<string, Gloss>();
const RANK = new Map<string, number>();
/** Explicit forms (rank 2) beat generated ones (rank 1); otherwise the first entry wins. */
function put(forms: string[], g: Gloss, generated: string[] = [], genRank = 1) {
  const add = (f: string, r: number) => {
    if (!f || (RANK.get(f) ?? 0) >= r) return;
    LEX.set(f, g);
    RANK.set(f, r);
  };
  for (const f of forms) add(f, 2);
  for (const f of generated) add(f, genRank);
}

/** Fixed words: every form listed. */
function w(forms: string, icon: string, en: string, kind: Kind) {
  put(forms.split(" "), { icon, en, kind });
}

/** A noun: base form plus definite and plural forms (en/ei/et endings all generated). */
const KINDS = new Set(["who", "doing", "what", "where", "when", "describe", "not", "ask", "link"]);
function n(base: string, icon: string, en: string, kindOrExtra = "what", extra = "") {
  const kind = (KINDS.has(kindOrExtra) ? kindOrExtra : "what") as Kind;
  if (!KINDS.has(kindOrExtra)) extra = kindOrExtra;
  const stem = base.endsWith("e") ? base.slice(0, -1) : base;
  const gen = [base + "en", base + "n", stem + "a", base + "et", base + "t", base + "er", base + "r", base + "ene", stem + "ene", stem + "er", stem + "ar", stem + "ane", base + "s"];
  put([base, ...extra.split(" ")], { icon, en, kind }, gen);
}

/** A person noun. */
const p = (base: string, icon: string, en: string, extra = "") => n(base, icon, en, "who", extra);

/** A verb: infinitive plus the forms given (present past participle …); regular -er/-et/-te forms are generated. */
function v(inf: string, icon: string, en: string, forms = "") {
  const stem = inf.endsWith("e") ? inf.slice(0, -1) : inf;
  const gen = [inf + "r", stem + "er", stem + "et", stem + "te", stem + "t", stem + "de", stem + "dd", stem + "dde"];
  put([inf, ...forms.split(" ")], { icon, en, kind: "doing" }, gen, 1.5);
}

/** An adjective: base, -t, -e. */
function a(base: string, icon: string, en: string, extra = "") {
  put([base, ...extra.split(" ")], { icon, en, kind: "describe" }, [base + "t", base + "e"]);
}

/* ---- people ---- */
w("jeg", "🙋", "I", "who");
w("meg", "🙋", "me", "who");
w("du", "🫵", "you", "who");
w("deg", "🫵", "you", "who");
w("han", "👨", "he", "who");
w("ham", "👨", "him", "who");
w("hun", "👩", "she", "who");
w("henne", "👩", "her", "who");
w("vi", "👫", "we", "who");
w("oss", "👫", "us", "who");
w("dere", "👥", "you all", "who");
w("de", "👥", "they; the", "who");
w("dem", "👥", "them", "who");
w("man", "🧑", "one / you", "who");
w("noen", "🧑", "someone, some", "who");
w("alle", "👥", "everyone", "who");
w("ingen", "🚫", "nobody, no", "who");
w("hverandre", "🔁", "each other", "who");
w("seg", "🔁", "-self", "who");
w("min mi mitt mine", "🙋", "my", "who");
w("din di ditt dine", "🫵", "your", "who");
w("hans", "👨", "his", "who");
w("hennes", "👩", "her", "who");
w("vår vårt våre", "👫", "our", "who");
w("deres", "👥", "their / your", "who");
w("sin si sitt sine", "🔁", "his/her own", "who");
p("mor", "👩", "mother", "moren mora mødre mødrene");
p("mamma", "👩", "mum", "mammaen mammaer");
p("far", "👨", "father", "faren fedre fedrene");
p("pappa", "👨", "dad", "pappaen pappaer");
p("foreldre", "👪", "parents", "foreldrene");
p("bror", "👦", "brother", "broren brødre brødrene");
p("søster", "👧", "sister", "søsteren søstra søstre søstrene");
p("søsken", "👫", "siblings", "søsknene");
p("barn", "🧒", "child", "barnet barna barnene");
p("sønn", "👦", "son", "sønnen sønner sønnene");
p("datter", "👧", "daughter", "datteren dattera døtre døtrene");
p("baby", "👶", "baby", "babyen babyer");
p("onkel", "👨", "uncle", "onkelen onkler onklene");
p("tante", "👩", "aunt");
p("fetter", "🧑", "cousin (m)", "fetteren fettere fetterne");
p("kusine", "🧑", "cousin (f)");
p("nevø", "👦", "nephew");
p("niese", "👧", "niece");
p("bestemor", "👵", "grandma", "bestemora bestemoren");
p("bestefar", "👴", "grandpa", "bestefaren");
p("mormor", "👵", "grandma (mum's side)");
p("farmor", "👵", "grandma (dad's side)");
p("morfar", "👴", "grandpa (mum's side)");
p("farfar", "👴", "grandpa (dad's side)");
p("besteforeldre", "👵", "grandparents", "besteforeldrene");
p("mann", "👨", "man; husband", "mannen menn mennene");
p("kone", "👩", "wife");
p("kvinne", "👩", "woman");
p("dame", "👩", "lady");
p("gutt", "👦", "boy");
p("jente", "👧", "girl");
p("venn", "🧑‍🤝‍🧑", "friend", "vennen venner vennene");
p("venninne", "👭", "(female) friend");
p("bestevenn", "🧑‍🤝‍🧑", "best friend", "bestevennen bestevenner");
p("kjæreste", "💑", "partner");
p("nabo", "🏘️", "neighbour");
p("kollega", "💼", "colleague", "kollegaen kolleger kollegaer kollegene");
p("sjef", "👔", "boss");
p("lærer", "🧑‍🏫", "teacher", "læreren lærere lærerne");
p("lege", "🧑‍⚕️", "doctor");
p("politimann", "👮", "police officer", "politimannen");
p("skuespiller", "🎭", "actor", "skuespilleren skuespillere skuespillerne");
p("person", "🧑", "person");
p("folk", "👥", "people", "folka folkene");
p("familie", "👪", "family");
p("gjest", "🧑", "guest");
p("pensjonist", "👵", "retiree");
p("morgenmenneske", "🌅", "morning person");
w("lars", "🧑", "Lars (a name)", "who");

/* ---- things & places ---- */
n("bil", "🚗", "car");
n("hus", "🏠", "house", "husa");
n("hjem", "🏠", "home");
n("leilighet", "🏢", "apartment");
n("hytte", "🛖", "cabin", "hytten hytta");
n("rom", "🚪", "room");
n("kjøkken", "🍳", "kitchen");
n("stue", "🛋️", "living room");
n("dør", "🚪", "door", "døra døren dører");
n("bord", "🪑", "table");
n("stol", "🪑", "chair");
n("seng", "🛏️", "bed", "senga sengen");
n("peis", "🔥", "fireplace");
n("middag", "🍽️", "dinner");
n("frokost", "🥐", "breakfast");
n("lunsj", "🥪", "lunch");
n("mat", "🍲", "food");
n("matpakke", "🥪", "packed lunch");
n("kaffe", "☕", "coffee");
n("te", "🍵", "tea");
n("vann", "💧", "water");
n("øl", "🍺", "beer");
n("vin", "🍷", "wine");
n("melk", "🥛", "milk");
n("brød", "🍞", "bread");
n("ost", "🧀", "cheese");
n("kake", "🍰", "cake");
n("pizza", "🍕", "pizza");
n("fisk", "🐟", "fish");
n("is", "🍦", "ice cream");
n("kopp", "☕", "cup");
n("glass", "🥛", "glass");
n("sko", "👟", "shoe", "skoen skoene");
n("jakke", "🧥", "jacket", "jakken jakka");
n("skjerf", "🧣", "scarf");
n("lue", "🧢", "hat");
n("klær", "👕", "clothes", "klærne");
n("bok", "📖", "book", "boka boken bøker bøkene");
n("telefon", "📱", "phone");
n("mobil", "📱", "mobile phone");
n("bilde", "🖼️", "picture");
n("penger", "💰", "money", "pengene");
n("nøkkel", "🔑", "key", "nøkkelen nøkler nøklene");
n("hund", "🐕", "dog");
n("katt", "🐈", "cat");
n("film", "🎬", "movie");
n("serie", "📺", "series");
n("krimserie", "📺", "crime series");
n("krim", "🕵️", "crime show");
n("sesong", "📺", "season");
n("episode", "📺", "episode");
n("program", "📺", "show", "programmet programmer");
n("tv", "📺", "TV", "tv-en");
n("dokumentar", "🎥", "documentary");
n("podkast", "🎧", "podcast");
n("konsert", "🎤", "concert");
n("kamp", "⚽", "match, game");
n("slutt", "🏁", "ending");
n("hovedrolle", "🌟", "lead role");
n("tekst", "💬", "subtitles; text");
n("teksting", "💬", "subtitles");
n("jobb", "💼", "job, work");
n("arbeid", "💼", "work");
n("kontor", "🏢", "office");
n("møte", "📅", "meeting");
n("intervju", "🎙️", "interview");
n("skole", "🏫", "school");
n("klasse", "🏫", "class");
n("butikk", "🛒", "shop");
n("by", "🏙️", "town, city");
n("land", "🌍", "country");
n("fjell", "⛰️", "mountain");
n("skog", "🌲", "forest");
n("sjø", "🌊", "lake, sea");
n("tur", "🥾", "trip, hike");
n("ski", "⛷️", "ski", "skiene");
n("tau", "🪢", "rope");
n("sele", "🧗", "harness");
n("klatresko", "🧗", "climbing shoes");
n("rute", "🧗", "route", "ruta ruten");
n("fest", "🎉", "party");
n("bryllup", "💒", "wedding");
n("ferie", "🏖️", "holiday");
n("gave", "🎁", "present");
n("utsikt", "🏞️", "view");
n("vær", "🌦️", "weather", "været");
n("værmelding", "📡", "forecast", "værmeldingen værmeldinga");
n("regn", "🌧️", "rain");
n("snø", "❄️", "snow", "snøen");
n("sol", "☀️", "sun", "sola solen");
n("vind", "💨", "wind");
n("tåke", "🌫️", "fog");
n("grad", "🌡️", "degree", "grader gradene");
n("minusgrader", "🥶", "below zero");
n("klima", "🌍", "climate", "klimaet");
n("mørke", "🌑", "dark", "mørket");
n("lys", "💡", "light", "lyset");
n("tid", "⏳", "time");
n("fritid", "🏖️", "free time");
n("kveld", "🌙", "evening", "kvelden");
n("morgen", "🌅", "morning", "morgenen");
n("dag", "📅", "day", "dagen dager dagene");
n("uke", "📅", "week", "uka uken uker");
n("helg", "📅", "weekend", "helga helgen helger helgene");
n("år", "📅", "year", "året årene");
n("time", "⏱️", "hour");
n("gang", "🔁", "time (occurrence)", "gangen ganger gangene");
n("ting", "📦", "thing", "tingen tinga tingene");
n("norsk", "🇳🇴", "Norwegian");
n("engelsk", "🇬🇧", "English");
n("norge", "🇳🇴", "Norway");
n("california", "🌴", "California");
n("italia", "🇮🇹", "Italy");
n("oslo", "🏙️", "Oslo");
n("bergen", "🏙️", "Bergen");
n("jul", "🎄", "Christmas", "jula julen");
n("sommer", "☀️", "summer", "sommeren");
n("vinter", "❄️", "winter", "vinteren");
n("hår", "💇", "hair", "håret");
n("skjegg", "🧔", "beard");
n("øye", "👁️", "eye", "øyne øynene");
n("nrk", "📺", "NRK (Norwegian TV)");
n("skam", "📺", "Skam (a TV series)");

/* ---- doing ---- */
v("være", "🟰", "be", "er var vært");
v("ha", "🤲", "have", "har hadde hatt");
v("bli", "🌱", "become, be", "blir ble blitt");
v("gjøre", "🛠️", "do", "gjør gjorde gjort");
v("gå", "🚶", "go, walk", "går gikk gått");
v("komme", "🏃", "come", "kommer kom kommet");
v("dra", "🚗", "go, leave", "drar dro dratt");
v("reise", "✈️", "travel");
v("bo", "🏠", "live (somewhere)", "bor bodde bodd");
v("jobbe", "💼", "work");
v("arbeide", "💼", "work");
v("spise", "🍽️", "eat");
v("drikke", "🥤", "drink", "drikker drakk drukket");
v("lage", "🍳", "make");
v("kjøpe", "🛒", "buy", "kjøper kjøpte kjøpt");
v("handle", "🛒", "shop");
v("bestille", "🧾", "order");
v("betale", "💳", "pay");
v("se", "👀", "see, watch", "ser sett");
w("så", "↪️", "so, then; saw", "link");
v("høre", "👂", "hear, listen", "hører hørte hørt");
v("snakke", "🗣️", "talk");
v("si", "💬", "say", "sier sa sagt");
v("spørre", "❓", "ask", "spør spurte spurt");
v("svare", "💬", "answer");
v("fortelle", "🗣️", "tell", "forteller fortalte fortalt");
v("ringe", "📞", "call");
v("skrive", "✍️", "write", "skriver skrev skrevet");
v("lese", "📖", "read", "leser leste lest");
v("lære", "🎓", "learn", "lærer lærte lært");
v("forstå", "💡", "understand", "forstår forsto forstått");
v("skjønne", "💡", "get, understand", "skjønner skjønte skjønt");
v("vite", "🧠", "know (a fact)", "vet visste visst");
v("kjenne", "🤝", "know (a person)", "kjenner kjente kjent");
v("huske", "🧠", "remember");
v("glemme", "🫥", "forget", "glemmer glemte glemt");
v("tro", "💭", "believe, think", "tror trodde trodd");
v("tenke", "💭", "think", "tenker tenkte tenkt");
v("synes", "💬", "think (opinion)", "syntes synest");
v("mene", "💬", "mean, think", "mener mente ment");
v("like", "👍", "like", "liker likte likt");
v("elske", "❤️", "love");
v("savne", "🥹", "miss");
v("ønske", "🌠", "wish");
v("håpe", "🤞", "hope");
v("ville", "🎯", "want to", "vil ville villet");
v("kunne", "💪", "can", "kan kunne kunnet");
v("skulle", "📅", "will, be going to", "skal skulle skullet");
v("måtte", "❗", "must, have to", "må måtte måttet");
v("burde", "☝️", "should", "bør burde burdet");
v("få", "🎁", "get, may", "får fikk fått");
v("ta", "✋", "take", "tar tok tatt");
v("gi", "🎁", "give", "gir ga gitt");
v("hjelpe", "🤝", "help", "hjelper hjalp hjulpet");
v("trenge", "🙏", "need");
v("prøve", "🎯", "try", "prøver prøvde prøvd");
v("begynne", "▶️", "begin, start", "begynner begynte begynt");
v("slutte", "⏹️", "stop", "slutter sluttet");
v("sove", "😴", "sleep", "sover sov sovet");
v("sovne", "😴", "fall asleep");
v("våkne", "⏰", "wake up");
v("stå", "🧍", "stand", "står sto stått");
v("legge", "🛏️", "lay, put", "legger la lagt");
v("sitte", "🪑", "sit", "sitter satt");
v("ligge", "📍", "lie, be (located)", "ligger lå ligget");
v("trene", "🏋️", "work out");
v("klatre", "🧗", "climb");
v("buldre", "🧗", "boulder");
v("sikre", "🪢", "belay");
v("rydde", "🧹", "tidy");
v("vaske", "🧼", "wash");
v("pendle", "🚆", "commute");
v("slappe", "🛋️", "relax (slappe av)");
v("kose", "🥰", "have a cozy time");
v("henge", "🧑‍🤝‍🧑", "hang (out)", "henger hang hengt");
v("treffe", "🤝", "meet", "treffer traff truffet");
v("møte", "🤝", "meet", "møter møtte møtt møttes møtes");
v("gifte", "💍", "marry");
v("fylle", "🎂", "turn (an age), fill", "fyller fylte fylt");
v("hete", "🏷️", "be called", "heter het hett");
v("bety", "📖", "mean", "betyr betydde betydd");
v("regne", "🌧️", "rain");
v("snø", "❄️", "snow", "snør snødde snødd");
v("blåse", "💨", "blow (wind)", "blåser blåste blåst");
v("skinne", "☀️", "shine", "skinner skein skinte");
v("klarne", "🌤️", "clear up");
v("melde", "📡", "forecast", "meldt");
v("endre", "🔄", "change", "endret");
v("spille", "🎭", "play");
v("handle om", "📖", "be about");
v("anbefale", "👉", "recommend");
v("strømme", "📡", "stream");
v("mistet", "😱", "lost");
v("miste", "😱", "lose");
v("virke", "🎭", "seem");
v("minne", "💭", "remind");
v("stille", "🙌", "be there (stille opp)");
v("tenne", "🔥", "light", "tenner tente tent");
v("passe", "👌", "suit, fit; watch out");
v("venne", "🔁", "get used (venne seg til)");
v("vente", "⏳", "wait");
v("skje", "💥", "happen", "skjer skjedde skjedd");
v("finnes", "🔎", "exist", "fins fantes");
v("rekke", "⏱️", "have time for", "rakk rukket");
v("holde", "✊", "hold", "holder holdt");
v("gratulere", "🎉", "congratulate");

/* ---- describing ---- */
a("god", "👍", "good", "godt gode");
a("bra", "👍", "good");
a("fin", "✨", "nice, fine");
a("pen", "✨", "pretty, nice");
a("dårlig", "👎", "bad");
a("stor", "🐘", "big");
a("liten", "🐭", "small", "lite lille små");
a("ny", "🆕", "new", "nytt nye");
a("gammel", "🧓", "old", "gamle");
a("ung", "🧒", "young", "yngre");
a("varm", "🔥", "warm");
a("kald", "🥶", "cold");
a("glatt", "🧊", "icy, slippery");
a("tørr", "🏜️", "dry", "tørt");
a("våt", "💦", "wet", "vått");
a("grå", "🌥️", "grey", "grått");
a("mørk", "🌑", "dark", "mørkt");
a("blå", "🔵", "blue", "blått");
a("rød", "🔴", "red", "rødt");
a("svart", "⚫", "black");
a("hvit", "⚪", "white", "hvitt");
a("glad", "😊", "happy", "glade");
a("lei", "😕", "sorry, fed up");
a("leit", "😔", "sad, too bad");
a("trist", "😢", "sad");
a("sliten", "😮‍💨", "tired", "slitne");
a("syk", "🤒", "sick");
a("snill", "😇", "kind", "snille");
a("hyggelig", "😊", "nice, pleasant");
a("morsom", "😂", "funny", "morsomt morsomme");
a("sta", "🐂", "stubborn");
a("rolig", "😌", "calm, quiet");
a("streng", "🧐", "strict");
a("flink", "⭐", "good at, clever");
a("sjenert", "🙈", "shy");
a("pratsom", "🗣️", "talkative");
a("spennende", "🤩", "exciting");
a("kjedelig", "🥱", "boring");
a("skuffende", "😞", "disappointing");
a("overvurdert", "📉", "overrated");
a("koselig", "🥰", "cozy, nice");
a("deilig", "😋", "lovely, delicious");
a("herlig", "🤩", "lovely");
a("fantastisk", "🤩", "fantastic");
a("vanskelig", "🧩", "hard, difficult");
a("lett", "🪶", "easy");
a("tung", "🏋️", "heavy, tough");
a("travel", "🏃", "busy", "travelt travle");
a("lang", "📏", "long");
a("kort", "📐", "short");
a("sulten", "🍽️", "hungry");
a("skrubbsulten", "🍽️", "starving");
a("ferdig", "✅", "done, finished");
a("enig", "🤝", "agreed");
a("uenig", "🙅", "disagreeing");
a("gratis", "🆓", "free");
a("verdt", "💎", "worth");
a("kaotisk", "🌀", "chaotic");
a("spesiell", "🌟", "special", "spesielt");
a("vanlig", "🔁", "normal, usual");
a("sykt", "🔥", "super (slang)");
a("kjempe", "💥", "really");
a("kjempebra", "💥", "great");
a("kjempefin", "💥", "great");
a("kjempegøy", "🎉", "great fun");
a("gøy", "🎉", "fun");
a("bedre", "📈", "better");
a("best", "🏆", "best", "beste");
a("første", "1️⃣", "first");
a("andre", "2️⃣", "second; other");
a("tredje", "3️⃣", "third");
a("samme", "🟰", "same");
a("like", "🟰", "the same / as");
a("hekta", "🪝", "hooked");
a("seriøst", "😳", "seriously");

/* ---- where, when, not, questions ---- */
w("ikke", "🚫", "not", "not");
w("aldri", "🚫", "never", "not");
w("hjemme", "🏠", "at home", "where");
w("hjem", "🏠", "home(wards)", "where");
w("hjemmefra", "🏠", "from home", "where");
w("her", "📍", "here", "where");
w("der", "👉", "there", "where");
w("borte", "↗️", "over (there)", "where");
w("ute", "🌳", "outside", "where");
w("inne", "🏠", "inside", "where");
put(["i dag"], { icon: "📅", en: "today", kind: "when" });
put(["i går"], { icon: "⏪", en: "yesterday", kind: "when" });
put(["i morgen"], { icon: "⏩", en: "tomorrow", kind: "when" });
put(["i kveld"], { icon: "🌙", en: "tonight", kind: "when" });
put(["i helga", "i helgen"], { icon: "📅", en: "at the weekend", kind: "when" });
put(["i fjor"], { icon: "⏪", en: "last year", kind: "when" });
put(["i år"], { icon: "📅", en: "this year", kind: "when" });
put(["for tiden"], { icon: "⏱️", en: "these days", kind: "when" });
put(["i det siste"], { icon: "⏱️", en: "lately", kind: "when" });
put(["på norsk"], { icon: "🇳🇴", en: "in Norwegian", kind: "where" });
put(["på jobb"], { icon: "💼", en: "at work", kind: "where" });
put(["står opp", "stå opp", "sto opp", "stått opp"], { icon: "⏰", en: "get up", kind: "doing" });
put(["legger meg", "legge meg", "la meg", "legger seg", "legge seg", "la seg"], { icon: "🛏️", en: "go to bed", kind: "doing" });
put(["slappe av", "slapper av", "slappet av"], { icon: "🛋️", en: "relax", kind: "doing" });
put(["ser på", "se på", "så på", "sett på"], { icon: "📺", en: "watch", kind: "doing" });
put(["har lyst", "hadde lyst"], { icon: "😋", en: "feel like, want", kind: "doing" });
put(["stiller opp", "stille opp"], { icon: "🙌", en: "be there for (someone)", kind: "doing" });
put(["går bra", "gikk bra"], { icon: "👍", en: "goes well", kind: "doing" });
put(["der borte"], { icon: "↗️", en: "over there", kind: "where" });
w("nå", "⏱️", "now", "when");
w("snart", "⏩", "soon", "when");
w("ofte", "🔁", "often", "when");
w("alltid", "♾️", "always", "when");
w("ennå", "⏳", "yet, still", "when");
w("fortsatt", "⏳", "still", "when");
w("nettopp", "⏱️", "just (now)", "when");
w("tidlig", "🌅", "early", "when");
w("sent", "🌙", "late", "when");
w("lenge", "⏳", "long (time)", "when");
w("igjen", "🔁", "again", "when");
w("vanligvis", "🔁", "usually", "when");
w("siden", "⏪", "since, ago", "when");
w("før", "⏪", "before", "when");
w("etter", "⏩", "after", "when");
w("da", "⏪", "when, then", "when");
w("når", "⏰", "when", "when");
w("mens", "⏸️", "while", "when");
w("klokka klokken", "🕐", "o'clock", "when");
w("hva", "❓", "what", "ask");
w("hvem", "❓", "who", "ask");
w("hvor", "❓", "where, how", "ask");
w("hvordan", "❓", "how", "ask");
w("hvorfor", "❓", "why", "ask");
w("hvilken hvilket hvilke", "❓", "which", "ask");
w("hvis", "🔀", "if", "link");
w("denne dette disse", "👇", "this / these", "what");
w("den det", "👉", "it, that; the", "what");

w("en ei et", "▫️", "a", "link");
w("ett", "1️⃣", "one", "what");
w("på", "📍", "on, at", "where");
w("i", "📍", "in", "where");
w("til", "➡️", "to", "where");
w("fra", "⬅️", "from", "where");
w("med", "🤝", "with", "where");
w("hos", "🏠", "at (someone's)", "where");
w("og", "➕", "and", "link");
w("men", "↔️", "but", "link");
w("fordi", "💡", "because", "link");
w("at", "🔗", "that", "link");
w("som", "🔗", "who, that; as", "link");
w("å", "▶️", "to (do)", "doing");
w("ja", "✅", "yes", "link");
w("nei", "❌", "no", "not");
w("takk", "🙏", "thanks", "link");
w("mye", "➕", "a lot", "describe");
w("litt", "🤏", "a little", "describe");
w("bare", "☝️", "just, only", "describe");
w("helt", "💯", "completely", "describe");
w("veldig", "💯", "very", "describe");
w("hele", "💯", "the whole", "describe");
w("mer", "➕", "more", "describe");
w("mange", "🔢", "many", "describe");
w("noe", "📦", "something", "what");
w("alt", "📦", "everything", "what");
w("gjerne", "😊", "gladly, sure", "describe");
w("pleier", "🔁", "usually (do)", "doing");
w("pleide", "🔁", "used to", "doing");
w("koster", "💰", "costs", "doing");
w("besøker", "🚪", "visits", "doing");
w("smaker", "😋", "tastes", "doing");
w("trøtt", "🥱", "sleepy", "describe");
w("dyrt", "💸", "expensive", "describe");
[["to", "two"], ["tre", "three"], ["fire", "four"], ["fem", "five"], ["seks", "six"], ["sju", "seven"], ["syv", "seven"], ["åtte", "eight"], ["ni", "nine"], ["ti", "ten"], ["elleve", "eleven"], ["tjue", "twenty"]].forEach(([no, en]) => w(no, "🔢", en, "describe"));
w("for", "↔️", "for; too", "link");
w("om", "🗂️", "about; in (time)", "link");
w("av", "📤", "of, off", "link");
w("enn", "⚖️", "than", "link");
w("opp", "⬆️", "up", "where");
w("ut", "🚪", "out", "where");
w("ved", "📍", "by, at", "where");
w("rundt", "🔄", "around", "where");
w("selv", "🪞", "self; even", "who");
w("begge", "👥", "both", "who");
w("sammen", "🤝", "together", "describe");
w("faktisk", "❗", "actually", "describe");
w("egentlig", "🤔", "actually, really", "describe");
w("utrolig", "🤯", "incredibly", "describe");
w("nesten", "🤏", "almost", "describe");
w("greit", "👌", "fine, OK", "describe");
w("sikker", "✅", "sure", "describe");
w("billig billigere", "🪙", "cheap", "describe");
w("høy høyt", "📏", "tall, loud", "describe");
w("ingenting", "🫙", "nothing", "what");
w("neste", "⏭️", "next", "when");
w("først", "1️⃣", "first", "when");
w("æ", "🙋", "I (dialect)", "who");
w("dæ", "🫵", "you (dialect)", "who");
w("ikkje", "🚫", "not (dialect)", "not");
n("tog", "🚆", "train");
n("buss", "🚌", "bus");
n("liv", "🌱", "life");
n("spørsmål", "❓", "question", "spørsmålet spørsmålene");
n("pris", "🏷️", "price");
n("vei", "🛣️", "road, way");
v("flytte", "📦", "move (house)");
v("sende", "📨", "send", "sender sendte sendt");
v("øve", "🎯", "practise", "øver øvde øvd");
v("bade", "🏊", "swim, bathe");

const PUNCT = /^[«»"“”'(]+|[.,!?:;»"“”')]+$/g;

/** Look up one word (case- and punctuation-insensitive). */
export function gloss(word: string): Gloss | undefined {
  return LEX.get(word.toLowerCase().replace(PUNCT, ""));
}

/** A sentence as a strip of words, each with its picture gloss when the lexicon knows it. Two-word time phrases are kept together. */
export function strip(sentence: string): StripWord[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  const out: StripWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const pair = i + 1 < words.length ? `${words[i]} ${words[i + 1]}` : "";
    const pg = pair && LEX.get(pair.toLowerCase().replace(PUNCT, ""));
    if (pg && pair.includes(" ")) {
      out.push({ text: pair, gloss: pg });
      i++;
      continue;
    }
    out.push({ text: words[i], gloss: gloss(words[i]) });
  }
  return out;
}

export const KIND_LABEL: Record<Kind, string> = {
  who: "who",
  doing: "doing",
  what: "what",
  where: "where",
  when: "when",
  describe: "describing",
  not: "not",
  ask: "question",
  link: "link",
};
