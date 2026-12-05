/*
 * Jobbintervju · job-interview prep. Six lessons in the daily-lesson format (content/norsk/interview/iv-NN.json),
 * outside the course: finishing one never moves the course on. Plus a guide (tips, common questions, phrases).
 * Progress lives in its own store.
 */
import iv1 from "@/content/norsk/interview/iv-01.json";
import iv2 from "@/content/norsk/interview/iv-02.json";
import iv3 from "@/content/norsk/interview/iv-03.json";
import iv4 from "@/content/norsk/interview/iv-04.json";
import iv5 from "@/content/norsk/interview/iv-05.json";
import iv6 from "@/content/norsk/interview/iv-06.json";
import guide from "@/content/norsk/interview/guide.json";
import type { Day } from "./days";

export const INTERVIEW: Day[] = ([iv1, iv2, iv3, iv4, iv5, iv6] as unknown as Day[]).slice().sort((a, b) => a.day - b.day);
export const INTERVIEW_BY_ID = new Map(INTERVIEW.map((d) => [d.id, d]));
/** The last lesson's talk is the full mock interview. */
export const MOCK = INTERVIEW[INTERVIEW.length - 1];

export type Guide = {
  tips: { title: string; en: string }[];
  questions: { no: string; en: string }[];
  phrases: { group: string; no: string; en: string }[];
};
export const GUIDE = guide as Guide;

export const INTERVIEW_STORE = "norsk:interview";
export type InterviewProgress = { completed: Record<string, string> };

export function parseInterview(raw: string | null): InterviewProgress {
  try {
    const v = JSON.parse(raw ?? "{}");
    const c = v && typeof v.completed === "object" && v.completed ? v.completed : {};
    return { completed: Object.fromEntries(Object.entries(c).filter(([k, t]) => INTERVIEW_BY_ID.has(k) && typeof t === "string")) as Record<string, string> };
  } catch {
    return { completed: {} };
  }
}

/** Mark a lesson done (the first date is kept). */
export function completeInterview(p: InterviewProgress, id: string, at: number): InterviewProgress {
  if (!INTERVIEW_BY_ID.has(id) || p.completed[id]) return p;
  return { completed: { ...p.completed, [id]: new Date(at).toISOString() } };
}

export function loadInterview(): InterviewProgress {
  try {
    return parseInterview(localStorage.getItem(INTERVIEW_STORE));
  } catch {
    return { completed: {} };
  }
}
export function saveInterview(p: InterviewProgress) {
  try {
    localStorage.setItem(INTERVIEW_STORE, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
