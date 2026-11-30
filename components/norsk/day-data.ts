/*
 * The daily lessons (content/norsk/days/day-NN.json) and the learner's day progress in this browser.
 * Add a day: write content/norsk/days/day-NN.json (it must pass validateDay) and import it here.
 */
import d1 from "@/content/norsk/days/day-01.json";
import d2 from "@/content/norsk/days/day-02.json";
import d3 from "@/content/norsk/days/day-03.json";
import d4 from "@/content/norsk/days/day-04.json";
import d5 from "@/content/norsk/days/day-05.json";
import d6 from "@/content/norsk/days/day-06.json";
import d7 from "@/content/norsk/days/day-07.json";
import d8 from "@/content/norsk/days/day-08.json";
import d9 from "@/content/norsk/days/day-09.json";
import d10 from "@/content/norsk/days/day-10.json";
import d11 from "@/content/norsk/days/day-11.json";
import d12 from "@/content/norsk/days/day-12.json";
import d13 from "@/content/norsk/days/day-13.json";
import d14 from "@/content/norsk/days/day-14.json";
import * as D from "./days";

export const DAYS: D.Day[] = ([d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14] as unknown as D.Day[]).slice().sort((a, b) => a.day - b.day);
export const DAY_BY_ID = new Map(DAYS.map((d) => [d.id, d]));

export function loadDayProgress(): D.DayProgress {
  try {
    return D.parseDays(localStorage.getItem(D.DAY_STORE), DAYS[0].id);
  } catch {
    return D.parseDays(null, DAYS[0].id);
  }
}
export function saveDayProgress(p: D.DayProgress) {
  try {
    localStorage.setItem(D.DAY_STORE, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}
