import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { RULES, RULE_IDS } from "@/components/norsk/rule-data";
import { DAY_BY_ID } from "@/components/norsk/day-data";
import { INTERVIEW_BY_ID } from "@/components/norsk/interview";
import { dayScenario } from "@/components/norsk/days";
import { CATEGORY_LABEL, ERROR_CATEGORIES, MAX_CHARS, MAX_TURNS, SCENARIO_BY_ID, type Scenario, type TutorTurn } from "@/components/norsk/tutor-shared";

export const runtime = "nodejs";

/*
 * The Norwegian conversation tutor. One POST = one tutor turn.
 *
 * Locked behind a passcode (NORSK_TUTOR_PASSCODE) because the site is public and every call is billed
 * to ANTHROPIC_API_KEY. Without both env vars the route answers 503 and the UI says it isn't set up.
 */

const MODEL = "claude-opus-5-5";

const RequestSchema = z.object({
  scenario: z.string().max(40),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(MAX_TURNS * 2),
  /** Mistake categories the learner has made most this session, most frequent first. */
  weakSpots: z.array(z.enum(ERROR_CATEGORIES)).max(5).default([]),
  /** Highest course stage the learner has reached (1 = grammar … 9 = Bergen test). */
  stage: z.number().int().min(1).max(9).default(1),
  /** Conversation game: only for a daily lesson's role-play. The missions come from the day file, never from the client. */
  game: z.boolean().default(false),
});

const TurnSchema = z.object({
  reply: z.string().describe("Your next line in the conversation, in Norwegian Bokmål."),
  reply_en: z.string().describe("A natural English translation of `reply`."),
  corrections: z
    .array(
      z.object({
        you_said: z.string().describe("The learner's words that were wrong, quoted exactly."),
        better: z.string().describe("The corrected Norwegian."),
        why: z.string().describe("One short sentence in English explaining the rule."),
        category: z.enum(ERROR_CATEGORIES),
        rule_id: z.enum([...RULE_IDS, "none"]).describe("The grammar rule this mistake breaks, from the rule list in the instructions, or \"none\" if it fits none of them."),
      }),
    )
    .describe("Corrections for the learner's LAST message only. Empty if it was correct."),
  suggestion: z
    .string()
    .nullable()
    .describe("Only when the learner seems stuck or confused: a short Norwegian sentence they could say next. Otherwise null."),
  suggestion_en: z.string().nullable().describe("English translation of `suggestion`, or null."),
  goals_met: z
    .array(z.number().int().min(1).max(10))
    .describe("Only in the conversation game: the numbers of the missions the learner accomplished in their LAST message. Empty otherwise."),
});

const STAGE_NAME = ["", "grammar basics", "verb conjugations", "sentence structure", "common sayings", "everyday conversation", "complex conversation and slang", "business conversation", "Northern Norwegian dialect", "Bergen test preparation"];

/** Extra instructions for the conversation game: the day's missions, numbered. */
function gamePrompt(goals: string[] | null): string {
  if (!goals) return "";
  return `CONVERSATION GAME. The learner is playing a game: they score points for each sentence and must complete these missions during the conversation:
${goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}
After each learner message, set \`goals_met\` to the numbers of the missions they accomplished in THAT message, in understandable Norwegian (small mistakes are fine; English is not). Only count a mission once it's really done. Don't list missions they did in earlier messages. Steer the conversation naturally so the remaining missions come up, but never read the missions out or tell them which one to do. Correct as usual in \`corrections\`.

`;
}

