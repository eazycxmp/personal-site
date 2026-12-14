/*
 * Español: everything the learner sees. Pure data, no React, so the API route can import it too.
 *
 * The path:  Step 1 → Step 2 → Step 3 (grammar, 6-10 words and a few phrases each) → Start.
 * After Start: the 50 verbs, and the scenarios. Each scenario has 5 conversations, simplest first.
 *
 * Spanish here is Latin American: "ustedes" for "you all", no "vosotros" (that's Spain only).
 */

export type Word = { es: string; en: string; note?: string };
export type Phrase = { es: string; en: string };
/** One grammar idea: a heading, a one-line rule, and a small table or examples. */
export type Rule = { title: string; body: string; rows: [string, string][] };
/** A quiz question for a step: pick the right answer from the options. */
export type StepQ = { q: string; answer: string; wrong: string[] };

export type Step = {
  n: 1 | 2 | 3;
  title: string;
  en: string;
  goal: string;
  rules: Rule[];
  words: Word[];
  phrases: Phrase[];
  /** Grammar questions; word and phrase questions are generated from the lists above. */
  quiz: StepQ[];
};

export const STEPS: Step[] = [
  {
    n: 1,
    title: "Hola, soy…",
    en: "Hello, I am…",
    goal: "Say hi, say who you are and where you're from.",
    rules: [
      {
        title: "Ser = to be (who you are)",
        body: "Use ser for who or what someone is: name, job, where they're from.",
        rows: [
          ["yo soy", "I am"],
          ["tú eres", "you are"],
          ["él / ella / usted es", "he / she is, you are (polite)"],
          ["nosotros somos", "we are"],
          ["ellos / ustedes son", "they are, you all are"],
        ],
      },
      {
        title: "Drop the 'I'",
        body: "The verb ending already says who. Spanish speakers usually leave out yo, tú, etc.",
        rows: [
          ["Soy Espen.", "I'm Espen."],
          ["¿Eres de aquí?", "Are you from here?"],
        ],
      },
      {
        title: "Questions get two marks",
        body: "Write ¿ at the start and ? at the end. In speech, just raise your voice at the end.",
        rows: [["¿Cómo estás?", "How are you?"]],
      },
    ],
    words: [
      { es: "hola", en: "hello" },
      { es: "adiós", en: "goodbye" },
      { es: "sí", en: "yes" },
      { es: "no", en: "no" },
      { es: "gracias", en: "thank you" },
      { es: "por favor", en: "please" },
      { es: "yo", en: "I" },
      { es: "tú", en: "you (friendly)" },
      { es: "el nombre", en: "the name" },
      { es: "el amigo / la amiga", en: "the friend" },
    ],
    phrases: [
      { es: "Me llamo Espen.", en: "My name is Espen." },
      { es: "¿Cómo te llamas?", en: "What's your name?" },
      { es: "Soy de Estados Unidos.", en: "I'm from the United States." },
      { es: "Mucho gusto.", en: "Nice to meet you." },
    ],
    quiz: [
      { q: "I am Espen → ___ Espen.", answer: "Soy", wrong: ["Eres", "Es"] },
      { q: "You are my friend → ___ mi amigo.", answer: "Eres", wrong: ["Soy", "Somos"] },
      { q: "We are from Chile → ___ de Chile.", answer: "Somos", wrong: ["Son", "Es"] },
      { q: "Which one is a correct question?", answer: "¿Eres de aquí?", wrong: ["Eres de aquí¿", "?Eres de aquí?"] },
    ],
  },
  {
    n: 2,
    title: "¿Dónde está…?",
    en: "Where is…?",
    goal: "Name things, say where they are and how you feel.",
    rules: [
      {
        title: "Every noun is el or la",
        body: "Most words ending in -o are el (masculine); most ending in -a are la (feminine). Learn the el/la with the word.",
        rows: [
          ["el libro → un libro", "the book → a book"],
          ["la casa → una casa", "the house → a house"],
          ["los libros / las casas", "the books / the houses"],
        ],
      },
      {
        title: "Estar = to be (where, how)",
        body: "Use estar for where something is and how someone feels right now. Ser is who you are; estar is how and where you are.",
        rows: [
          ["estoy", "I am"],
          ["estás", "you are"],
          ["está", "he / she / it is, you are (polite)"],
          ["estamos", "we are"],
          ["están", "they are, you all are"],
        ],
      },
      {
        title: "Plurals add -s or -es",
        body: "Ends in a vowel: add -s. Ends in a consonant: add -es.",
        rows: [
          ["la calle → las calles", "street → streets"],
          ["el bar → los bares", "bar → bars"],
        ],
      },
    ],
    words: [
      { es: "la casa", en: "the house, home" },
      { es: "el agua", en: "the water", note: "Feminine, but uses el because it starts with a stressed a." },
      { es: "la comida", en: "the food" },
      { es: "el baño", en: "the bathroom" },
      { es: "la calle", en: "the street" },
      { es: "el día", en: "the day", note: "Ends in -a but is masculine." },
      { es: "bien", en: "well, good" },
      { es: "mal", en: "bad, badly" },
      { es: "aquí", en: "here" },
      { es: "dónde", en: "where" },
    ],
    phrases: [
      { es: "¿Dónde está el baño?", en: "Where is the bathroom?" },
      { es: "¿Cómo estás?", en: "How are you?" },
      { es: "Estoy bien, gracias.", en: "I'm good, thanks." },
      { es: "Estoy cansado.", en: "I'm tired." },
    ],
    quiz: [
      { q: "I'm tired → ___ cansado.", answer: "Estoy", wrong: ["Soy", "Es"] },
      { q: "Where is the bathroom? → ¿Dónde ___ el baño?", answer: "está", wrong: ["es", "estoy"] },
      { q: "a house → ___ casa", answer: "una", wrong: ["un", "el"] },
      { q: "the streets → ___ calles", answer: "las", wrong: ["los", "la"] },
      { q: "I'm from Utah → ___ de Utah.", answer: "Soy", wrong: ["Estoy", "Está"] },
    ],
  },
  {
    n: 3,
    title: "Quiero, tengo, hablo",
    en: "I want, I have, I speak",
    goal: "Say what you do, want and like.",
    rules: [
      {
        title: "Regular verbs: swap the ending",
        body: "Drop -ar, -er or -ir and add the ending for the person. Most verbs work this way.",
        rows: [
          ["hablar → hablo, hablas, habla, hablamos, hablan", "to speak"],
          ["comer → como, comes, come, comemos, comen", "to eat"],
          ["vivir → vivo, vives, vive, vivimos, viven", "to live"],
        ],
      },
      {
        title: "No goes before the verb",
        body: "To say not, put no right before the verb. That's it.",
        rows: [
          ["No hablo mucho español.", "I don't speak much Spanish."],
          ["No tengo tiempo.", "I don't have time."],
        ],
      },
      {
        title: "Me gusta = I like (it pleases me)",
        body: "Gusta for one thing or an action, gustan for several things.",
        rows: [
          ["Me gusta el café.", "I like coffee."],
          ["Me gusta escalar.", "I like climbing."],
          ["Me gustan los perros.", "I like dogs."],
        ],
      },
    ],
    words: [
      { es: "quiero", en: "I want" },
      { es: "tengo", en: "I have" },
      { es: "hoy", en: "today" },
      { es: "mañana", en: "tomorrow" },
      { es: "mucho", en: "a lot, much" },
      { es: "un poco", en: "a little" },
      { es: "también", en: "also, too" },
      { es: "pero", en: "but" },
      { es: "con", en: "with" },
      { es: "y", en: "and" },
    ],
    phrases: [
      { es: "Quiero un café, por favor.", en: "I'd like a coffee, please." },
      { es: "Tengo hambre.", en: "I'm hungry. (I have hunger.)" },
      { es: "Me gusta escalar.", en: "I like climbing." },
      { es: "No hablo mucho español.", en: "I don't speak much Spanish." },
    ],
    quiz: [
      { q: "I speak → ___", answer: "hablo", wrong: ["habla", "hablar"] },
      { q: "We eat → ___", answer: "comemos", wrong: ["comen", "como"] },
      { q: "I don't have time → ___", answer: "No tengo tiempo.", wrong: ["Tengo no tiempo.", "Tengo tiempo no."] },
      { q: "I like dogs → Me ___ los perros.", answer: "gustan", wrong: ["gusta", "gusto"] },
      { q: "They live in Lima → ___ en Lima.", answer: "Viven", wrong: ["Vive", "Vivimos"] },
    ],
  },
];

