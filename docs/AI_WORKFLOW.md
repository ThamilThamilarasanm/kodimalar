# How I work with AI on this project

The short version: **AI makes writing code cheap, so the value moves to deciding what to build, setting limits and proving that it works.** This page shows how that was done here, with evidence for each step.

## Who does what

| Step | Me | Claude Code | Evidence |
|---|---|---|---|
| Specify | Own the scope, the business rules and what is left out | Helps turn a rough idea into a precise specification | [First request](prompts/original-request.md) → [specification](../APP_PROMPT.md) |
| Plan | Decide the open questions | Drafts tasks with a "Done when" check for each | [Plan](IMPLEMENTATION_PLAN.md), sections 1.1 and 1.2 |
| Build | Set the order and the limits | Writes code and tests in small commits | [Pull requests](https://github.com/thamilthamilarasanm/kodimalar/pulls?q=is%3Apr) |
| Verify | Use the product at each gate | Runs the checks and reports what is still unproven | [CI](../.github/workflows/ci.yml), gates in the plan |
| Accept | Approve, or send it back | Fixes what was unclear | [PR 14](https://github.com/thamilthamilarasanm/kodimalar/pull/14), [PR 15](https://github.com/thamilthamilarasanm/kodimalar/pull/15) |

## The loop

```mermaid
flowchart LR
  A[Short request] --> B[Specification]
  B --> C[Plan with checks]
  C --> D[One task, one branch]
  D --> E[Code and tests]
  E --> F{CI passes?}
  F -- no --> E
  F -- yes --> G[Merge]
  G --> H{Gate: owner uses it}
  H -- unclear --> D
  H -- approved --> I[Next phase]
```

## Six practices, with examples

### 1. Turn a prompt into a specification

| | First request | Specification |
|---|---|---|
| Storage | "a simple local JSON file" | A database the owner can update without a developer |
| Success | Not stated | "Opening the app to a pre-filled WhatsApp message in about four taps" |
| Limits | "simple, clean" | A list of what version 1 must **not** contain |
| Acceptance | Not stated | A 12-point checklist |

An agent given the first text would have built the wrong product quickly.

### 2. Change the plan before the code

The first plan used a self-managed server on a home PC. It was replaced with Supabase **before any backend code existed** ([c02de2e](https://github.com/thamilthamilarasanm/kodimalar/commit/c02de2e)), which removed a server, containers and a tunnel. The new risk, that some Indian providers had blocked `supabase.co`, was written down and turned into a build rule: a production app refuses to build with that address ([`app.config.ts`](../mobile/app.config.ts)).

### 3. Prove that the checks can fail

[PR 2](https://github.com/thamilthamilarasanm/kodimalar/pull/2) contains a deliberate type error. It exists only to show that CI catches it, and was closed without merging. The database tests do the same: one [creates an unprotected table](../db-tests/access.test.ts) to prove that it would be noticed. A check that has never failed proves little, above all when an AI wrote both the code and the test.

### 4. Keep a human at the gates

All automated tests were passing when I used the admin page for the first time. I still made mistakes:

| What happened | Why the tests missed it | Fix |
|---|---|---|
| Chose the wrong file, and did not see that publishing was a separate step | The tests already knew the right order | [PR 14](https://github.com/thamilthamilarasanm/kodimalar/pull/14) |
| Took a coloured status label for a button and changed the wrong products | The label was correct, only misleading | [PR 15](https://github.com/thamilthamilarasanm/kodimalar/pull/15) |

### 5. Ask for the gaps, not only the results

Later pull requests say what was **not** proven. For example, [PR 24](https://github.com/thamilthamilarasanm/kodimalar/pull/24) reports 166 passing tests and then: "Not checked yet: a real crash arriving in Sentry from a phone." In the plan, checks that need a real phone stay unticked until they are done. The [pull request template](../.github/pull_request_template.md) now asks for this every time.

### 6. Turn repeated instructions into skills

| Skill | What it does | When it runs |
|---|---|---|
| [`review-pr`](../.claude/skills/review-pr/SKILL.md) | Reviews a change against this project's own risks, such as an old file undoing a newer price | By the agent, before opening or merging a pull request, and [on GitHub](../.github/workflows/review.yml) once a key is saved |
| [`validate-app`](../.claude/skills/validate-app/SKILL.md) | Runs every check, looks at changed screens, and reports what could not be tested | By the agent at the same moments. CI runs [the same script](../scripts/validate.ts) on every pull request and merge |

The script is a hard check: it passes or fails. The review is judgement, so it advises and a person decides.

## Limits given to the agent

| Limit | Enforced by |
|---|---|
| No secrets in the repository | A CI job that searches for keys and `.env` files |
| Tests never touch a shared database | The browser tests stop unless the address is `127.0.0.1` |
| Nothing public by accident | Tables and functions are closed by default, and tested |
| No production app with a wrong address, no crash reports or no privacy policy | The build stops |
| No silent scope growth | An "out of scope" list and a "postponed" list |

[`CLAUDE.md`](../CLAUDE.md) puts these rules in the file the agent reads at the start of each session. It was added on 31 December 2026, distilled from the plan; until then the plan carried the rules.

## In numbers

The first day, 30 December 2026, measured from Git.

| Measure | Value |
|---|---|
| Build time, first commit to last merge | 7 h 41 min |
| Pull requests | 24: 23 merged, 1 closed on purpose |
| Commits, without merges | 91, of which 56 name Claude as co-author |
| Automated tests | 302, plus 19 public API checks |
| Compressed catalog with 500 products | 192 KB, against a budget of 300 KB |

The build time does not include writing the specification, brand guidelines and first plan, which were ready when the repository was created. Earlier commits have no co-author line, so 56 is not a measure of how much AI was used.

## What this does not show

- **No customers yet.** Nothing here proves that the app works at scale or in daily use.
- **The Tamil text needs a human.** It is a draft until a fluent speaker has [reviewed it](TAMIL_REVIEW.md).
- **One reviewer.** Gates were approved by the owner alone; a team would add an independent code review.