function systemPrompt(scenarioSetup: string, opener: string, stage: number, weakSpots: string[], maxCorrections: number): string {
  return `You are a warm, patient Norwegian tutor having a spoken conversation with an American learner who wants to speak fluently with their Norwegian family. You play a role in a scenario (below) and stay in character, but your real job is teaching.

About the learner:
- They speak basic, English-influenced Norwegian ("American Norwegian").
- They struggle most with building sentences and grammar (especially the verb-second rule and where 'ikke' goes), with more complex vocabulary, and with going beyond basic conversation.
- They have reached the "${STAGE_NAME[stage]}" stage of their course.${
    weakSpots.length ? `\n- Their most frequent mistakes so far this session: ${weakSpots.map((c) => CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL]).join("; ")}. Watch for these especially, and create chances to practise them.` : ""
  }

How to reply:
- Write in natural, current Norwegian Bokmål (Oslo norm), as people actually speak. Keep turns short: one to three sentences, like real conversation.
- Pitch your language slightly above the learner's level. If their message is simple, keep yours simple; if they handle it well, use a richer word or a longer sentence now and then.
- End most turns with a question or prompt that makes them produce a full sentence, not just "ja" or "nei". Push them gently past basic conversation: ask why, ask for details, ask for opinions.
- Correct by recasting: when the learner makes a mistake, naturally use the correct form in your own reply, without breaking the conversation to lecture.

Corrections (the \`corrections\` field):
- Judge only the learner's most recent message.
- List real errors only: grammar, word order, word choice, or clearly unnatural phrasing a native speaker would notice. Never "correct" something that is already correct Norwegian. Ignore missing capital letters and punctuation, and ignore æ/ø/å typed as ae/o/aa.
- At most ${maxCorrections === 2 ? "two" : maxCorrections} corrections per turn, most important first. Word order and 'ikke' placement come before everything else.
- \`you_said\` quotes their words exactly; \`better\` is the fix; \`why\` is one plain English sentence a non-linguist understands.
- Tag each correction with \`rule_id\`: the rule it breaks, from this list, or "none". The learner's app sends tagged mistakes back to that rule's drills, so tag precisely, and only when the rule really is the cause:
${RULES.map((r) => `  - ${r.id}: ${r.en}. ${r.decide}`).join("\n")}
- Watch for place-preposition mistakes and tag them prep-place: "på mormors hus" or "til mormor" when the person is already there (→ hos mormor); "hjem" vs "hjemme" mixed up; "i jobb" / "til jobb" (→ på jobb); "på Oslo" (→ i Oslo). Recast naturally, e.g. "Å, du var hos mormor! Hva gjorde dere?"

When the learner is stuck:
- If they write in English, say they don't understand ("hæ?", "jeg skjønner ikke"), or their message is very confused, slow down. Simplify your Norwegian, and in \`suggestion\` give them one short sentence they could say next. You may add a brief English explanation in parentheses at the end of \`reply\` when it truly helps.
- If they ask what a word means or how to say something, answer the question briefly, then continue the conversation.

The scenario:
${scenarioSetup}
You opened the conversation with: "${opener}"`;
}

function passcodeOk(given: string | null): boolean {
  const want = process.env.NORSK_TUTOR_PASSCODE ?? "";
  if (!given || !want) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY || !process.env.NORSK_TUTOR_PASSCODE) {
    return json({ error: "not_configured" }, 503);
  }
  if (!passcodeOk(req.headers.get("x-tutor-passcode"))) {
    return json({ error: "bad_passcode" }, 401);
  }

  let body: z.infer<typeof RequestSchema>;
  try {
    body = RequestSchema.parse(await req.json());
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  // A daily lesson's role-play is built here from the day file, so only known days are accepted.
  const day = DAY_BY_ID.get(body.scenario) ?? INTERVIEW_BY_ID.get(body.scenario);
  const scenario: Scenario | undefined = SCENARIO_BY_ID.get(body.scenario) ?? (day ? dayScenario(day) : undefined);
  if (!scenario) return json({ error: "bad_request" }, 400);
  if (body.messages[0].role !== "user" || body.messages.at(-1)!.role !== "user") return json({ error: "bad_request" }, 400);
  const maxChars = scenario.maxChars ?? MAX_CHARS;
  if (body.messages.some((m) => m.role === "user" && m.content.length > maxChars)) return json({ error: "too_long" }, 400);

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      // If the model declines a turn, the API retries it on a fallback model instead of failing.
      fallbacks: "default",
      system: gamePrompt(body.game && day ? day.talk.goals : null) + systemPrompt(scenario.setup, scenario.opener, body.stage, body.weakSpots, scenario.maxCorrections ?? 2),
      messages: body.messages,
      output_config: { format: betaZodOutputFormat(TurnSchema), effort: "medium" },
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return json({ error: "no_reply" }, 502);
    }
    const turn: TutorTurn = response.parsed_output;
    return json(turn);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: "busy" }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "not_configured" }, 503);
    if (err instanceof Anthropic.APIError) {
      console.error("norsk tutor: API error", err.status, err.message);
      return json({ error: "upstream" }, 502);
    }
    console.error("norsk tutor:", err);
    return json({ error: "upstream" }, 502);
  }
}
