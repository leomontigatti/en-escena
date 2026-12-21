# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues. Use the `gh` CLI for all operations.
Do not use GitHub connector/MCP app tools for this repo. The local `gh` auth is
the source of truth for issue and pull request operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies. When creating implementation issues from a PRD issue, use `--parent <PRD_NUMBER>` so GitHub records them as native sub-issues.
- **Read an issue**: `gh issue view <number>` for the body, then `gh issue view <number> --comments`; outside a terminal `--comments` prints the comments alone, so it never stands in for the first. Filter comments by `jq` and fetch the labels too. For a **closed** issue read the outcome too — `gh issue view <number> --json number,title,state,stateReason,closedAt,labels,comments`; neither the plain-text view nor `gh issue list` prints `stateReason`, and with `--json` every field is opt-in, so it is invisible unless asked for. See [Reading a closed issue](#reading-a-closed-issue).
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters. When listing with `--state closed` or `--state all`, add `stateReason,closedAt` to `--json` and to the `--jq` projection.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --reason <completed|"not planned"|duplicate> --comment "Closure: ..."`, or `gh issue close <number> --duplicate-of <number>` — see [Closing an issue](#closing-an-issue) for which reason and whether a comment is needed.

Infer the repo from `git remote -v` - `gh` does this automatically when run inside a clone.

## Filing an issue from an investigation

When a session files an issue out of something it investigated (a bug it hit, a
finding from a review, a comparison), the body carries what the next reader
cannot rebuild cheaply, in this order:

1. **What happened**, or what is missing, as the user or maintainer sees it.
2. **Diagnosis**, grounded in source: `path:line`, the command and its output,
   the PR or commit. A guess is labelled as a guess.
3. **Steps to reproduce**, for a bug, when a deterministic path was found.
4. **Evidence**: only the relevant log lines or output, never a dump, and
   nothing from a database refreshed from production.
5. **Related issues**, and why this one is not a duplicate of them.
6. **What to build** and **acceptance criteria**, when an agent is meant to
   pick it up; an open decision is said to be one and the issue gets `question`.

One problem per issue. Triage it on the way out
([Labels](#labels)) or leave `needs-triage` on it. PRDs and
their sub-issues keep their own templates
([PRD workflow](#prd-workflow)).

## Labels

The label set, triage and the queue are shared: `~/.agents/workflow/labels/README.md`.
**Triaged means ready.** A triaged issue (one `priority:*`, at least one type) without `question`
is ready for an agent; a decision Leo owes adds `question`; hands-on work is assigned to Leo, not
labelled. `python3 -I ~/.agents/workflow/labels/sync.py` applies the set to the repo: it deletes
every other label but Dependabot's, stripping it from the issues it marks, so run it with `--dry-run` first and
relabel those issues before applying it, as the README says. `pnpm check:labels` fails CI when
a workflow, script or doc names a label it does not manage ([scripts](../operations/scripts.md#validation)).
This repo has no extra labels.

**`priority:urgent`** here: it breaks money, data or the live event, or the next event cannot
run without it. It is empty outside the run-up to an event. Dated work also goes in a milestone
("Before the next event"), which is what carries the deadline; the label only says it comes
first.

A race is weighed as the `implement` skill's step 2 says, actors from [review.md](review.md#hotspots).
Usual outcomes, which a measured frequency or the fix's cost overrides (#1677: silent with a portal
side, but its window opens once a year, so `priority:later`):

- every side admin-only: `priority:parked`, woken by a second admin or a bulk loop or job on one side;
- loud, no data lost: `priority:later` at most;
- silent loss with a portal or individual side: `priority:next`, `priority:urgent` before an event;
- hits that cost less than the fix: closed `not planned`, its `Closure:` comment giving the weighing.

## Closing an issue

Closing means **a decision was made**. It does not mean the code changed. Five
outcomes close an issue, and the closure has to say which one:

| Outcome             | Meaning                                                         | How to close                                                     | Closing comment                                  |
| ------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| **Built**           | The decision is in the code on `master`.                        | a merged PR whose body says `Closes #N`, or `--reason completed` | none required — the merged PR is the evidence    |
| **Deferred**        | The decision stands; the work moved to a named follow-up issue. | `--reason "not planned"`                                         | **required**: `Closure: deferred to #<number>`   |
| **Decided against** | Considered and rejected.                                        | `--reason "not planned"`                                         | **required**: `Closure: decided against — <why>` |
| **Out of scope**    | Not this repository's problem, or not a problem.                | `--reason "not planned"`                                         | **required**: `Closure: out of scope — <why>`    |
| **Duplicate**       | Already tracked by another issue.                               | `--duplicate-of <number>`                                        | none required — GitHub records the link          |

Rules:

- **Only "built" closes as `COMPLETED`.** Deferred, decided against and out of
  scope are `not planned`; a duplicate is `DUPLICATE`, which GitHub marks
  natively when you pass `--duplicate-of` (do not force duplicates into "out of
  scope" — the native marking is better than any comment). That is the whole
  point: `stateReason` is the field a reader gets to first, and an issue that
  closes `COMPLETED` claims the code changed. It is not printed by default,
  though — ask for it (see the read and list recipes above).
- **"Built" means verified on `master`,** not that a PR exists or a plan was
  agreed. If you cannot point at the merged change, the outcome is one of the
  other four.
- **The `Closure:` comment is required for the three `not planned` outcomes,
  and only for them.** `--reason` cannot tell deferred from rejected from out of
  scope, so the comment is what separates them. "Built" needs no comment,
  because the overwhelmingly common way an issue gets built here is automatic:
  a PR body carries `Closes #N` (see [pull-requests.md](./pull-requests.md)) and GitHub closes
  the issue as `COMPLETED` on merge, linking the PR. Nobody runs `gh issue close`
  on that path and nothing could inject a comment into it. Requiring one would
  make the convention unfollowable exactly where it matters least: the merged PR
  already proves the claim.
- **A deferral must name its follow-up issue _and_ move its dependents.**
  `deferred to #712` is a deferral; "deferred" alone is indistinguishable from
  work that was done. Open the follow-up first, then close. And before closing,
  re-point anything blocked on this issue at the follow-up
  (`gh issue edit <dependent> --add-blocked-by <follow-up>`): GitHub counts a
  closed blocker as cleared however it closed, so a dependent left pointing at
  the deferred issue reads as unblocked when it is not. Only the person closing
  can declare the follow-up as the new blocker.

Everything is one command, so there is nothing to remember beyond the flag:

```sh
gh issue close 712 --reason "not planned" \
  --comment "Closure: deferred to #715 — the threshold rewrite lands there."
```

### Reading a closed issue

**Do not infer from `CLOSED` that anything was built.** Issues closed before
2026-08-14 (check `closedAt`) all carry `stateReason: COMPLETED` regardless of
outcome, so for those the field carries no information at all. Check the code, or
the closing discussion, before repeating the claim anywhere durable.

The converse holds for PRD sub-issues: **an open sub-issue may already be
implemented.** A session implements the sub-issues onto one shared branch and
leaves each open, marking it with an `Implemented in <sha>` comment (the retired
`agent-implement-prd.yml` did the same); the PR closes the whole chain on merge.
Open therefore means "not on `master` yet", which is the honest reading.

This is not hypothetical: ADR-0011 and ADR-0014 were both written claiming a
`COMPLETED` issue had deleted `porcion` when every symbol they named was still
live, and other issues closed the same way with nothing built. ADRs are
append-only, so an error in one stands until someone appends a correction.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number>` for the body and `gh issue view <number> --comments` for the
comments. Outside a terminal `--comments` prints only the comments, and an issue whose body is
the spec is then read from its comments alone.

## Ticket operations

The shared `to-spec` and `to-tickets` skills ask for this section: where
the spec lives and how this tracker expresses tickets and their blocking edges. Both are
user-invoked (`disable-model-invocation`): a session asks the user to run `/to-spec` or
`/to-tickets <PRD>` rather than calling the Skill tool.

- **The PRD** is an issue in this repo: `gh issue create --title "..." --body-file <file>
--label priority:<p> --label <type>`, body per the `to-spec` template.
- **Tickets** are native sub-issues of the PRD, flat, and created in the order a session
  will implement them: `gh issue create --parent <PRD> ...`, with the PRD's priority, type
  and milestone ([Labels](#labels)). Check first
  that the PRD has none yet (`gh issue view <PRD> --json subIssues,subIssuesSummary`), and
  publish no slice before the user approves the slicing in `to-tickets`' quiz. One session
  works them with `/implement-spec`, every unblocked one at once, onto one PR
  ([pull-requests.md](./pull-requests.md#prd-prs)).
- **Blocking** is GitHub's native dependency relation:
  `gh issue edit <ticket> --add-blocked-by <other>`, never only a "Blocked by #N" line in the
  body. The template's `## Blocked by` section still lists the same issues for the reader.
  An issue's open blockers are
  `gh issue view <n> --json blockedBy --jq '[.blockedBy.nodes[] | select(.state == "OPEN") | .number]'`;
  the queue skips an issue that has any.
- **Two slices that each add a migration** get a blocking edge between them: run in parallel
  they would take the same migration number. `implement-spec` serialises them even when the
  edge is missing.
- **Test seams**: every ticket carries a `## Test seams` section after `## Acceptance
criteria`, taken from the PRD's **Testing Decisions** (see [PRD workflow](#prd-workflow)); the
  skill's template lacks it.
- **Do not close or edit the PRD**, as the skill says; the PRD PR closes it on merge.
- **A model file must follow the guide.** A PRD or ticket that names an existing file as the
  shape to follow ("build it like `preset-dialog.tsx`") names one that conforms to
  [style-guide.md](./style-guide.md) and [coding-standards.md](./coding-standards.md). A
  nonconforming file is never the model, however close its shape: the implementer copies it, and
  the review then reads the copy as the spec asking for it.

## PRD workflow

A PRD is written with `/to-spec`, which carries the process and the template; what it does
not know about this repo:

- The PRD is filed per [Ticket operations](#ticket-operations).
- **Testing Decisions names the test seams**: the public interfaces the behaviour is tested
  through (a service function, a route's loader or action, a pure state module). The `tdd` skill
  tests only at seams agreed up front, and this session is the last point where a human agrees
  them, so the skill's "check with the user that these seams match" step is not skippable.
- Labels: one `priority:*` and a type label ([Labels](#labels)). Ask the priority together with
  the seams when the conversation has not settled it.
