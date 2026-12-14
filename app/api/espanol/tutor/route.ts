import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { CONVO_BY_ID, LEVEL_NAME } from "@/components/espanol/content";
import { MAX_CHARS, MAX_TURNS, type TutorTurn } from "@/components/espanol/tutor-shared";

export const runtime = "nodejs";

/*
 * The Spanish conversation tutor. One POST = one tutor turn, role-playing one conversation from
 * the course. Locked behind a passcode because every call is billed to ANTHROPIC_API_KEY.
 * Uses ESPANOL_TUTOR_PASSCODE, or the Norwegian tutor's NORSK_TUTOR_PASSCODE if that isn't set.
 */

const MODEL = "claude-opus-5-5";

const RequestSchema = z.object({
  convo: z.string().max(40),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(MAX_TURNS * 2),
});

const TurnSchema = z.object({
  reply: z.string().describe("Your next line in the conversation, in Spanish."),
  reply_en: z.string().describe("A natural English translation of `reply`."),
  corrections: z
    .array(
      z.object({
        you_said: z.string().describe("The learner's words that were wrong, quoted exactly."),
        better: z.string().describe("The corrected Spanish."),
        why: z.string().describe("One short, plain English sentence explaining why."),
      }),
    )
    .describe("Corrections for the learner's LAST message only. Empty if it was fine."),
  suggestion: z.string().nullable().describe("Only when the learner seems stuck: one short Spanish sentence they could say next. Otherwise null."),
  suggestion_en: z.string().nullable().describe("English translation of `suggestion`, or null."),
});

function systemPrompt(convoId: string): string | null {
  const hit = CONVO_BY_ID.get(convoId);
  if (!hit) return null;
  const { scenario, convo } = hit;
  const other = convo.lines.find((l) => !l.you)?.who ?? "the other person";
  return `You are a warm, patient Spanish tutor role-playing a conversation with an American beginner. Stay in character, but your real job is teaching.

The scene: ${scenario.setup}
This conversation: "${convo.en}". You play ${other}. Difficulty: level ${convo.level} of 5 (${LEVEL_NAME[convo.level]}).
The learner just studied this model dialogue, so steer toward the same situation, then vary it a little:
${convo.lines.map((l) => `${l.you ? "Learner" : other}: ${l.es}`).join("\n")}

How to reply:
- Natural Latin American Spanish (use "ustedes", never "vosotros"). Keep turns short: one or two sentences.
- Match the level. At levels 1-2 use only the present tense and very common words. At 3-4 you may add simple past and "ir a + infinitive". At 5, speak naturally.
- End most turns with a question so the learner has to answer.
- Recast mistakes: use the correct form naturally in your own reply without lecturing.

Corrections (the \`corrections\` field):
- Judge only the learner's most recent message. Real errors only: verb form, gender/agreement, word order, wrong word, ser vs estar. At most two, most important first.
- Ignore missing accents, missing ¿ ¡, capitals and punctuation. Never "correct" something that is already fine.

If the learner writes in English or is clearly stuck, simplify, and put one short sentence they could say in \`suggestion\`. If they ask what a word means, answer briefly and carry on.`;
}

function passcodeOk(given: string | null): boolean {
  const want = process.env.ESPANOL_TUTOR_PASSCODE || process.env.NORSK_TUTOR_PASSCODE || "";
  if (!given || !want) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY || !(process.env.ESPANOL_TUTOR_PASSCODE || process.env.NORSK_TUTOR_PASSCODE)) {
    return json({ error: "not_configured" }, 503);
  }
  if (!passcodeOk(req.headers.get("x-tutor-passcode"))) return json({ error: "bad_passcode" }, 401);

  let body: z.infer<typeof RequestSchema>;
  try {
    body = RequestSchema.parse(await req.json());
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const system = systemPrompt(body.convo);
  if (!system) return json({ error: "bad_request" }, 400);
  if (body.messages[0].role !== "user" || body.messages.at(-1)!.role !== "user") return json({ error: "bad_request" }, 400);
  if (body.messages.some((m) => m.role === "user" && m.content.length > MAX_CHARS)) return json({ error: "too_long" }, 400);

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: body.messages,
      output_config: { format: betaZodOutputFormat(TurnSchema), effort: "low" },
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "no_reply" }, 502);
    const turn: TutorTurn = response.parsed_output;
    return json(turn);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: "busy" }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "not_configured" }, 503);
    console.error("espanol tutor:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return json({ error: "upstream" }, 502);
  }
}
