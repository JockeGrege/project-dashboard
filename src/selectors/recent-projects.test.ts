import { describe, expect, it } from "vitest";
import type { Issue, Project } from "@/domain";
import { projectsByRecentUse } from "./recent-projects";

const project = (id: string, name: string): Project => ({
  id,
  name,
  categoryId: null,
  description: null,
  repoUrl: null,
  websiteUrl: null,
  hostMachine: null,
  links: [],
  notes: null,
  lifecycle: "active",
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
});

const issue = (
  id: string,
  projectId: string,
  createdAt: number,
  status: Issue["status"] = "open",
): Issue => ({
  id,
  projectId,
  text: id,
  tag: null,
  status,
  attachments: [],
  createdAt,
  updatedAt: createdAt,
  resolvedAt: status === "open" ? null : createdAt,
  deletedAt: null,
});

const alpha = project("a", "alpha");
const bravo = project("b", "Bravo");
const charlie = project("c", "charlie");
const delta = project("d", "delta");
const names = (ps: Project[]) => ps.map((p) => p.name);

describe("projectsByRecentUse", () => {
  it("puts the project with the newest issue first", () => {
    const issues = [issue("1", "a", 100), issue("2", "c", 300), issue("3", "b", 200)];
    expect(names(projectsByRecentUse([alpha, bravo, charlie], issues))).toEqual([
      "charlie",
      "Bravo",
      "alpha",
    ]);
  });

  it("uses each project's newest issue, whatever its status", () => {
    const issues = [
      issue("1", "a", 500, "done"),
      issue("2", "b", 400),
      issue("3", "a", 50),
    ];
    expect(names(projectsByRecentUse([alpha, bravo], issues))).toEqual(["alpha", "Bravo"]);
  });

  it("lists never-used projects after used ones, A→Z case-insensitively", () => {
    const issues = [issue("1", "d", 10)];
    expect(names(projectsByRecentUse([charlie, delta, bravo, alpha], issues))).toEqual([
      "delta",
      "alpha",
      "Bravo",
      "charlie",
    ]);
  });

  it("breaks ties on the same timestamp by name", () => {
    const issues = [issue("1", "c", 100), issue("2", "a", 100)];
    expect(names(projectsByRecentUse([charlie, alpha], issues))).toEqual(["alpha", "charlie"]);
  });

  it("does not mutate its input", () => {
    const input = [charlie, alpha];
    projectsByRecentUse(input, [issue("1", "a", 1)]);
    expect(input).toEqual([charlie, alpha]);
  });

  it("leaves archived projects out of the picker", () => {
    const archived = { ...bravo, lifecycle: "archived" as const };
    const paused = { ...charlie, lifecycle: "inactive" as const };
    expect(names(projectsByRecentUse([alpha, archived, paused], []))).toEqual([
      "alpha",
      "charlie",
    ]);
  });
});
