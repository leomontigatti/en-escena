import { describe, expect, test } from "vitest";

import { checkLabels, findLabelReferencesInSource } from "./check-labels";

const filePath = ".github/workflows/example.yml";

function labelsIn(contents: string): string[] {
  return findLabelReferencesInSource({ contents, filePath }).map(
    (reference) => reference.label,
  );
}

describe("label references (#1116)", () => {
  test("reads the gh flag forms, quoted, bare and comma-separated", () => {
    expect(
      labelsIn(
        `gh issue edit "$N" --remove-label "agent:implement" --add-label 'agent:blocked'`,
      ),
    ).toEqual(["agent:implement", "agent:blocked"]);
    expect(labelsIn(`gh issue create --label needs-triage`)).toEqual([
      "needs-triage",
    ]);
    expect(labelsIn(`gh issue list --label=bug,chore`)).toEqual([
      "bug",
      "chore",
    ]);
  });

  test("reads a flag and its value split across an argv array", () => {
    expect(
      labelsIn(`gh([\n  "issue",\n  "--label",\n  "needs-triage",\n]);`),
    ).toEqual(["needs-triage"]);
  });

  test("reads workflow conditions and jq equality", () => {
    expect(
      labelsIn(`if: github.event.label.name == 'agent:update-branch'`),
    ).toEqual(["agent:update-branch"]);
    expect(
      labelsIn(`select(startswith("priority:") or . == "bug" or . == "chore")`),
    ).toEqual(["bug", "chore"]);
  });

  test("reads a prefixed label anywhere, since those names are never prose", () => {
    expect(
      labelsIn(
        `const RUN_LABELS = ["agent:in-progress", "source:architecture-review"];`,
      ),
    ).toEqual(["agent:in-progress", "source:architecture-review"]);
  });

  test("reports each reference once, with its line", () => {
    const references = findLabelReferencesInSource({
      contents: `name: x\n  --add-label "agent:review"`,
      filePath,
    });

    expect(references).toEqual([
      { filePath, label: "agent:review", lineNumber: 2 },
    ]);
  });

  test("in markdown, reads the code and not the prose around it", () => {
    const markdown = ".agents/skills/example/SKILL.md";
    const read = (contents: string) =>
      findLabelReferencesInSource({ contents, filePath: markdown }).map(
        (reference) => reference.label,
      );

    // A sentence that mentions the flag is not a command: without this the word
    // after it reads as a label and a doc edit fails CI over English.
    expect(
      read(`Use --label to filter, or pass --label when you need it.`),
    ).toEqual([]);
    expect(
      read("Reconstruct state from `gh issue list --label agent:queued`."),
    ).toEqual(["agent:queued"]);
    expect(
      read(
        "Then run it:\n\n```bash\ngh issue edit 1 --add-label needs-triage\n```\n",
      ),
    ).toEqual(["needs-triage"]);
    // Prose still reports the line the code sits on.
    expect(
      findLabelReferencesInSource({
        contents: "Some prose about labels.\nThe run adds `agent:review` here.",
        filePath: markdown,
      }),
    ).toEqual([{ filePath: markdown, label: "agent:review", lineNumber: 2 }]);
  });

  // Each of these reads like a label to a naive grep and is not one.
  test("ignores variables, placeholders, families and pnpm scripts", () => {
    expect(labelsIn(`--add-label "$label"`)).toEqual([]);
    expect(labelsIn(`--label priority:<p> ...`)).toEqual([]);
    expect(labelsIn(`the \`agent:*\` labels and \`priority:\``)).toEqual([]);
    expect(labelsIn(`run: pnpm agent:write-pr`)).toEqual([]);
    expect(labelsIn(`with appropriate \`--label\` filters`)).toEqual([]);
  });
});

describe("label check (#1116)", () => {
  test("fails a misspelled label", () => {
    const violations = checkLabels({
      files: [
        {
          contents: `--add-label "agent:implemnt"\n--add-label "agent:blocked"`,
          filePath,
        },
      ],
      known: ["agent:blocked"],
    });

    expect(violations).toEqual([
      { filePath, label: "agent:implemnt", lineNumber: 1 },
    ]);
  });
});
