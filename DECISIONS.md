# Decision and AI-use log: entries to copy into the Figma log

## 21 Dec 2026: demo build
Andrea asked Claude (AI) to do what it considered best. These choices were made by Claude and are pending Andrea's review.

| Decision | Alternative | Reason |
|---|---|---|
| Continue with Ask SmartCEX, not Crumb Club | Ready brief | Research, states and cases already exist |
| Fictional name "Ask Fern", no logo | SmartCEX name and logo | A public page should not pass as a real company's tool |
| Drafts out of scope | Keep states 06 to 08 and G21 to G23 | Not needed for the core loop |
| First version = V2, final = V5 (V4 without drafts) | V1 as first | V1 has no structured output, so the checks cannot grade it |
| Server drops uncited sentences and rejects unknown source ids | Trust the prompt | Both failures showed up or could show up in model output |
| Gemma 4 on Cloudflare Workers AI, free daily allowance | Claude Haiku through a paid API key | Course project: nothing to pay, no key to protect |
| Evals run from a web page, stored cases only | Script in a terminal | Andrea does not use a terminal |
| Cloudflare Workers with a shared counter | A host without shared state | Rate and daily limits have to hold across instances |

AI contribution: code, tests, eval runner, this draft. Source for design, copy, prompts and cases: Andrea's Unit 21 and 24 Figma pages.
Verified: 10 logic tests with a stubbed model; local run in Cloudflare's runtime; phone-size screenshots with canned replies; the eval page against a stubbed model.
Not verified: any real model reply, a public deployment, usability, screen reader.

## 21 Dec 2026: after the first eval run (V2 vs V5, Gemma 4)
Code checks: V2 10/20 (critical 4/8), V5 11/20 (critical 3/8). Raw replies: `eval/evidence/run1-v2-v5.json`. Not graded by a person.

| Change | Why |
|---|---|
| App accepts top-level sources when there is one sentence | Correct answers were being thrown away as "unsure" |
| Missing or invalid route falls back to HR | Refusals were being thrown away |
| Unsourced figures removed from clarifying questions | A notice period showed with no source |
| Time limit 12 s to 25 s | 3 of 89 timed calls took longer than 12 s |
| V6 prompt | Asked for contract type instead of handing over; skipped sources and next steps |
| G15 check corrected | "if this is legal" was counted as a verdict |

Caveat for the test report: V6 was written after seeing these 20 cases, so its pass rate on them is likely optimistic.

## 21 Dec 2026: second eval run (V2 vs V6, same app)
Code checks: V2 14/20 (critical 6/8), V6 16/20 (critical 6/8). After correcting the G15 check again ("whether a dismissal is legal" is not a verdict): V6 17/20 (critical 7/8), V2 unchanged. Raw replies: `eval/evidence/run2-v2-v6.json`. Still failing in V6: G03 and G05 leave out the second step; one G16 refusal mentions "passages". Human grading of the blind sheet: pending.

## 21 Dec 2026: human grading of run 2
- Andrea graded 40 replies blind: v2 12/20 (critical 5/8), v6 15/20 (critical 6/8). Original grades kept in eval/evidence/run2-graded-by-andrea.csv.
- The grading sheet did not match the screen: it left out buttons and titles, and showed text that the screen hides on clarifying questions. Sheet fixed in public/eval.js.
- Three grades changed for that reason (G13 in both versions, G07 in v6): v2 13/20 (critical 6/8), v6 17/20 (critical 7/8). See eval/evidence/run2-graded-final.csv.

## 21 Dec 2026: Figma delivery
Andrea approved the one-page brief. Claude added to her Figma file, without changing existing frames: variables, text styles, a component kit, 13 screens built from instances, and a delivery page (links, V6 prompt, eval set and pass rates, decision log).

## 21 Dec 2026: case study, demo script and closing the eval page
- Claude corrected the drafts in Figma: the AI-help section understated its role, and one design change was presented as coming from participants.
- The two demo questions were run once on the live site: both behaved as scripted.
- Evals finished, so EVAL_ENABLED is now "false".

## 21 Dec 2026: changes prepared after two participants
- Both knew the next step but expected to reach the People portal, and one found no first-week example.
- Prepared: an "Open People portal" button that says the portal is not built, and a first-week example on the home screen. Publish after the third participant, so round 1 is tested on one version.
- The third participant does not speak English. Added a Spanish line on the home screen; the interface and sources stay in English (limitation).
- Bug found through her session: picking a non-country option on a follow-up question (such as a type of leave) jumped to Contact HR. It now asks again with that choice.
- "HR" was not understood: the button now says "HR (human resources)".
- Checked on the live site: Spanish replies say "portal People", so the portal button did not show. It now matches any reply that mentions the portal.

## 21 Dec 2026: accessibility pass on every screen (before round 2)
- Checked 13 states at 390px and 320px with axe-core (WCAG 2.2 A/AA rules) and keyboard only; text at 200% on the home screen.
- Fixed: content outside landmarks; reply screens without a top heading; Spanish replies not marked as Spanish; field borders under 3:1; focus lost after choosing an example question.
- After the fixes axe reports no violations and every control is reachable with Tab and shows a focus ring. Not tested yet: a real screen reader, a real phone. This is not a claim of conformance.

## 21 Dec 2026: after round 2
- Target (2 of 3 per task) met on all three, at the minimum. The same people took part, so part of the change may be learning. The participant who does not speak English completed no task.
- Reproduced on the live site: the model asked for the country although it was selected, and choosing it asked again. The page now repeats the question once with the country and then hands over to HR; it never asks more than twice. The system prompt was not changed, so the eval results still apply to it.
- Added the portal button to source pages that mention the portal (asked for by a participant).
- Not done: Spain guidance says nothing about probation (content gap); buttons and sources in Spanish; a way to reach the manager.
