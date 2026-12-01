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
import d15 from "@/content/norsk/days/day-15.json";
import d16 from "@/content/norsk/days/day-16.json";
import d17 from "@/content/norsk/days/day-17.json";
import d18 from "@/content/norsk/days/day-18.json";
import d19 from "@/content/norsk/days/day-19.json";
import d20 from "@/content/norsk/days/day-20.json";
import d21 from "@/content/norsk/days/day-21.json";
import * as D from "./days";

export const DAYS: D.Day[] = ([d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14, d15, d16, d17, d18, d19, d20, d21] as unknown as D.Day[]).slice().sort((a, b) => a.day - b.day);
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
