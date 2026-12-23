import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  computeCompletionStreak,
  computeSidebarCounts,
  filterTasksForView,
  formatDueBadge,
  memoToMarkdown,
  parseInlineTags,
  reorderTodos,
} from "../src/lib/tasks";
import { parseMarkdown, toggleMarkdownChecklistLine } from "../src/lib/markdown";
import { DesktopStorage } from "../electron/storage";
import type { MemoItem, TodoItem } from "../src/types/models";

describe("Task domain helpers", () => {
  it("extracts inline #tags cleanly without losing title text", () => {
    const res = parseInlineTags("릴리즈 노트 작성 #출시 #문서 #출시");
    expect(res.title).toBe("릴리즈 노트 작성");
    expect(res.tags).toEqual(["출시", "문서"]);
  });

  it("formats due badges for overdue, today, tomorrow, and future", () => {
    const ref = new Date(2026, 11, 23); // 2026-12-23
    expect(formatDueBadge("2026-12-21", ref)).toEqual({ label: "D+2 지남", tone: "overdue" });
    expect(formatDueBadge("2026-12-23", ref)).toEqual({ label: "오늘", tone: "today" });
    expect(formatDueBadge("2026-12-24", ref)).toEqual({ label: "내일", tone: "soon" });
    expect(formatDueBadge("2027-01-10", ref)).toEqual({ label: "1월 10일", tone: "future" });
  });

  it("filters smart views, counts, reorder, and streak accurately", () => {
    const todos: TodoItem[] = [
      {
        id: "1",
        title: "오늘 할 일",
        done: false,
        important: true,
        note: "",
        due_date: "2026-12-23",
        tags: ["출시"],
        subtasks: [],
        created_at: "2026-12-23T09:00:00",
        completed_at: null,
      },
      {
        id: "2",
        title: "내일 일정",
        done: false,
        important: false,
        note: "",
        due_date: "2026-12-24",
        tags: ["회의"],
        subtasks: [],
        created_at: "2026-12-23T09:05:00",
        completed_at: null,
      },
      {
        id: "3",
        title: "어제 완료",
        done: true,
        important: false,
        note: "",
        due_date: "2026-12-22",
        tags: [],
        subtasks: [],
        created_at: "2026-12-22T09:00:00",
        completed_at: "2026-12-22T18:00:00",
      },
      {
        id: "4",
        title: "오늘 완료",
        done: true,
        important: false,
        note: "",
        due_date: "2026-12-23",
        tags: [],
        subtasks: [],
        created_at: "2026-12-23T08:00:00",
        completed_at: "2026-12-23T10:00:00",
      },
    ];

    expect(filterTasksForView(todos, "today", "2026-12-23").map((t) => t.id)).toEqual(["1", "4"]);
    expect(filterTasksForView(todos, "upcoming", "2026-12-23").map((t) => t.id)).toEqual(["2"]);
    expect(filterTasksForView(todos, "important", "2026-12-23").map((t) => t.id)).toEqual(["1"]);
    expect(filterTasksForView(todos, "tag:출시", "2026-12-23").map((t) => t.id)).toEqual(["1"]);

    const counts = computeSidebarCounts(todos, [], "2026-12-23");
    expect(counts).toEqual({ today: 1, upcoming: 1, important: 1, all: 2, done: 2, memo: 0 });

    expect(reorderTodos(todos, "2", "1").map((t) => t.id)).toEqual(["2", "1", "3", "4"]);
    expect(computeCompletionStreak(todos, new Date(2026, 11, 23))).toBe(2);
  });
});

describe("Markdown parser & checklist toggling", () => {
  it("parses headings, code blocks, checklists, and toggles checklist lines", () => {
    const md = "# 제목\n- [ ] 첫 항목\n- [x] 완료 항목\n**굵게** `코드`";
    const blocks = parseMarkdown(md);
    expect(blocks[0].type).toBe("heading");
    expect(blocks[1]).toMatchObject({ type: "check", checked: false, lineIndex: 1 });
    expect(blocks[2]).toMatchObject({ type: "check", checked: true, lineIndex: 2 });

    const toggled = toggleMarkdownChecklistLine(md, 1);
    expect(toggled).toContain("- [x] 첫 항목");

    const memo: MemoItem = {
      id: "m1",
      title: "회의록",
      content: md,
      pinned: true,
      tags: ["기획"],
      created_at: "2026-12-23T10:00:00",
      updated_at: "2026-12-23T10:00:00",
    };
    expect(memoToMarkdown(memo)).toContain("# 회의록\n#기획");
  });
});

describe("Electron DesktopStorage & Legacy Migration", () => {
  it("migrates legacy ~/.local/share/desktop-todo JSON files cleanly and persists atomically", () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "todo-desktop-test-"));
    const legacyDir = path.join(tmpRoot, "legacy");
    const appDir = path.join(tmpRoot, "app");
    fs.mkdirSync(legacyDir, { recursive: true });

    fs.writeFileSync(
      path.join(legacyDir, "todos.json"),
      JSON.stringify({
        version: 2,
        items: [{ id: "leg1", title: "기존 리눅스 작업", done: false, important: true, tags: ["업무"] }],
      }),
    );
    fs.writeFileSync(
      path.join(legacyDir, "memos.json"),
      JSON.stringify({
        version: 2,
        items: [{ id: "mem1", title: "기존 메모", content: "본문", pinned: true, tags: ["메모"] }],
      }),
    );
    fs.writeFileSync(
      path.join(legacyDir, "focus_sessions.json"),
      JSON.stringify({
        version: 1,
        sessions: [{ id: "fs1", duration_minutes: 25, task_title: "기존 리눅스 작업" }],
      }),
    );

    const store = new DesktopStorage(appDir);
    const res = store.tryImportLegacyData(legacyDir);
    expect(res.imported).toBe(true);
    expect(res.todos).toBe(1);
    expect(res.memos).toBe(1);
    expect(res.sessions).toBe(1);

    const reloaded = store.loadWorkspace();
    expect(reloaded.todos[0].title).toBe("기존 리눅스 작업");
    expect(reloaded.memos[0].title).toBe("기존 메모");
    expect(reloaded.sessions[0].duration_minutes).toBe(25);

    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });
});
