import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { readKnownLabelNames } from "./labels";

// A stand-in for the shared workflow checkout: its `labels/sync.py` is the
// script the label check asks for the managed names.
function sharedCheckout(syncScript: string): string {
  const directory = mkdtempSync(path.join(tmpdir(), "agent-workflow-"));
  mkdirSync(path.join(directory, "labels"));
  const scriptPath = path.join(directory, "labels", "sync.py");
  writeFileSync(scriptPath, syncScript);
  chmodSync(scriptPath, 0o755);
  return directory;
}

describe("known label names", () => {
  test("are the lines the shared sync prints for --names, read from the project", () => {
    const workflowDirectory = sharedCheckout(
      [
        "import os, sys",
        "assert sys.argv[1:] == ['--names']",
        "print('bug')",
        "print('priority:next')",
        "print('cwd:' + os.path.basename(os.getcwd()))",
      ].join("\n"),
    );
    const project = mkdtempSync(path.join(tmpdir(), "project-"));

    expect(
      readKnownLabelNames({ rootDirectory: project, workflowDirectory }),
    ).toEqual(["bug", "priority:next", `cwd:${path.basename(project)}`]);
  });

  // With GH_REPO set the shared sync reads the extras from that repo's default
  // branch instead of this checkout, so a variable exported for other gh work
  // would check this branch against another branch's labels.
  test("are read from the checkout even when GH_REPO names a repo", () => {
    const workflowDirectory = sharedCheckout(
      "import os\nprint(os.environ.get('GH_REPO', 'checkout'))",
    );
    const previous = process.env.GH_REPO;
    process.env.GH_REPO = "someone/elsewhere";

    try {
      expect(
        readKnownLabelNames({ rootDirectory: tmpdir(), workflowDirectory }),
      ).toEqual(["checkout"]);
    } finally {
      if (previous === undefined) {
        delete process.env.GH_REPO;
      } else {
        process.env.GH_REPO = previous;
      }
    }
  });

  test("fail with the sync's own error when it refuses the extras", () => {
    const workflowDirectory = sharedCheckout(
      [
        "import sys",
        "sys.stderr.write('.github/labels.json: bug is a shared label\\n')",
        "sys.exit(1)",
      ].join("\n"),
    );

    expect(() =>
      readKnownLabelNames({ rootDirectory: tmpdir(), workflowDirectory }),
    ).toThrow(".github/labels.json: bug is a shared label");
  });
});
