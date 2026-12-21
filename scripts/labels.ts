import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

// The labels every project shares live in leomontigatti/agent-workflow
// (`labels/labels.json`); this repo's own extras, when it has any, in
// `.github/labels.json`. The shared `labels/sync.py` is the one reader of both:
// `--names` prints every managed name, so this check and the sync cannot
// disagree about which labels exist. Locally the shared workflow is installed at
// `~/.agents/workflow`; CI checks it out at the review-record pin and names the
// copy in `AGENT_WORKFLOW_DIR`.

export const sharedSyncCommand = "python3 -I ~/.agents/workflow/labels/sync.py";

export function readKnownLabelNames(
  options: { rootDirectory?: string; workflowDirectory?: string } = {},
): string[] {
  const workflowDirectory =
    options.workflowDirectory ??
    process.env.AGENT_WORKFLOW_DIR ??
    path.join(os.homedir(), ".agents", "workflow");
  const result = spawnSync(
    "python3",
    ["-I", path.join(workflowDirectory, "labels", "sync.py"), "--names"],
    {
      cwd: options.rootDirectory ?? process.cwd(),
      encoding: "utf8",
      // With GH_REPO set the sync reads the extras from that repo's default
      // branch; the check is about this checkout's.
      env: { ...process.env, GH_REPO: undefined },
    },
  );

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `${sharedSyncCommand} --names failed:\n${result.stderr.trim()}`,
    );
  }

  return result.stdout.split("\n").filter(Boolean);
}