/* ---------------- the 50 verbs ---------------- */

/** Present tense, in this order. Vosotros (Spain only) is left out. */
export const PERSONS = ["yo", "tú", "él / ella / usted", "nosotros", "ellos / ustedes"] as const;
export const PERSON_EN = ["I", "you", "he / she / you (polite)", "we", "they / you all"] as const;

export type Verb = {
  inf: string;
  en: string;
  /** Only for verbs that don't follow the regular pattern; regular ones are generated. */
  forms?: [string, string, string, string, string];
  /** What's odd about it, in a few words. */
  note?: string;
  ex: Phrase;
};

/** Most common first. Five groups of ten. */
export const VERBS: Verb[] = [
  // Group 1: the essentials
  { inf: "ser", en: "to be (who, what)", forms: ["soy", "eres", "es", "somos", "son"], note: "Fully irregular", ex: { es: "Soy de Colorado.", en: "I'm from Colorado." } },
  { inf: "estar", en: "to be (where, how)", forms: ["estoy", "estás", "está", "estamos", "están"], note: "Accents on the endings", ex: { es: "¿Dónde estás?", en: "Where are you?" } },
  { inf: "tener", en: "to have", forms: ["tengo", "tienes", "tiene", "tenemos", "tienen"], note: "yo: -go · e → ie", ex: { es: "Tengo dos hermanos.", en: "I have two brothers." } },
  { inf: "hacer", en: "to do, to make", forms: ["hago", "haces", "hace", "hacemos", "hacen"], note: "yo: -go", ex: { es: "¿Qué haces?", en: "What are you doing?" } },
  { inf: "ir", en: "to go", forms: ["voy", "vas", "va", "vamos", "van"], note: "Fully irregular", ex: { es: "Voy a la playa.", en: "I'm going to the beach." } },
  { inf: "poder", en: "to be able to, can", forms: ["puedo", "puedes", "puede", "podemos", "pueden"], note: "o → ue", ex: { es: "¿Puedo pagar con tarjeta?", en: "Can I pay by card?" } },
  { inf: "querer", en: "to want", forms: ["quiero", "quieres", "quiere", "queremos", "quieren"], note: "e → ie", ex: { es: "Quiero agua.", en: "I want water." } },
  { inf: "decir", en: "to say, to tell", forms: ["digo", "dices", "dice", "decimos", "dicen"], note: "yo: -go · e → i", ex: { es: "¿Cómo se dice…?", en: "How do you say…?" } },
  { inf: "ver", en: "to see", forms: ["veo", "ves", "ve", "vemos", "ven"], note: "yo: veo", ex: { es: "Nos vemos mañana.", en: "See you tomorrow." } },
  { inf: "saber", en: "to know (a fact)", forms: ["sé", "sabes", "sabe", "sabemos", "saben"], note: "yo: sé", ex: { es: "No sé.", en: "I don't know." } },

  // Group 2: everyday actions
  { inf: "hablar", en: "to speak, to talk", ex: { es: "¿Hablas inglés?", en: "Do you speak English?" } },
  { inf: "comer", en: "to eat", ex: { es: "Comemos a las ocho.", en: "We eat at eight." } },
  { inf: "vivir", en: "to live", ex: { es: "Vivo en Denver.", en: "I live in Denver." } },
  { inf: "trabajar", en: "to work", ex: { es: "Trabajo desde casa.", en: "I work from home." } },
  { inf: "necesitar", en: "to need", ex: { es: "Necesito ayuda.", en: "I need help." } },
  { inf: "tomar", en: "to take, to drink", ex: { es: "¿Qué quieres tomar?", en: "What do you want to drink?" } },
  { inf: "beber", en: "to drink", ex: { es: "No bebo alcohol.", en: "I don't drink alcohol." } },
  { inf: "venir", en: "to come", forms: ["vengo", "vienes", "viene", "venimos", "vienen"], note: "yo: -go · e → ie", ex: { es: "¿Vienes con nosotros?", en: "Are you coming with us?" } },
  { inf: "dar", en: "to give", forms: ["doy", "das", "da", "damos", "dan"], note: "yo: doy", ex: { es: "Te doy mi número.", en: "I'll give you my number." } },
  { inf: "salir", en: "to leave, to go out", forms: ["salgo", "sales", "sale", "salimos", "salen"], note: "yo: -go", ex: { es: "Salgo a las cinco.", en: "I leave at five." } },

  // Group 3: getting around
  { inf: "llegar", en: "to arrive", ex: { es: "¿A qué hora llega el bus?", en: "What time does the bus arrive?" } },
  { inf: "buscar", en: "to look for", ex: { es: "Busco la estación.", en: "I'm looking for the station." } },
  { inf: "encontrar", en: "to find", forms: ["encuentro", "encuentras", "encuentra", "encontramos", "encuentran"], note: "o → ue", ex: { es: "No encuentro mis llaves.", en: "I can't find my keys." } },
  { inf: "volver", en: "to come back", forms: ["vuelvo", "vuelves", "vuelve", "volvemos", "vuelven"], note: "o → ue", ex: { es: "Vuelvo en cinco minutos.", en: "I'll be back in five minutes." } },
  { inf: "llevar", en: "to carry, to take, to wear", ex: { es: "¿Para llevar?", en: "To go? (takeaway)" } },
  { inf: "pasar", en: "to pass, to happen, to spend (time)", ex: { es: "¿Qué pasa?", en: "What's happening?" } },
  { inf: "quedar", en: "to stay, to remain, to meet up", ex: { es: "¿Quedamos a las seis?", en: "Shall we meet at six?" } },
  { inf: "esperar", en: "to wait, to hope", ex: { es: "Espero aquí.", en: "I'll wait here." } },
  { inf: "seguir", en: "to follow, to keep going", forms: ["sigo", "sigues", "sigue", "seguimos", "siguen"], note: "e → i · yo: sigo", ex: { es: "Sigue derecho.", en: "Keep going straight." } },
  { inf: "dejar", en: "to leave (something), to let", ex: { es: "Dejo la bolsa aquí.", en: "I'll leave the bag here." } },

  // Group 4: buying, asking, helping
  { inf: "comprar", en: "to buy", ex: { es: "Quiero comprar esto.", en: "I want to buy this." } },
  { inf: "pagar", en: "to pay", ex: { es: "Pagamos juntos.", en: "We're paying together." } },
  { inf: "pedir", en: "to ask for, to order", forms: ["pido", "pides", "pide", "pedimos", "piden"], note: "e → i", ex: { es: "Pido la sopa.", en: "I'll order the soup." } },
  { inf: "ayudar", en: "to help", ex: { es: "¿Me ayudas?", en: "Can you help me?" } },
  { inf: "llamar", en: "to call", ex: { es: "Te llamo luego.", en: "I'll call you later." } },
  { inf: "usar", en: "to use", ex: { es: "¿Puedo usar el baño?", en: "Can I use the bathroom?" } },
  { inf: "abrir", en: "to open", ex: { es: "¿A qué hora abren?", en: "What time do you open?" } },
  { inf: "escribir", en: "to write", ex: { es: "Te escribo por WhatsApp.", en: "I'll text you on WhatsApp." } },
  { inf: "leer", en: "to read", ex: { es: "Leo un poco cada día.", en: "I read a little every day." } },
  { inf: "poner", en: "to put", forms: ["pongo", "pones", "pone", "ponemos", "ponen"], note: "yo: -go", ex: { es: "¿Dónde pongo esto?", en: "Where do I put this?" } },

  // Group 5: thinking and feeling
  { inf: "pensar", en: "to think", forms: ["pienso", "piensas", "piensa", "pensamos", "piensan"], note: "e → ie", ex: { es: "Pienso que sí.", en: "I think so." } },
  { inf: "creer", en: "to believe, to think", ex: { es: "Creo que no.", en: "I don't think so." } },
  { inf: "conocer", en: "to know (a person, place)", forms: ["conozco", "conoces", "conoce", "conocemos", "conocen"], note: "yo: -zco", ex: { es: "¿Conoces Madrid?", en: "Have you been to Madrid?" } },
  { inf: "entender", en: "to understand", forms: ["entiendo", "entiendes", "entiende", "entendemos", "entienden"], note: "e → ie", ex: { es: "No entiendo.", en: "I don't understand." } },
  { inf: "sentir", en: "to feel, to be sorry", forms: ["siento", "sientes", "siente", "sentimos", "sienten"], note: "e → ie", ex: { es: "Lo siento.", en: "I'm sorry." } },
  { inf: "aprender", en: "to learn", ex: { es: "Aprendo español.", en: "I'm learning Spanish." } },
  { inf: "empezar", en: "to start", forms: ["empiezo", "empiezas", "empieza", "empezamos", "empiezan"], note: "e → ie", ex: { es: "¿Cuándo empieza?", en: "When does it start?" } },
  { inf: "dormir", en: "to sleep", forms: ["duermo", "duermes", "duerme", "dormimos", "duermen"], note: "o → ue", ex: { es: "Duermo poco.", en: "I don't sleep much." } },
  { inf: "jugar", en: "to play (a game, sport)", forms: ["juego", "juegas", "juega", "jugamos", "juegan"], note: "u → ue", ex: { es: "¿Juegas al fútbol?", en: "Do you play soccer?" } },
  { inf: "deber", en: "should, must, to owe", ex: { es: "Debo irme.", en: "I have to go." } },
];

