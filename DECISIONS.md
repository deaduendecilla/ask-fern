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
