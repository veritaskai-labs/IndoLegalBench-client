import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// jira-pr.yml must start on every PR to staging (SCRUM-377 Jira status sync). Since 6 Dec 2026
// every run ended in startup_failure: "GitHub restricts `pull_request_target` on public
// repositories by default." The PR half of the sync stopped; the `create` half kept working.
// Text checks on the YAML lines only (no YAML parser in the project; comments may name the old
// trigger to explain the change).

const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/jira-pr.yml"), "utf8");
const code = workflow
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("#"))
  .join("\n");
const triggers = code.split("\non:")[1].split("\npermissions:")[0];

function job(name: string): string {
  return code.split(`\n  ${name}:\n`)[1].split("\n\n")[0];
}

describe("jira-pr.yml", () => {
  it("does not use the trigger GitHub blocks on public repositories", () => {
    expect(code).not.toContain("pull_request_target");
  });

  it("runs on the PR events the sync needs, for staging", () => {
    expect(triggers).toContain("\n  pull_request:\n");
    expect(triggers).toContain("    types: [opened, reopened, ready_for_review, closed]\n");
    expect(triggers).toContain("    branches: [staging]\n");
  });

  it("still runs on new branches", () => {
    expect(triggers).toContain("\n  create:");
    expect(job("branch")).toContain("github.event_name == 'create'");
  });

  it("matches the new event in the pr job and still skips forks", () => {
    expect(job("pr")).toContain("github.event_name == 'pull_request' &&");
    expect(job("pr")).toContain("github.event.pull_request.head.repo.full_name == github.repository");
  });

  it("keeps the permissions read-only", () => {
    const permissions = code.split("\npermissions:\n")[1].split("\n\n")[0];
    expect(permissions.split("\n")).toEqual(["  contents: read", "  pull-requests: read"]);
  });
});
