/*
 * The grammar content (JSON in content/norsk) and the learner's per-rule progress in this browser.
 * Add a rule: add it to rules.json and add content/norsk/drills/<rule-id>.json, then import it here.
 */
import rulesJson from "@/content/norsk/rules.json";
import pronouns from "@/content/norsk/drills/pron-subj-obj.json";
import v2 from "@/content/norsk/drills/v2.json";
import ikke from "@/content/norsk/drills/ikke.json";
import adjAgree from "@/content/norsk/drills/adj-agree.json";
import doubleDef from "@/content/norsk/drills/double-def.json";
import adjAdv from "@/content/norsk/drills/adj-vs-adv.json";
import nounForms from "@/content/norsk/drills/noun-forms.json";
import prepPlace from "@/content/norsk/drills/prep-place.json";
import * as R from "./rules";

export const RULES: R.Rule[] = (rulesJson.rules as unknown as R.Rule[]).slice().sort((a, b) => a.tier - b.tier || a.order - b.order);
export const DRILLS: R.Drill[] = ([pronouns, v2, ikke, adjAgree, doubleDef, adjAdv, nounForms, prepPlace] as unknown as R.Drill[][]).flat();
export const RULE_IDS = RULES.map((r) => r.id) as [string, ...string[]];
export const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

export function loadRuleProgress(): R.RuleProgress {
  try {
    return R.parseRules(localStorage.getItem(R.RULE_STORE));
  } catch {
    return R.emptyRules();
  }
}
export function saveRuleProgress(p: R.RuleProgress) {
  try {
    localStorage.setItem(R.RULE_STORE, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}
/** Called when the conversation tutor corrects a mistake tagged with a rule, or a daily lesson drill tagged with a rule is missed. */
export function noteTutorMiss(ruleId: string) {
  if (!RULE_BY_ID.has(ruleId)) return;
  saveRuleProgress(R.recordTutorMiss(loadRuleProgress(), ruleId, Date.now()));
}
