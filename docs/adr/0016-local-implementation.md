# ADR-0016: Implementation and review happen in local sessions

**Status**: accepted

Date: 2026-09-25

Source: the browser-and-UI-verification investigation of 2026-09-25, in the
T3 Code thread that produced this ADR.

Between #319 and #1199 this repo built the AFK platform of the
spec vendored from `mattpocock/course-video-manager` (deleted by the amendment of 2026-10-11): eight
GitHub Actions workflows, four of which wrote or reviewed code without a human
present. This ADR retires those four — Implement, Implement PRD, Implement PR
and Review — and keeps the other four. It records **why**; the current setup
is in [architecture-review.md](../agents/architecture-review.md) and
[workflows.md](../agents/workflows.md) § Where work starts.

## 1. The runner could not see the product

An implement run on `ubuntu-latest` had no `.env`, no dev server, no browser
and nobody to ask. For a product that is mostly screens, that meant every
layout, empty-state and copy mistake reached review unseen, and the
[UI evidence rule](../agents/verification.md#evidence) had to exempt the
runner that produced most PRs. A local T3 Code session has the dev server, a
scriptable browser, the dev database and the user in the same thread, so the
agent verifies its own work before the PR exists and the screenshot it took to
verify is the evidence it attaches.

## 2. The loop was slow where it mattered

Measured on 2026-09-24: an implement pass took 8 to 30 minutes and a review
pass 17 to 19, each starting from a cold checkout on a 2-core runner. A failing
test at the end of a pass cost another whole pass. In a session the same
fix-and-recheck cycle is seconds, and the repository is read once.

## 3. Two reviews were one review paid twice

The `implement` skill already ends with the two-axis `code-review` before the
commit. The AFK Review runner re-read the same diff after the push, on the same
token budget, and its one extra input — CI's verdict — is what `gh pr checks`
gives a session for free. The rejection in ADR-0015 § Rejected of "hosted or
generic LLM reviewers" was argued against a _generic_ reviewer replacing a
repo-aware one; a hosted reviewer as a second, cheap pair of eyes on a PR that
a repo-aware session already reviewed is a different proposal and is not
decided here.

## 4. Budget

One Claude subscription serves both the sessions and the runners. Every AFK
pass spent that quota re-reading the repo, and the runners re-ran on every
review round. Retiring them is the largest single saving available without
changing how the code is written.

## What stays, and why

- **To Issues** decomposes a PRD into sub-issues. Cheap, needs no browser, and
  the PRD is the tier of work where a written spec earns its cost.
- **Update Branch** and **Label Behind PRs** keep open PRs mergeable under
  strict branch protection. Label Behind now covers every non-bot branch, not
  only `agent/*`.
- **Promote Queued** still lifts a blocked issue when its blockers close, but
  to the triage label a session grabbed from (retired: see the 2026-12-21
  amendment) instead of a trigger that no longer exists. It therefore needs no PAT.
- **Architecture Review** proposes one PRD per weekday. It spends quota; the
  user can pause its schedule without touching this decision.

## Consequences

- `agent:implement`, `agent:review`, `agent:ready` and `agent:needs-decision`
  are no longer in `.github/labels.json`. `pnpm labels:sync` never deletes, so
  they remain on GitHub until removed by hand.
- The `review-triage` skill and `pnpm afk:watch` were built on the retired
  labels and are gone with them. The `babysit-pr` skill handles PR babysitting; the base-branch rules are in
  [pull-requests.md](../agents/pull-requests.md#base-branch).
- The `agent/` branch prefix is no longer reserved.
- A session implements a PRD's sub-issues in list order onto one branch, as
  Implement PRD did, and leaves each sub-issue open with an
  `Implemented in <sha>` comment.
- The `implement` skill is the only implementation workflow. Browser
  verification joins it as a step, with the Playwright CLI, in the change that
  follows this one.

## Amendment (2026-09-25): To Issues is retired too

"What stays" kept **To Issues** as cheap work that needs no browser. It is
retired the same day. A PRD is now sliced in a local session with the vendored
`to-tickets` skill, after `to-spec` files it; the repo's additions to both are
in [issue-tracker.md](../agents/issue-tracker.md#prd-workflow).

- **The slices were the part that most needed a human.** Granularity, order and
  blocking edges decide how many sessions and PRs the work costs and whether
  each slice lands green. The runner decided them alone, so a wrong cut could
  only surface once a session started implementing.
- **The skill asks where the runner could not.** `to-tickets` step 4 presents
  the breakdown and iterates with the user on granularity, blocking edges and
  merges or splits before anything is published. A runner has nobody to quiz.
- **It was the last runner that produced work product without a human in the
  loop.** What remains on GitHub Actions either keeps branches mergeable
  (Update Branch, Label Behind PRs), moves a label (Promote Queued), or files a
  proposal a human triages (Architecture Review).

`agent:to-issues` is no longer in `.github/labels.json`; as above, it stays on
GitHub until removed by hand. The To Issues prompt skeleton stays under
`docs/agents/prompts/` because the vendored spec links it.

## Amendment (2026-09-26): Update Branch, Label Behind PRs and Promote Queued are retired

Architecture Review is now the only AFK workflow. The other three are replaced as follows.

- **A PR is brought up to date by the session babysitting it.** Label Behind PRs merged `master`
  into every behind PR on every push to `master`. Each merge re-ran CI and a CodeRabbit pass,
  and moved the head under a babysitting session: on #1222 it stalled the session on a fresh
  review while three known threads sat unanswered. It also missed a PR that was opened already
  behind, since only a push to `master` fired it. The
  `babysit-pr` skill now updates the branch once,
  when being behind is the only thing between the PR and merge. `gh pr update-branch` does it
  when the merge is clean. A conflict is resolved in the session with the
  `resolving-merge-conflicts` skill, which knows what the PR is for; the runner's agent knew only
  the conflict. Strict branch protection stays. The merge queue that would do this on GitHub
  needs an organisation-owned repository.
- **Blocking is read from the native relation, not a label.** A session picks unblocked issues
  from the dispatch queue and reads `blockedBy` itself
  ([issue-tracker.md](../agents/issue-tracker.md#ticket-operations)). `agent:queued` and the
  workflow that promoted it add a label for what the relation already says.
- **`AGENT_PAT` has no user left.** It existed to let one workflow's label start another.

`agent:queued`, `agent:in-progress`, `agent:blocked` and `agent:update-branch` are no longer in
`.github/labels.json`, and `pnpm setup:secrets` no longer loads `AGENT_PAT`. The labels and the
secret stay on GitHub until removed by hand. The Update Branch prompt skeleton stays under
`docs/agents/prompts/` because the vendored spec links it.

## Amendment (2026-10-11): the AFK spec and the retired prompts are deleted

The vendored AFK platform spec (about 1,200 lines under `docs/agents/`), the
nine runner prompt skeletons under `docs/agents/prompts/` and the vendoring record
`afk-vendored-assets.md` are deleted (#1563). They described eight workflows of which one is left,
and the two amendments above kept the skeletons only because the spec linked them. Nothing the
Architecture Review workflow runs read any of them: its runner reads only
`.github/architecture-review/prompt.md`.

What was still true moved: the runner contract (inputs, output files, the two passes, the token-less
agent, the single publisher), the secret and the permissions into
`docs/agents/afk-setup.md` (retired with the runner by the amendment of 2026-10-13), and where each skill came from into
`docs/agents/vendored-skills.md` (deleted by the amendment of 2026-10-16). The history of the retired workflows stays in
this ADR, the issues it cites and git.

## Amendment (2026-10-13): Architecture Review moves to a T3 Code scheduled task

The last workflow that ran an agent is retired. Architecture Review is now "Architecture review
(weekly)", a T3 Code scheduled task in the En Escena project, every Monday at 09:00 local time.
Each run starts a fresh thread, reviews a detached worktree of `origin/master` read-only and
publishes at most one PRD issue with `gh issue create`, labelled `source:architecture-review` and
`needs-triage`. The workflow, its runner under `.github/architecture-review/`, the tests that held
the runner's contract and `pnpm setup:secrets` are deleted. Its prompt and contract are in
[architecture-review.md](../agents/architecture-review.md).

- **No stored Claude token.** The workflow authenticated with a long-lived
  `CLAUDE_CODE_OAUTH_TOKEN` in the repository's secrets. The scheduled task runs on the session
  already signed in on this machine, so no Claude credential lives on GitHub.
- **A full session, not a stripped-down agent.** The runner gave the agent one prompt file, an
  allow-listed environment and no skills beyond what it could read from the checkout. The task
  runs like any session here: `AGENTS.md`, the repo's skills and the `gh` login are all
  available, which is what the review's own prompt asks it to use.
- **No runner code to maintain.** The two-pass produce-and-extract runner, its zod schema, its
  wall-clock budget, its failure-reason fallback and the CLI install pins existed only so an
  unattended process on a cold runner could fail diagnosably. A session thread is its own log.

The trade-off: the review runs only while this machine and T3 Code are up. A Monday with the app
closed is a week without a review, which a weekly proposal queue that already outpaces triage can
absorb. GitHub Actions now runs no agent at all: `ci.yml` and `pr-title.yml` are the only
workflows. The `CLAUDE_CODE_OAUTH_TOKEN` secret stays on GitHub until removed by hand.

## Amendment (2026-10-16): the skills move to the shared workflow

The skills, the reviewer, research and implementer briefs and the `check-tool-path` and
`block-pkill-f` hooks this ADR's sessions run on are no longer in this repo. They live once, for
every project, in leomontigatti/agent-workflow, installed at `~/.agents/workflow`, and reach a
project only through the files its `contract.md` lists. This repo keeps its facts in those files
(`AGENTS.md` names them). The decision stands: implementation runs in a local T3 Code session.
The record of where each skill came from (`docs/agents/vendored-skills.md`) is deleted; the
shared repo's `NOTICE` and `upstreams/` hold it.

## Amendment (2026-12-21): the labels are shared, and triaged means ready

The repo's labels are now the set every project shares, in leomontigatti/agent-workflow
(`~/.agents/workflow/labels/README.md`), applied by its `labels/sync.py`. `.github/labels.json`
and `pnpm labels:sync` are deleted: this repo has no extras. The sync deletes every label outside
the set, so the retired `agent:*` labels the sections above leave on GitHub go with it.

No label marks an issue as grabbable any more. **Triaged means ready**: a triaged issue (one
`priority:*`, at least one type) without `question` is ready for an agent; a decision Leo owes
adds `question`; hands-on work is assigned to Leo, not labelled. The decision stands: a session
picks the issue up from the queue the shared README gives, and no label starts a run.

Governs: `t3.json`, `.agents/hooks/`
