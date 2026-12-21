# Ask Fern (fictional demo)

A read-only help assistant for new employees. Ask a question, get an answer grounded in supplied guidance with its source, or be told that a person has to answer. Student concept: the company and policies are fictional.

## Run it
    npm install
    npm test                         # logic tests with a stubbed model, no account needed
    npm run dev                      # real model: asks you to log in to a free Cloudflare account
    node dev/mock.mjs                # preview with canned replies on port 8788

No API key: the model (`MODEL` in `wrangler.jsonc`) runs on Cloudflare Workers AI through the `AI` binding.

## Safety limits
| What | Limit | Where |
|---|---|---|
| Question length | 300 characters, 2 KB body | `src/handler.js` |
| Rate | 8 a minute and 40 a day per visitor | `wrangler.jsonc` |
| Budget | 200 questions a day in total, 700 output tokens each, plus the free plan's daily AI allowance | `wrangler.jsonc`, `src/core.js` |
| Time | 12 s, then an error state | `src/core.js` |
| Evals | stored cases only, 300 calls a day, `EVAL_ENABLED=false` switches them off | `src/handler.js`, `src/worker.js` |
| Off switch | `AI_ENABLED=false` shows the help centre only | `wrangler.jsonc` |

There is no key to leak. Questions are not stored or logged by this app.

## What the server enforces (not left to the model)
- Expired guidance is removed before the model sees it.
- A source id that was not supplied makes the reply "unsure".
- Uncited sentences are removed from answers.

## Differences from the Unit 21 design
- Leave drafts are out of scope (states 06 to 08).
- No streaming state (03): the answer arrives in one piece.
- "Message HR" became "Contact HR": nothing is sent.

## Evals
Open `/eval.html` on the deployed site. It runs on the server and downloads the blind sheet, the key and the raw replies.

`v2` (Unit 24 baseline, product renamed) against `v5` (V4 without drafts). 20 model cases plus G18, a system case covered by `npm test`. G21 to G23 (drafts) are removed. The code checks in `eval/check.js` are new and are only a first filter; grade `grade-blind.csv` by hand. Earlier Unit 24 results used a different setup and are not comparable.
