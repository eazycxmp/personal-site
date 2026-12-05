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
import d22 from "@/content/norsk/days/day-22.json";
import d23 from "@/content/norsk/days/day-23.json";
import d24 from "@/content/norsk/days/day-24.json";
import d25 from "@/content/norsk/days/day-25.json";
import d26 from "@/content/norsk/days/day-26.json";
import d27 from "@/content/norsk/days/day-27.json";
import d28 from "@/content/norsk/days/day-28.json";
import d29 from "@/content/norsk/days/day-29.json";
import d30 from "@/content/norsk/days/day-30.json";
import d31 from "@/content/norsk/days/day-31.json";
import d32 from "@/content/norsk/days/day-32.json";
import d33 from "@/content/norsk/days/day-33.json";
import d34 from "@/content/norsk/days/day-34.json";
import d35 from "@/content/norsk/days/day-35.json";
import d36 from "@/content/norsk/days/day-36.json";
import d37 from "@/content/norsk/days/day-37.json";
import d38 from "@/content/norsk/days/day-38.json";
import d39 from "@/content/norsk/days/day-39.json";
import d40 from "@/content/norsk/days/day-40.json";
import d41 from "@/content/norsk/days/day-41.json";
import d42 from "@/content/norsk/days/day-42.json";
import d43 from "@/content/norsk/days/day-43.json";
import d44 from "@/content/norsk/days/day-44.json";
import d45 from "@/content/norsk/days/day-45.json";
import d46 from "@/content/norsk/days/day-46.json";
import d47 from "@/content/norsk/days/day-47.json";
import d48 from "@/content/norsk/days/day-48.json";
import d49 from "@/content/norsk/days/day-49.json";
import d50 from "@/content/norsk/days/day-50.json";
import d51 from "@/content/norsk/days/day-51.json";
import d52 from "@/content/norsk/days/day-52.json";
import d53 from "@/content/norsk/days/day-53.json";
import d54 from "@/content/norsk/days/day-54.json";
import d55 from "@/content/norsk/days/day-55.json";
import d56 from "@/content/norsk/days/day-56.json";
import * as D from "./days";

export const DAYS: D.Day[] = ([d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14, d15, d16, d17, d18, d19, d20, d21, d22, d23, d24, d25, d26, d27, d28, d29, d30, d31, d32, d33, d34, d35, d36, d37, d38, d39, d40, d41, d42, d43, d44, d45, d46, d47, d48, d49, d50, d51, d52, d53, d54, d55, d56] as unknown as D.Day[]).slice().sort((a, b) => a.day - b.day);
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
