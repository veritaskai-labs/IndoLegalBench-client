import { describe, expect, it } from "vitest";
import { invitesFirstReply, orderThreads, readsFeedbackOnly } from "./discussionRules";

// SCRUM-395: the discussion is between the case author and the reviewer who wrote the comment (PBI-6, server
// discussion.py). These rules only decide what the screen invites; the server still answers 403 / can_reply.
describe("readsFeedbackOnly (SCRUM-395)", () => {
  it("Positif: an Admin only reads reviewer feedback, never replies", () => {
    expect(readsFeedbackOnly("admin")).toBe(true);
  });

  it.each(["contributor", "developer_ai", "viewer"] as const)("Negatif: %s is not marked read-only here", (role) => {
    expect(readsFeedbackOnly(role)).toBe(false);
  });

  it("Edge: no session yet is not read-only (nothing is shown until the role is known)", () => {
    expect(readsFeedbackOnly(null)).toBe(false);
  });
});

describe("orderThreads (SCRUM-395)", () => {
  it("Positif: puts the reviewer's own thread first and keeps the server order for the rest", () => {
    expect(orderThreads(["other-1", "own", "other-2"], "own")).toEqual(["own", "other-1", "other-2"]);
  });

  it("Negatif: without an own thread the server order stays as it is", () => {
    expect(orderThreads(["other-2", "other-1"], "own")).toEqual(["other-2", "other-1"]);
  });

  it("Edge: an own thread already first, an empty list, and a repeated id", () => {
    expect(orderThreads(["own", "other"], "own")).toEqual(["own", "other"]);
    expect(orderThreads([], "own")).toEqual([]);
    expect(orderThreads(["other", "own", "own"], "own")).toEqual(["own", "own", "other"]);
  });

  it("Edge: does not change the list it was given", () => {
    const ids = ["other", "own"];
    orderThreads(ids, "own");
    expect(ids).toEqual(["other", "own"]);
  });
});

describe("invitesFirstReply (SCRUM-395)", () => {
  it("Positif: invites the first reply when the server says this viewer can reply", () => {
    expect(invitesFirstReply(true, null)).toBe(true);
  });

  it("Negatif: a viewer who cannot reply is not invited", () => {
    expect(invitesFirstReply(false, null)).toBe(false);
  });

  it("Edge: a read-only notice from the page wins even if the server would allow a reply", () => {
    expect(invitesFirstReply(true, "Kasus sudah disetujui.")).toBe(false);
  });
});