export const VERB_GROUPS = [
  "The essentials",
  "Everyday actions",
  "Getting around",
  "Buying, asking, helping",
  "Thinking and feeling",
];

/* ---------------- scenarios ---------------- */

/** One line of a conversation. `you` lines are the learner's to say. */
export type Line = { who: string; you?: boolean; es: string; en: string };

export type Convo = {
  id: string;
  /** 1 = simplest … 5 = hardest. */
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  en: string;
  lines: Line[];
  /** A few words from this conversation worth keeping. */
  keep: Word[];
};

export type Scenario = {
  id: string;
  emoji: string;
  title: string;
  en: string;
  /** One sentence for the AI tutor: where we are and who it plays. */
  setup: string;
  convos: Convo[];
};

export const LEVEL_NAME = ["", "First words", "Short exchange", "A real chat", "Something goes wrong", "Hold your own"] as const;

export const SCENARIOS: Scenario[] = [
  {
    id: "cafe",
    emoji: "☕",
    title: "Café y restaurante",
    en: "Café & restaurant",
    setup: "A café or restaurant in Mexico City. You are the waiter or barista.",
    convos: [
      {
        id: "cafe-1",
        level: 1,
        title: "Un café, por favor",
        en: "Ordering a coffee",
        lines: [
          { who: "Barista", es: "Hola, ¿qué te pongo?", en: "Hi, what can I get you?" },
          { who: "Tú", you: true, es: "Un café, por favor.", en: "A coffee, please." },
          { who: "Barista", es: "Son cuarenta pesos.", en: "That's forty pesos." },
          { who: "Tú", you: true, es: "Gracias.", en: "Thank you." },
        ],
        keep: [
          { es: "¿qué te pongo?", en: "what can I get you?" },
          { es: "son…", en: "that's… (price)" },
        ],
      },
      {
        id: "cafe-2",
        level: 2,
        title: "¿Para llevar?",
        en: "For here or to go",
        lines: [
          { who: "Barista", es: "Buenos días. ¿Qué vas a tomar?", en: "Good morning. What are you having?" },
          { who: "Tú", you: true, es: "Un café con leche, por favor.", en: "A coffee with milk, please." },
          { who: "Barista", es: "¿Para aquí o para llevar?", en: "For here or to go?" },
          { who: "Tú", you: true, es: "Para llevar.", en: "To go." },
          { who: "Barista", es: "¿Algo más?", en: "Anything else?" },
          { who: "Tú", you: true, es: "No, nada más. Gracias.", en: "No, nothing else. Thanks." },
        ],
        keep: [
          { es: "para llevar", en: "to go" },
          { es: "¿algo más?", en: "anything else?" },
          { es: "nada más", en: "nothing else" },
        ],
      },
      {
        id: "cafe-3",
        level: 3,
        title: "Una mesa para dos",
        en: "Getting a table and ordering",
        lines: [
          { who: "Mesero", es: "Buenas noches. ¿Cuántos son?", en: "Good evening. How many are you?" },
          { who: "Tú", you: true, es: "Somos dos.", en: "There are two of us." },
          { who: "Mesero", es: "Pasen por aquí. Aquí tienen la carta.", en: "This way. Here's the menu." },
          { who: "Tú", you: true, es: "¿Qué me recomienda?", en: "What do you recommend?" },
          { who: "Mesero", es: "Los tacos al pastor son muy buenos.", en: "The tacos al pastor are very good." },
          { who: "Tú", you: true, es: "Perfecto, quiero los tacos y una limonada.", en: "Perfect, I'll have the tacos and a lemonade." },
        ],
        keep: [
          { es: "la carta", en: "the menu" },
          { es: "¿qué me recomienda?", en: "what do you recommend?" },
          { es: "somos dos", en: "there are two of us" },
        ],
      },
      {
        id: "cafe-4",
        level: 4,
        title: "Esto no es lo que pedí",
        en: "A mix-up with your order",
        lines: [
          { who: "Mesero", es: "Aquí tiene: la sopa de pollo.", en: "Here you go: the chicken soup." },
          { who: "Tú", you: true, es: "Perdón, pero yo pedí la sopa de verduras.", en: "Sorry, but I ordered the vegetable soup." },
          { who: "Mesero", es: "Ay, disculpe. Se la cambio ahora mismo.", en: "Oh, I'm sorry. I'll change it right away." },
          { who: "Tú", you: true, es: "No pasa nada. Soy vegetariano.", en: "No problem. I'm vegetarian." },
          { who: "Mesero", es: "Entendido. ¿Le traigo algo de tomar mientras espera?", en: "Got it. Can I bring you something to drink while you wait?" },
          { who: "Tú", you: true, es: "Sí, un agua mineral, por favor.", en: "Yes, a sparkling water, please." },
        ],
        keep: [
          { es: "yo pedí", en: "I ordered" },
          { es: "no pasa nada", en: "no problem, it's fine" },
          { es: "mientras espera", en: "while you wait" },
        ],
      },
      {
        id: "cafe-5",
        level: 5,
        title: "La cuenta y la propina",
        en: "Paying, splitting and tipping",
        lines: [
          { who: "Tú", you: true, es: "Disculpe, ¿nos trae la cuenta, por favor?", en: "Excuse me, could you bring us the check, please?" },
          { who: "Mesero", es: "Claro. ¿Van a pagar juntos o por separado?", en: "Of course. Are you paying together or separately?" },
          { who: "Tú", you: true, es: "Por separado, si se puede. Yo pago con tarjeta.", en: "Separately, if possible. I'm paying by card." },
          { who: "Mesero", es: "Sí, no hay problema. ¿Quiere agregar la propina?", en: "Yes, no problem. Would you like to add the tip?" },
          { who: "Tú", you: true, es: "Sí, el quince por ciento. Todo estuvo delicioso.", en: "Yes, fifteen percent. Everything was delicious." },
          { who: "Mesero", es: "Muchas gracias. ¡Que les vaya bien!", en: "Thank you very much. Take care!" },
        ],
        keep: [
          { es: "la cuenta", en: "the check" },
          { es: "por separado", en: "separately" },
          { es: "la propina", en: "the tip" },
          { es: "estuvo", en: "was (past of estar)" },
        ],
      },
    ],
  },
  {
    id: "gente",
    emoji: "👋",
    title: "Conocer gente",
    en: "Meeting people",
    setup: "A friendly local at a party or hostel in Buenos Aires or Mexico City, curious about the learner.",
    convos: [
      {
        id: "gente-1",
        level: 1,
        title: "¿Cómo te llamas?",
        en: "Names",
        lines: [
          { who: "Lucía", es: "¡Hola! Me llamo Lucía. ¿Y tú?", en: "Hi! I'm Lucía. And you?" },
          { who: "Tú", you: true, es: "Hola, me llamo Espen.", en: "Hi, my name is Espen." },
          { who: "Lucía", es: "Mucho gusto.", en: "Nice to meet you." },
          { who: "Tú", you: true, es: "Igualmente.", en: "Likewise." },
        ],
        keep: [{ es: "igualmente", en: "likewise" }],
      },
      {
        id: "gente-2",
        level: 2,
        title: "¿De dónde eres?",
        en: "Where you're from",
        lines: [
          { who: "Lucía", es: "¿De dónde eres?", en: "Where are you from?" },
          { who: "Tú", you: true, es: "Soy de Estados Unidos. ¿Y tú?", en: "I'm from the United States. And you?" },
          { who: "Lucía", es: "Soy de aquí, de Buenos Aires. ¿Hablas español?", en: "I'm from here, Buenos Aires. Do you speak Spanish?" },
          { who: "Tú", you: true, es: "Un poco. Estoy aprendiendo.", en: "A little. I'm learning." },
          { who: "Lucía", es: "¡Hablas muy bien!", en: "You speak really well!" },
          { who: "Tú", you: true, es: "Gracias, eres muy amable.", en: "Thanks, you're very kind." },
        ],
        keep: [
          { es: "estoy aprendiendo", en: "I'm learning" },
          { es: "amable", en: "kind" },
        ],
      },
      {
        id: "gente-3",
        level: 3,
        title: "¿A qué te dedicas?",
        en: "Work and hobbies",
        lines: [
          { who: "Lucía", es: "¿Y a qué te dedicas?", en: "And what do you do (for work)?" },
          { who: "Tú", you: true, es: "Trabajo en tecnología, en automatización y operaciones.", en: "I work in tech, in automation and operations." },
          { who: "Lucía", es: "¡Qué interesante! ¿Y en tu tiempo libre?", en: "How interesting! And in your free time?" },
          { who: "Tú", you: true, es: "Me gusta mucho escalar. Escalo casi todos los fines de semana.", en: "I really like climbing. I climb almost every weekend." },
          { who: "Lucía", es: "¿En serio? Yo nunca he escalado.", en: "Really? I've never climbed." },
          { who: "Tú", you: true, es: "Es muy divertido. Te va a gustar.", en: "It's a lot of fun. You're going to like it." },
        ],
        keep: [
          { es: "¿a qué te dedicas?", en: "what do you do?" },
          { es: "el tiempo libre", en: "free time" },
          { es: "los fines de semana", en: "weekends" },
          { es: "¿en serio?", en: "really?" },
        ],
      },
      {
        id: "gente-4",
        level: 4,
        title: "No entendí",
        en: "Asking someone to slow down",
        lines: [
          { who: "Lucía", es: "Che, ¿querés venir a un asado el sábado con unos amigos?", en: "Hey, do you want to come to a barbecue on Saturday with some friends?" },
          { who: "Tú", you: true, es: "Perdón, no entendí. ¿Puedes hablar más despacio?", en: "Sorry, I didn't understand. Can you speak more slowly?" },
          { who: "Lucía", es: "Claro. ¿Quieres venir a una barbacoa el sábado?", en: "Sure. Do you want to come to a barbecue on Saturday?" },
          { who: "Tú", you: true, es: "¡Ah, sí! Me encantaría. ¿Qué es 'querés'?", en: "Oh, yes! I'd love to. What is 'querés'?" },
          { who: "Lucía", es: "Es 'quieres' en argentino. Acá decimos 'vos' en vez de 'tú'.", en: "It's 'quieres' in Argentinian. Here we say 'vos' instead of 'tú'." },
          { who: "Tú", you: true, es: "¡Qué bueno! Entonces, ¿a qué hora es el asado?", en: "Cool! So, what time is the barbecue?" },
        ],
        keep: [
          { es: "no entendí", en: "I didn't understand" },
          { es: "más despacio", en: "more slowly" },
          { es: "me encantaría", en: "I'd love to" },
          { es: "en vez de", en: "instead of" },
        ],
      },
      {
        id: "gente-5",
        level: 5,
        title: "Seguimos en contacto",
        en: "Making plans and swapping numbers",
        lines: [
          { who: "Lucía", es: "Bueno, me tengo que ir. ¡Fue un placer conocerte!", en: "Well, I have to go. It was a pleasure to meet you!" },
          { who: "Tú", you: true, es: "Igualmente. ¿Me das tu número? Así quedamos para el asado.", en: "Likewise. Can I get your number? That way we can plan for the barbecue." },
          { who: "Lucía", es: "Dale. Te lo escribo. ¿Tienes WhatsApp?", en: "Sure. I'll write it for you. Do you have WhatsApp?" },
          { who: "Tú", you: true, es: "Sí. Te mando un mensaje esta noche para que tengas el mío.", en: "Yes. I'll send you a message tonight so you have mine." },
          { who: "Lucía", es: "Perfecto. Y si quieres, el domingo te llevo a conocer el barrio.", en: "Perfect. And if you want, on Sunday I'll show you around the neighborhood." },
          { who: "Tú", you: true, es: "¡Me encantaría! Nos vemos el sábado, entonces.", en: "I'd love that! See you Saturday, then." },
        ],
        keep: [
          { es: "me tengo que ir", en: "I have to go" },
          { es: "fue un placer", en: "it was a pleasure" },
          { es: "quedar", en: "to make plans, to meet up" },
          { es: "el barrio", en: "the neighborhood" },
        ],
      },
    ],
  },
  {
    id: "calle",
    emoji: "🧭",
    title: "Por la ciudad",
    en: "Getting around",
    setup: "A helpful stranger, taxi driver or bus driver in a Latin American city.",
    convos: [
      {
        id: "calle-1",
        level: 1,
        title: "¿Dónde está…?",
        en: "Where is it?",
        lines: [
          { who: "Tú", you: true, es: "Perdón, ¿dónde está el metro?", en: "Excuse me, where is the subway?" },
          { who: "Señora", es: "Está allí, a la derecha.", en: "It's over there, on the right." },
          { who: "Tú", you: true, es: "Muchas gracias.", en: "Thank you very much." },
          { who: "Señora", es: "De nada.", en: "You're welcome." },
        ],
        keep: [
          { es: "a la derecha", en: "on the right" },
          { es: "a la izquierda", en: "on the left" },
          { es: "de nada", en: "you're welcome" },
        ],
      },
      {
        id: "calle-2",
        level: 2,
        title: "¿Está lejos?",
        en: "Is it far?",
        lines: [
          { who: "Tú", you: true, es: "Disculpe, busco el Museo Nacional. ¿Está lejos?", en: "Excuse me, I'm looking for the National Museum. Is it far?" },
          { who: "Señor", es: "No, está cerca. Unos diez minutos caminando.", en: "No, it's close. About ten minutes on foot." },
          { who: "Tú", you: true, es: "¿Sigo derecho?", en: "Do I keep going straight?" },
          { who: "Señor", es: "Sí, sigue derecho y en el semáforo gira a la izquierda.", en: "Yes, keep going straight and at the traffic light turn left." },
          { who: "Tú", you: true, es: "Perfecto, gracias.", en: "Perfect, thanks." },
        ],
        keep: [
          { es: "lejos / cerca", en: "far / close" },
          { es: "derecho", en: "straight ahead" },
          { es: "el semáforo", en: "the traffic light" },
          { es: "gira", en: "turn" },
        ],
      },
      {
        id: "calle-3",
        level: 3,
        title: "En el taxi",
        en: "Taking a taxi",
        lines: [
          { who: "Taxista", es: "Buenas. ¿A dónde vamos?", en: "Hi. Where are we going?" },
          { who: "Tú", you: true, es: "Al aeropuerto, por favor. ¿Cuánto cuesta más o menos?", en: "To the airport, please. How much does it cost, more or less?" },
          { who: "Taxista", es: "Unos trescientos pesos, depende del tráfico.", en: "About three hundred pesos, depending on traffic." },
          { who: "Tú", you: true, es: "Está bien. Tengo un vuelo a las tres.", en: "That's fine. I have a flight at three." },
          { who: "Taxista", es: "No se preocupe, llegamos con tiempo.", en: "Don't worry, we'll get there in time." },
        ],
        keep: [
          { es: "¿cuánto cuesta?", en: "how much does it cost?" },
          { es: "depende de", en: "it depends on" },
          { es: "el vuelo", en: "the flight" },
          { es: "no se preocupe", en: "don't worry (polite)" },
        ],
      },
      {
        id: "calle-4",
        level: 4,
        title: "Me perdí",
        en: "Lost and on the wrong bus",
        lines: [
          { who: "Tú", you: true, es: "Disculpe, ¿este autobús va al centro?", en: "Excuse me, does this bus go downtown?" },
          { who: "Chofer", es: "No, joven, este va al norte. Tiene que tomar el 47.", en: "No, young man, this one goes north. You need to take the 47." },
          { who: "Tú", you: true, es: "Ay, creo que me perdí. ¿Dónde puedo tomar el 47?", en: "Oh, I think I got lost. Where can I catch the 47?" },
          { who: "Chofer", es: "Bájese en la próxima parada y cruce la calle.", en: "Get off at the next stop and cross the street." },
          { who: "Tú", you: true, es: "¿Y cuánto tiempo tarda en llegar al centro?", en: "And how long does it take to get downtown?" },
          { who: "Chofer", es: "Como veinte minutos, si no hay tráfico.", en: "About twenty minutes, if there's no traffic." },
        ],
        keep: [
          { es: "me perdí", en: "I got lost" },
          { es: "la parada", en: "the stop" },
          { es: "bajarse", en: "to get off" },
          { es: "tardar", en: "to take (time)" },
        ],
      },
      {
        id: "calle-5",
        level: 5,
        title: "Perdí el tren",
        en: "Missed connection: changing a ticket",
        lines: [
          { who: "Tú", you: true, es: "Buenas tardes. Perdí mi tren porque el autobús llegó tarde. ¿Puedo cambiar el boleto?", en: "Good afternoon. I missed my train because the bus arrived late. Can I change the ticket?" },
          { who: "Empleada", es: "Déjeme ver. Su boleto no es reembolsable, pero puede cambiarlo por una tarifa de cien pesos.", en: "Let me see. Your ticket isn't refundable, but you can change it for a fee of one hundred pesos." },
          { who: "Tú", you: true, es: "Está bien. ¿Cuál es el próximo tren a Querétaro?", en: "That's fine. What's the next train to Querétaro?" },
          { who: "Empleada", es: "Sale a las seis y cuarto, del andén cuatro. Llega a las ocho y media.", en: "It leaves at quarter past six, from platform four. It arrives at eight thirty." },
          { who: "Tú", you: true, es: "Perfecto. ¿Hay asientos junto a la ventana?", en: "Perfect. Are there window seats?" },
          { who: "Empleada", es: "Sí, le quedan dos. Aquí tiene su nuevo boleto. ¡Buen viaje!", en: "Yes, there are two left. Here's your new ticket. Have a good trip!" },
        ],
        keep: [
          { es: "perdí", en: "I missed / I lost" },
          { es: "el boleto", en: "the ticket" },
          { es: "reembolsable", en: "refundable" },
          { es: "el andén", en: "the platform" },
        ],
      },
    ],
  },
  {
    id: "tienda",
    emoji: "🛒",
    title: "De compras",
    en: "Shopping & the market",
    setup: "A vendor at a market stall or a shop assistant in a clothing store.",
    convos: [
      {
        id: "tienda-1",
        level: 1,
        title: "¿Cuánto es?",
        en: "How much?",
        lines: [
          { who: "Tú", you: true, es: "Hola, ¿cuánto es?", en: "Hi, how much is it?" },
          { who: "Vendedor", es: "Veinte pesos.", en: "Twenty pesos." },
          { who: "Tú", you: true, es: "Aquí tiene.", en: "Here you go." },
          { who: "Vendedor", es: "Gracias. ¡Que le vaya bien!", en: "Thanks. Have a good one!" },
        ],
        keep: [
          { es: "¿cuánto es?", en: "how much is it?" },
          { es: "aquí tiene", en: "here you go" },
        ],
      },
      {
        id: "tienda-2",
        level: 2,
        title: "En el mercado",
        en: "Buying fruit",
        lines: [
          { who: "Vendedora", es: "¿Qué le doy, güero?", en: "What can I give you, blondie?" },
          { who: "Tú", you: true, es: "Un kilo de mangos, por favor.", en: "A kilo of mangoes, please." },
          { who: "Vendedora", es: "¿Algo más? Las fresas están muy buenas hoy.", en: "Anything else? The strawberries are really good today." },
          { who: "Tú", you: true, es: "Sí, medio kilo de fresas también.", en: "Yes, half a kilo of strawberries too." },
          { who: "Vendedora", es: "Son ochenta pesos en total.", en: "That's eighty pesos in total." },
        ],
        keep: [
          { es: "un kilo / medio kilo", en: "a kilo / half a kilo" },
          { es: "en total", en: "in total" },
          { es: "güero / güera", en: "light-haired person (Mexico, friendly)" },
        ],
      },
      {
        id: "tienda-3",
        level: 3,
        title: "¿Tiene otra talla?",
        en: "Trying on clothes",
        lines: [
          { who: "Dependienta", es: "Hola, ¿le puedo ayudar en algo?", en: "Hi, can I help you with anything?" },
          { who: "Tú", you: true, es: "Sí, busco una chaqueta para la montaña.", en: "Yes, I'm looking for a jacket for the mountains." },
          { who: "Dependienta", es: "Tenemos estas. ¿Qué talla usa?", en: "We have these. What size do you wear?" },
          { who: "Tú", you: true, es: "Mediana. ¿Me la puedo probar?", en: "Medium. Can I try it on?" },
          { who: "Dependienta", es: "Claro, los probadores están al fondo.", en: "Of course, the fitting rooms are at the back." },
          { who: "Tú", you: true, es: "Me queda un poco grande. ¿Tiene una más pequeña?", en: "It's a bit big on me. Do you have a smaller one?" },
        ],
        keep: [
          { es: "la talla", en: "the size" },
          { es: "probarse", en: "to try on" },
          { es: "me queda grande", en: "it's big on me" },
          { es: "al fondo", en: "at the back" },
        ],
      },
      {
        id: "tienda-4",
        level: 4,
        title: "¿Me hace un descuento?",
        en: "Bargaining at the market",
        lines: [
          { who: "Tú", you: true, es: "¿Cuánto cuesta esta manta?", en: "How much is this blanket?" },
          { who: "Artesano", es: "Ochocientos pesos. Está hecha a mano.", en: "Eight hundred pesos. It's handmade." },
          { who: "Tú", you: true, es: "Es muy bonita, pero es un poco cara. ¿Me hace un descuento?", en: "It's very pretty, but it's a bit expensive. Can you give me a discount?" },
          { who: "Artesano", es: "Se la dejo en setecientos.", en: "I'll let you have it for seven hundred." },
          { who: "Tú", you: true, es: "¿Y si compro dos, me las deja en mil doscientos?", en: "And if I buy two, will you give them to me for twelve hundred?" },
          { who: "Artesano", es: "Bueno, está bien. Mil doscientos por las dos.", en: "Okay, fine. Twelve hundred for both." },
        ],
        keep: [
          { es: "hecho a mano", en: "handmade" },
          { es: "caro / barato", en: "expensive / cheap" },
          { es: "un descuento", en: "a discount" },
          { es: "se la dejo en…", en: "I'll let you have it for…" },
        ],
      },
      {
        id: "tienda-5",
        level: 5,
        title: "Quiero devolverlo",
        en: "Returning something broken",
        lines: [
          { who: "Tú", you: true, es: "Buenas tardes. Compré estos audífonos ayer y no funcionan bien.", en: "Good afternoon. I bought these headphones yesterday and they don't work properly." },
          { who: "Empleado", es: "Lo siento mucho. ¿Qué problema tienen?", en: "I'm very sorry. What's wrong with them?" },
          { who: "Tú", you: true, es: "Solo se escucha el lado izquierdo. Ya probé con otro teléfono.", en: "Only the left side works. I already tried with another phone." },
          { who: "Empleado", es: "¿Tiene el recibo? Se lo puedo cambiar o devolverle el dinero.", en: "Do you have the receipt? I can exchange them or refund your money." },
          { who: "Tú", you: true, es: "Sí, aquí está. Prefiero que me devuelva el dinero, por favor.", en: "Yes, here it is. I'd prefer you refund my money, please." },
          { who: "Empleado", es: "Sin problema. El reembolso tarda de tres a cinco días en su tarjeta.", en: "No problem. The refund takes three to five days on your card." },
        ],
        keep: [
          { es: "compré", en: "I bought" },
          { es: "funcionar", en: "to work (a machine)" },
          { es: "el recibo", en: "the receipt" },
          { es: "devolver el dinero", en: "to refund" },
        ],
      },
    ],
  },
  {
    id: "hotel",
    emoji: "🏨",
    title: "Hotel y alojamiento",
    en: "Hotel & Airbnb",
    setup: "A hotel receptionist or an Airbnb host.",
    convos: [
      {
        id: "hotel-1",
        level: 1,
        title: "Tengo una reserva",
        en: "Checking in",
        lines: [
          { who: "Recepcionista", es: "Buenas noches. ¿Tiene reserva?", en: "Good evening. Do you have a reservation?" },
          { who: "Tú", you: true, es: "Sí, a nombre de Campbell.", en: "Yes, under the name Campbell." },
          { who: "Recepcionista", es: "Perfecto. Habitación doce.", en: "Perfect. Room twelve." },
          { who: "Tú", you: true, es: "Gracias.", en: "Thanks." },
        ],
        keep: [
          { es: "la reserva", en: "the reservation" },
          { es: "a nombre de", en: "under the name of" },
          { es: "la habitación", en: "the room" },
        ],
      },
      {
        id: "hotel-2",
        level: 2,
        title: "El wifi y el desayuno",
        en: "Wifi and breakfast",
        lines: [
          { who: "Tú", you: true, es: "¿Cuál es la contraseña del wifi?", en: "What's the wifi password?" },
          { who: "Recepcionista", es: "Está en la tarjeta, aquí.", en: "It's on the card, here." },
          { who: "Tú", you: true, es: "¿A qué hora es el desayuno?", en: "What time is breakfast?" },
          { who: "Recepcionista", es: "De siete a diez, en el primer piso.", en: "From seven to ten, on the first floor." },
          { who: "Tú", you: true, es: "Muy bien, gracias.", en: "Great, thanks." },
        ],
        keep: [
          { es: "la contraseña", en: "the password" },
          { es: "el desayuno", en: "breakfast" },
          { es: "el piso", en: "the floor (level)" },
        ],
      },
      {
        id: "hotel-3",
        level: 3,
        title: "Llegando al Airbnb",
        en: "Meeting your host",
        lines: [
          { who: "Anfitriona", es: "¡Bienvenido! ¿Qué tal el viaje?", en: "Welcome! How was the trip?" },
          { who: "Tú", you: true, es: "Muy bien, pero estoy un poco cansado.", en: "Very good, but I'm a little tired." },
          { who: "Anfitriona", es: "Te enseño el departamento. Aquí está la cocina y allá el baño.", en: "I'll show you the apartment. Here's the kitchen and over there the bathroom." },
          { who: "Tú", you: true, es: "Qué bonito. ¿Dónde puedo dejar la basura?", en: "How nice. Where can I leave the trash?" },
          { who: "Anfitriona", es: "Abajo, junto a la puerta. Cualquier cosa, me escribes.", en: "Downstairs, next to the door. If you need anything, text me." },
        ],
        keep: [
          { es: "¿qué tal…?", en: "how was / how is…?" },
          { es: "el departamento", en: "the apartment (Latin America)" },
          { es: "la basura", en: "the trash" },
          { es: "cualquier cosa", en: "anything (you need)" },
        ],
      },
      {
        id: "hotel-4",
        level: 4,
        title: "No hay agua caliente",
        en: "Reporting a problem",
        lines: [
          { who: "Tú", you: true, es: "Hola, perdón por molestar. No hay agua caliente en la ducha.", en: "Hi, sorry to bother you. There's no hot water in the shower." },
          { who: "Recepcionista", es: "Lo siento. ¿Qué número de habitación tiene?", en: "I'm sorry. What room number do you have?" },
          { who: "Tú", you: true, es: "La doce. Y el aire acondicionado tampoco funciona.", en: "Twelve. And the air conditioning doesn't work either." },
          { who: "Recepcionista", es: "Mando a alguien ahora. Si no se puede arreglar, le cambiamos de habitación.", en: "I'll send someone now. If it can't be fixed, we'll move you to another room." },
          { who: "Tú", you: true, es: "Se lo agradezco mucho.", en: "I really appreciate it." },
        ],
        keep: [
          { es: "perdón por molestar", en: "sorry to bother you" },
          { es: "tampoco", en: "not… either" },
          { es: "arreglar", en: "to fix" },
          { es: "se lo agradezco", en: "I appreciate it" },
        ],
      },
      {
        id: "hotel-5",
        level: 5,
        title: "Una noche más",
        en: "Extending your stay and late checkout",
        lines: [
          { who: "Tú", you: true, es: "Buenos días. Me gustaría quedarme una noche más. ¿Tienen disponibilidad?", en: "Good morning. I'd like to stay one more night. Do you have availability?" },
          { who: "Recepcionista", es: "Déjeme revisar… Sí, pero tendría que cambiarse a otra habitación.", en: "Let me check… Yes, but you'd have to move to another room." },
          { who: "Tú", you: true, es: "No hay problema. ¿Sería posible dejar las maletas aquí mientras limpian la nueva?", en: "No problem. Would it be possible to leave my bags here while they clean the new one?" },
          { who: "Recepcionista", es: "Por supuesto. Se las guardamos en recepción hasta las tres.", en: "Of course. We'll keep them at reception until three." },
          { who: "Tú", you: true, es: "Perfecto. ¿Y el precio es el mismo que las otras noches?", en: "Perfect. And is the price the same as the other nights?" },
          { who: "Recepcionista", es: "Es un poco más porque es sábado, pero le aplicamos el descuento de cliente.", en: "It's a bit more because it's Saturday, but we'll apply the returning-guest discount." },
        ],
        keep: [
          { es: "me gustaría", en: "I would like" },
          { es: "la disponibilidad", en: "availability" },
          { es: "¿sería posible…?", en: "would it be possible…?" },
          { es: "las maletas", en: "the suitcases, bags" },
        ],
      },
    ],
  },
  {
    id: "escalar",
    emoji: "🧗",
    title: "En la roca",
    en: "Climbing",
    setup: "A fellow climber at a climbing gym or a crag in Spain or Latin America (El Potrero Chico, Siurana).",
    convos: [
      {
        id: "escalar-1",
        level: 1,
        title: "¿Escalamos?",
        en: "Finding a partner",
        lines: [
          { who: "Diego", es: "Hola, ¿escalas solo?", en: "Hi, are you climbing alone?" },
          { who: "Tú", you: true, es: "Sí. ¿Escalamos juntos?", en: "Yes. Shall we climb together?" },
          { who: "Diego", es: "¡Claro! Me llamo Diego.", en: "Sure! I'm Diego." },
          { who: "Tú", you: true, es: "Yo soy Espen. Encantado.", en: "I'm Espen. Nice to meet you." },
        ],
        keep: [
          { es: "escalar", en: "to climb" },
          { es: "juntos", en: "together" },
          { es: "encantado", en: "nice to meet you (said by a man)" },
        ],
      },
      {
        id: "escalar-2",
        level: 2,
        title: "¿Me aseguras?",
        en: "Belay check",
        lines: [
          { who: "Tú", you: true, es: "¿Me aseguras?", en: "Can you belay me?" },
          { who: "Diego", es: "Sí. ¿Tienes el nudo listo?", en: "Yes. Is your knot ready?" },
          { who: "Tú", you: true, es: "Sí, está listo. ¿Y tu arnés?", en: "Yes, it's ready. And your harness?" },
          { who: "Diego", es: "Todo bien. Cuando quieras.", en: "All good. Whenever you're ready." },
          { who: "Tú", you: true, es: "¡Vamos!", en: "Let's go!" },
        ],
        keep: [
          { es: "asegurar", en: "to belay" },
          { es: "el nudo", en: "the knot" },
          { es: "el arnés", en: "the harness" },
          { es: "cuando quieras", en: "whenever you want" },
        ],
      },
      {
        id: "escalar-3",
        level: 3,
        title: "En la pared",
        en: "Calls on the wall",
        lines: [
          { who: "Tú", you: true, es: "¡Tensa, por favor!", en: "Take, please!" },
          { who: "Diego", es: "¡Te tengo! ¿Estás bien?", en: "Got you! Are you okay?" },
          { who: "Tú", you: true, es: "Sí, solo estoy cansado. Este paso es muy difícil.", en: "Yes, I'm just tired. This move is really hard." },
          { who: "Diego", es: "Hay un buen agarre a la derecha, arriba.", en: "There's a good hold to the right, up high." },
          { who: "Tú", you: true, es: "¡Lo veo! Dame cuerda.", en: "I see it! Give me slack." },
          { who: "Diego", es: "¡Venga, tú puedes!", en: "Come on, you've got this!" },
        ],
        keep: [
          { es: "¡tensa!", en: "take! (pull the rope tight)" },
          { es: "dame cuerda", en: "give me slack" },
          { es: "el agarre / la presa", en: "the hold" },
          { es: "¡tú puedes!", en: "you can do it!" },
        ],
      },
      {
        id: "escalar-4",
        level: 4,
        title: "¿Qué grado es?",
        en: "Talking about routes",
        lines: [
          { who: "Diego", es: "¿Qué vías has hecho por aquí?", en: "Which routes have you done around here?" },
          { who: "Tú", you: true, es: "Ayer hice dos vías fáciles, pero hoy quiero probar algo más difícil.", en: "Yesterday I did two easy routes, but today I want to try something harder." },
          { who: "Diego", es: "¿Qué grado escalas normalmente?", en: "What grade do you usually climb?" },
          { who: "Tú", you: true, es: "En mi país escalo 5.11, que creo que es un 6c aquí.", en: "In my country I climb 5.11, which I think is a 6c here." },
          { who: "Diego", es: "Entonces tienes que probar 'La Fiesta'. Es un 6c con un techo al final.", en: "Then you have to try 'La Fiesta'. It's a 6c with a roof at the end." },
          { who: "Tú", you: true, es: "Suena genial. ¿Cuántas cintas necesito?", en: "Sounds great. How many quickdraws do I need?" },
        ],
        keep: [
          { es: "la vía", en: "the route" },
          { es: "el grado", en: "the grade" },
          { es: "hice", en: "I did (past of hacer)" },
          { es: "las cintas", en: "the quickdraws" },
        ],
      },
      {
        id: "escalar-5",
        level: 5,
        title: "Se viene la lluvia",
        en: "Changing plans: weather and safety",
        lines: [
          { who: "Diego", es: "Oye, mira esas nubes. Creo que va a llover en una hora.", en: "Hey, look at those clouds. I think it's going to rain in an hour." },
          { who: "Tú", you: true, es: "Tienes razón. ¿Hacemos una vía más o recogemos ya?", en: "You're right. Shall we do one more route or pack up now?" },
          { who: "Diego", es: "Si hacemos la corta, nos da tiempo. La roca resbala mucho cuando está mojada.", en: "If we do the short one, we have time. The rock gets really slippery when it's wet." },
          { who: "Tú", you: true, es: "Vale, pero si empieza a llover, bajo de inmediato y dejamos el material en el último seguro.", en: "Okay, but if it starts to rain, I'll lower right away and we leave the gear at the last bolt." },
          { who: "Diego", es: "Me parece bien. Y después nos tomamos una cerveza en el pueblo.", en: "Sounds good to me. And after, we'll have a beer in town." },
          { who: "Tú", you: true, es: "¡Trato hecho! Y mañana, si hace buen tiempo, volvemos temprano.", en: "Deal! And tomorrow, if the weather's good, we'll come back early." },
        ],
        keep: [
          { es: "va a llover", en: "it's going to rain" },
          { es: "tener razón", en: "to be right" },
          { es: "resbalar", en: "to be slippery, to slip" },
          { es: "el seguro / la chapa", en: "the bolt" },
          { es: "¡trato hecho!", en: "deal!" },
        ],
      },
    ],
  },
  {
    id: "salud",
    emoji: "💊",
    title: "Farmacia y médico",
    en: "Pharmacy & doctor",
    setup: "A pharmacist or doctor at a clinic in a Latin American city.",
    convos: [
      {
        id: "salud-1",
        level: 1,
        title: "Me duele la cabeza",
        en: "A headache",
        lines: [
          { who: "Farmacéutica", es: "Hola, ¿qué necesita?", en: "Hi, what do you need?" },
          { who: "Tú", you: true, es: "Me duele la cabeza.", en: "I have a headache. (My head hurts.)" },
          { who: "Farmacéutica", es: "Tome esto. Una pastilla cada ocho horas.", en: "Take this. One pill every eight hours." },
          { who: "Tú", you: true, es: "Gracias.", en: "Thanks." },
        ],
        keep: [
          { es: "me duele…", en: "my … hurts" },
          { es: "la pastilla", en: "the pill" },
          { es: "cada ocho horas", en: "every eight hours" },
        ],
      },
      {
        id: "salud-2",
        level: 2,
        title: "Protector solar",
        en: "Buying sunscreen and bandages",
        lines: [
          { who: "Tú", you: true, es: "Buenas, ¿tienen protector solar?", en: "Hi, do you have sunscreen?" },
          { who: "Farmacéutico", es: "Sí, ¿de qué factor?", en: "Yes, what SPF?" },
          { who: "Tú", you: true, es: "Cincuenta. Y también necesito curitas.", en: "Fifty. And I also need band-aids." },
          { who: "Farmacéutico", es: "Aquí tiene. ¿Algo más?", en: "Here you go. Anything else?" },
          { who: "Tú", you: true, es: "No, eso es todo.", en: "No, that's all." },
        ],
        keep: [
          { es: "el protector solar", en: "sunscreen" },
          { es: "las curitas", en: "band-aids" },
          { es: "eso es todo", en: "that's all" },
        ],
      },
      {
        id: "salud-3",
        level: 3,
        title: "Me siento mal",
        en: "Describing symptoms",
        lines: [
          { who: "Doctora", es: "Buenos días. ¿Qué le pasa?", en: "Good morning. What's wrong?" },
          { who: "Tú", you: true, es: "Me siento mal. Tengo fiebre y me duele el estómago.", en: "I feel sick. I have a fever and my stomach hurts." },
          { who: "Doctora", es: "¿Desde cuándo?", en: "Since when?" },
          { who: "Tú", you: true, es: "Desde ayer por la noche.", en: "Since last night." },
          { who: "Doctora", es: "¿Es alérgico a algún medicamento?", en: "Are you allergic to any medicine?" },
          { who: "Tú", you: true, es: "No, a ninguno.", en: "No, none." },
        ],
        keep: [
          { es: "me siento mal", en: "I feel sick" },
          { es: "la fiebre", en: "fever" },
          { es: "¿desde cuándo?", en: "since when?" },
          { es: "alérgico", en: "allergic" },
        ],
      },
      {
        id: "salud-4",
        level: 4,
        title: "Me torcí el tobillo",
        en: "An injury",
        lines: [
          { who: "Doctor", es: "¿Qué le pasó?", en: "What happened to you?" },
          { who: "Tú", you: true, es: "Me caí escalando y me torcí el tobillo.", en: "I fell while climbing and twisted my ankle." },
          { who: "Doctor", es: "A ver… Está muy hinchado. ¿Puede caminar?", en: "Let's see… It's very swollen. Can you walk?" },
          { who: "Tú", you: true, es: "Un poco, pero me duele mucho cuando lo apoyo.", en: "A little, but it hurts a lot when I put weight on it." },
          { who: "Doctor", es: "Vamos a hacer una radiografía para ver si está roto.", en: "We're going to do an X-ray to see if it's broken." },
          { who: "Tú", you: true, es: "De acuerdo. ¿Cuánto tiempo va a tardar?", en: "Okay. How long is it going to take?" },
        ],
        keep: [
          { es: "me caí", en: "I fell" },
          { es: "torcerse", en: "to twist (a joint)" },
          { es: "hinchado", en: "swollen" },
          { es: "roto", en: "broken" },
        ],
      },
      {
        id: "salud-5",
        level: 5,
        title: "El seguro de viaje",
        en: "Insurance and follow-up",
        lines: [
          { who: "Recepcionista", es: "La consulta y la radiografía son mil quinientos pesos. ¿Cómo va a pagar?", en: "The visit and the X-ray are fifteen hundred pesos. How are you going to pay?" },
          { who: "Tú", you: true, es: "Tengo seguro de viaje. ¿Me puede dar una factura con el diagnóstico para enviarla?", en: "I have travel insurance. Can you give me an invoice with the diagnosis so I can send it in?" },
          { who: "Recepcionista", es: "Claro. Necesito su nombre completo y su pasaporte.", en: "Of course. I need your full name and your passport." },
          { who: "Tú", you: true, es: "Aquí tiene. El doctor me dijo que vuelva en una semana. ¿Puedo hacer la cita ahora?", en: "Here you go. The doctor told me to come back in a week. Can I make the appointment now?" },
          { who: "Recepcionista", es: "Sí, ¿le queda bien el próximo martes a las diez?", en: "Yes, does next Tuesday at ten work for you?" },
          { who: "Tú", you: true, es: "Mejor por la tarde, si es posible. Por la mañana tengo reuniones.", en: "Afternoon would be better, if possible. In the morning I have meetings." },
        ],
        keep: [
          { es: "el seguro", en: "insurance" },
          { es: "la factura", en: "the invoice" },
          { es: "la cita", en: "the appointment" },
          { es: "me dijo que…", en: "he told me that…" },
        ],
      },
    ],
  },
  {
    id: "trabajo",
    emoji: "💼",
    title: "En el trabajo",
    en: "At work",
    setup: "A Spanish-speaking colleague or client on a video call. The learner works in operations and automation at a tech company.",
    convos: [
      {
        id: "trabajo-1",
        level: 1,
        title: "¿Me escuchas?",
        en: "Starting a video call",
        lines: [
          { who: "Carla", es: "Hola, ¿me escuchas?", en: "Hi, can you hear me?" },
          { who: "Tú", you: true, es: "Sí, te escucho bien. ¿Y tú a mí?", en: "Yes, I hear you fine. And you, me?" },
          { who: "Carla", es: "Perfecto. ¿Empezamos?", en: "Perfect. Shall we start?" },
          { who: "Tú", you: true, es: "Sí, empezamos.", en: "Yes, let's start." },
        ],
        keep: [
          { es: "¿me escuchas?", en: "can you hear me?" },
          { es: "¿empezamos?", en: "shall we start?" },
        ],
      },
      {
        id: "trabajo-2",
        level: 2,
        title: "Un minuto, por favor",
        en: "Small call problems",
        lines: [
          { who: "Carla", es: "Perdón, se te congeló la pantalla.", en: "Sorry, your screen froze." },
          { who: "Tú", you: true, es: "Lo siento, mi internet está lento hoy.", en: "Sorry, my internet is slow today." },
          { who: "Carla", es: "No pasa nada. ¿Puedes compartir tu pantalla?", en: "No worries. Can you share your screen?" },
          { who: "Tú", you: true, es: "Un minuto, por favor… ¿La ves ahora?", en: "One minute, please… Can you see it now?" },
          { who: "Carla", es: "Sí, ya la veo.", en: "Yes, I can see it now." },
        ],
        keep: [
          { es: "la pantalla", en: "the screen" },
          { es: "compartir", en: "to share" },
          { es: "lento", en: "slow" },
          { es: "ya", en: "now, already" },
        ],
      },
      {
        id: "trabajo-3",
        level: 3,
        title: "¿En qué estás trabajando?",
        en: "Explaining what you do",
        lines: [
          { who: "Carla", es: "Cuéntame, ¿en qué estás trabajando esta semana?", en: "Tell me, what are you working on this week?" },
          { who: "Tú", you: true, es: "Estoy automatizando el proceso de los leads nuevos.", en: "I'm automating the process for new leads." },
          { who: "Carla", es: "¿Y qué hace la automatización exactamente?", en: "And what does the automation do exactly?" },
          { who: "Tú", you: true, es: "Recibe el lead, busca los datos de la empresa y lo asigna al vendedor correcto.", en: "It receives the lead, looks up the company's data and assigns it to the right salesperson." },
          { who: "Carla", es: "¡Qué útil! Eso nos ahorra mucho tiempo.", en: "How useful! That saves us a lot of time." },
        ],
        keep: [
          { es: "cuéntame", en: "tell me" },
          { es: "los datos", en: "the data" },
          { es: "asignar", en: "to assign" },
          { es: "ahorrar tiempo", en: "to save time" },
        ],
      },
      {
        id: "trabajo-4",
        level: 4,
        title: "Hay un retraso",
        en: "Delivering bad news",
        lines: [
          { who: "Carla", es: "¿Cómo va el proyecto? ¿Lo tenemos listo para el viernes?", en: "How's the project going? Will we have it ready by Friday?" },
          { who: "Tú", you: true, es: "Va bien, pero hay un retraso. Nos falta acceso a una herramienta.", en: "It's going well, but there's a delay. We're missing access to a tool." },
          { who: "Carla", es: "Ah, ¿y cuándo crees que lo podemos terminar?", en: "Ah, and when do you think we can finish it?" },
          { who: "Tú", you: true, es: "Si nos dan el acceso mañana, el martes que viene.", en: "If they give us access tomorrow, next Tuesday." },
          { who: "Carla", es: "Vale. Yo hablo con el equipo de IT hoy mismo.", en: "Okay. I'll talk to the IT team today." },
          { who: "Tú", you: true, es: "Perfecto, gracias. Te mando un resumen por correo.", en: "Perfect, thanks. I'll send you a summary by email." },
        ],
        keep: [
          { es: "un retraso", en: "a delay" },
          { es: "nos falta…", en: "we're missing…" },
          { es: "la herramienta", en: "the tool" },
          { es: "el martes que viene", en: "next Tuesday" },
        ],
      },
      {
        id: "trabajo-5",
        level: 5,
        title: "Mi propuesta",
        en: "Pitching an idea",
        lines: [
          { who: "Carla", es: "Dijiste que tenías una propuesta para el equipo de ventas.", en: "You said you had a proposal for the sales team." },
          { who: "Tú", you: true, es: "Sí. He visto que los vendedores pierden dos horas al día actualizando el CRM a mano.", en: "Yes. I've seen that the salespeople lose two hours a day updating the CRM by hand." },
          { who: "Carla", es: "Es verdad, se quejan mucho de eso. ¿Qué propones?", en: "That's true, they complain about it a lot. What do you propose?" },
          { who: "Tú", you: true, es: "Propongo que las notas de cada llamada se resuman y se guarden en el CRM automáticamente.", en: "I propose that the notes from each call be summarized and saved in the CRM automatically." },
          { who: "Carla", es: "Me gusta. ¿Cuánto costaría y cuánto tiempo necesitarías?", en: "I like it. How much would it cost and how much time would you need?" },
          { who: "Tú", you: true, es: "Con dos semanas podría hacer una prueba con tres vendedores y medir los resultados.", en: "With two weeks I could run a pilot with three salespeople and measure the results." },
        ],
        keep: [
          { es: "la propuesta", en: "the proposal" },
          { es: "he visto que", en: "I've seen that" },
          { es: "a mano", en: "by hand" },
          { es: "una prueba", en: "a test, a pilot" },
          { es: "medir", en: "to measure" },
        ],
      },
    ],
  },
];

export const SCENARIO_BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));
export const CONVO_BY_ID = new Map(SCENARIOS.flatMap((s) => s.convos.map((c) => [c.id, { scenario: s, convo: c }] as const)));
