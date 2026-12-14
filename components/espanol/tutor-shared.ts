/* Shared by the Spanish tutor route and its chat UI. No server-only imports. */

export const MAX_TURNS = 16;
export const MAX_CHARS = 400;

export type Correction = { you_said: string; better: string; why: string };

/** One tutor turn, as the API returns it. */
export type TutorTurn = {
  reply: string;
  reply_en: string;
  corrections: Correction[];
  suggestion: string | null;
  suggestion_en: string | null;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };
