import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  AppSettings,
  BackupPayload,
  FocusSession,
  MemoItem,
  SubTask,
  ThemeId,
  TodoItem,
  WindowMode,
  WorkspaceData,
} from "../src/types/models";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "linen",
  compact: false,
  alwaysOnTop: true,
  closeToTray: false,
  launchAtLogin: false,
  opacity: 0.98,
  windowMode: "side",
  activeView: "today",
  focusMinutes: 25,
};

const VALID_THEMES: Set<string> = new Set(["linen", "latte", "matcha", "espresso"]);

function mapLegacyTheme(raw?: string): ThemeId {
  if (!raw) return "linen";
  if (VALID_THEMES.has(raw)) return raw as ThemeId;
  const legacy: Record<string, ThemeId> = {
    paper: "linen",
    rose: "linen",
    cream: "linen",
    butter: "latte",
    sage: "matcha",
    obsidian: "espresso",
    midnight: "espresso",
    "dark-glass": "espresso",
  };
  return legacy[raw] ?? "linen";
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function normalizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of raw) {
    const cleaned = String(t ?? "").trim().replace(/^#+/, "").trim().slice(0, 24);
    const low = cleaned.toLowerCase();
    if (cleaned && !seen.has(low)) {
      out.push(cleaned);
      seen.add(low);
    }
  }
  return out;
}

export function sanitizeTodo(raw: unknown): TodoItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = String(obj.title ?? "").replace(/\s+/g, " ").trim();
  if (!title) return null;

  const subtasks: SubTask[] = [];
  if (Array.isArray(obj.subtasks)) {
    for (const st of obj.subtasks) {
      if (!st || typeof st !== "object") continue;
      const sObj = st as Record<string, unknown>;
      const sTitle = String(sObj.title ?? "").replace(/\s+/g, " ").trim();
      if (!sTitle) continue;
      subtasks.push({
        id: String(sObj.id || Math.random().toString(36).slice(2, 12)),
        title: sTitle,
        done: Boolean(sObj.done),
      });
    }
  }

  const dueRaw = typeof obj.due_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.due_date)
    ? obj.due_date
    : null;

  return {
    id: String(obj.id || Math.random().toString(36).slice(2, 14)),
    title,
    done: Boolean(obj.done),
    important: Boolean(obj.important),
    note: typeof obj.note === "string" ? obj.note : "",
    due_date: dueRaw,
    tags: normalizeTags(obj.tags),
    subtasks,
    created_at: typeof obj.created_at === "string" && obj.created_at ? obj.created_at : nowIso(),
    completed_at: typeof obj.completed_at === "string" && obj.completed_at ? obj.completed_at : null,
  };
}

export function sanitizeMemo(raw: unknown): MemoItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const created = typeof obj.created_at === "string" && obj.created_at ? obj.created_at : nowIso();
  return {
    id: String(obj.id || Math.random().toString(36).slice(2, 14)),
    title: typeof obj.title === "string" ? obj.title : "",
    content: typeof obj.content === "string" ? obj.content : "",
    pinned: Boolean(obj.pinned),
    tags: normalizeTags(obj.tags),
    created_at: created,
    updated_at: typeof obj.updated_at === "string" && obj.updated_at ? obj.updated_at : created,
  };
}

export function sanitizeSession(raw: unknown): FocusSession | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const mins = Number(obj.duration_minutes);
  if (!Number.isFinite(mins) || mins <= 0) return null;
  return {
    id: String(obj.id || Math.random().toString(36).slice(2, 14)),
    duration_minutes: Math.round(mins),
    task_id: typeof obj.task_id === "string" && obj.task_id ? obj.task_id : null,
    task_title: typeof obj.task_title === "string" ? obj.task_title : "",
    completed_at: typeof obj.completed_at === "string" && obj.completed_at ? obj.completed_at : nowIso(),
  };
}

export function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
  const obj = raw as Record<string, unknown>;
  const focusMinutes = Number(obj.focusMinutes ?? obj.focus_minutes ?? 25);
  const rawOpacity = Number(obj.opacity ?? 0.98);
  const opacity = Number.isFinite(rawOpacity) ? Math.min(1, Math.max(0.72, rawOpacity)) : 0.98;
  const windowMode: WindowMode = obj.windowMode === "wide" ? "wide" : "side";

  // If migrating from an older wide-only settings file without windowMode, reset to compact side companion
  const hasExplicitWindowMode = obj.windowMode === "side" || obj.windowMode === "wide";
  const windowBounds =
    hasExplicitWindowMode && obj.windowBounds && typeof obj.windowBounds === "object"
      ? (obj.windowBounds as AppSettings["windowBounds"])
      : undefined;

  return {
    theme: mapLegacyTheme(typeof obj.theme === "string" ? obj.theme : undefined),
    compact: Boolean(obj.compact),
    alwaysOnTop: obj.alwaysOnTop !== undefined ? Boolean(obj.alwaysOnTop) : true,
    closeToTray: Boolean(obj.closeToTray),
    launchAtLogin: Boolean(obj.launchAtLogin),
    opacity,
    windowMode,
    activeView: typeof obj.activeView === "string" ? (obj.activeView as AppSettings["activeView"]) : "today",
    focusMinutes: Number.isFinite(focusMinutes) && focusMinutes >= 5 && focusMinutes <= 180 ? Math.round(focusMinutes) : 25,
    windowBounds,
  };
}

function readJsonSafe(filePath: string): unknown | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, filePath);
}

export function getLegacyLinuxDataDir(): string {
  const xdg = process.env.XDG_DATA_HOME;
  const base = xdg && xdg.trim() ? xdg : path.join(os.homedir(), ".local", "share");
  return path.join(base, "desktop-todo");
}

function parseTodosPayload(payload: unknown): TodoItem[] {
  const arr = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).items)
      ? ((payload as Record<string, unknown>).items as unknown[])
      : [];
  return arr.map(sanitizeTodo).filter((x): x is TodoItem => x !== null);
}

function parseMemosPayload(payload: unknown): MemoItem[] {
  const arr = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).items)
      ? ((payload as Record<string, unknown>).items as unknown[])
      : [];
  return arr.map(sanitizeMemo).filter((x): x is MemoItem => x !== null);
}

function parseSessionsPayload(payload: unknown): FocusSession[] {
  const arr = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).sessions)
      ? ((payload as Record<string, unknown>).sessions as unknown[])
      : [];
  return arr.map(sanitizeSession).filter((x): x is FocusSession => x !== null);
}

export class DesktopStorage {
  readonly dataDir: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  private file(name: string): string {
    return path.join(this.dataDir, name);
  }

  loadWorkspace(): WorkspaceData {
    const todosPath = this.file("todos.json");
    const memosPath = this.file("memos.json");
    const sessionsPath = this.file("focus_sessions.json");
    const settingsPath = this.file("settings.json");

    const hasOwnData = fs.existsSync(todosPath) || fs.existsSync(memosPath) || fs.existsSync(settingsPath);
    if (!hasOwnData) {
      const migrated = this.tryImportLegacyData();
      if (migrated.imported && migrated.data) {
        return { ...migrated.data, importedFromLegacy: true };
      }
    }

    const todos = parseTodosPayload(readJsonSafe(todosPath));
    const memos = parseMemosPayload(readJsonSafe(memosPath));
    const sessions = parseSessionsPayload(readJsonSafe(sessionsPath));
    const settings = sanitizeSettings(readJsonSafe(settingsPath));

    return { todos, memos, sessions, settings };
  }

  saveTodos(todos: TodoItem[]): void {
    const clean = todos.map(sanitizeTodo).filter((x): x is TodoItem => x !== null);
    writeJsonAtomic(this.file("todos.json"), { version: 3, items: clean });
  }

  saveMemos(memos: MemoItem[]): void {
    const clean = memos.map(sanitizeMemo).filter((x): x is MemoItem => x !== null);
    writeJsonAtomic(this.file("memos.json"), { version: 3, items: clean });
  }

  saveSessions(sessions: FocusSession[]): void {
    const clean = sessions.map(sanitizeSession).filter((x): x is FocusSession => x !== null);
    writeJsonAtomic(this.file("focus_sessions.json"), { version: 2, sessions: clean });
  }

  saveSettings(settings: AppSettings): void {
    writeJsonAtomic(this.file("settings.json"), sanitizeSettings(settings));
  }

  tryImportLegacyData(legacyDir = getLegacyLinuxDataDir()): {
    imported: boolean;
    todos: number;
    memos: number;
    sessions: number;
    data?: WorkspaceData;
  } {
    if (!fs.existsSync(legacyDir)) {
      return { imported: false, todos: 0, memos: 0, sessions: 0 };
    }
    const legacyTodos = parseTodosPayload(readJsonSafe(path.join(legacyDir, "todos.json")));
    const legacyMemos = parseMemosPayload(readJsonSafe(path.join(legacyDir, "memos.json")));
    const legacySessions = parseSessionsPayload(readJsonSafe(path.join(legacyDir, "focus_sessions.json")));
    const legacyCfg = readJsonSafe(path.join(legacyDir, "config.json"));

    if (legacyTodos.length === 0 && legacyMemos.length === 0 && legacySessions.length === 0) {
      return { imported: false, todos: 0, memos: 0, sessions: 0 };
    }

    const currentSettings = sanitizeSettings(readJsonSafe(this.file("settings.json")) ?? legacyCfg);
    this.saveTodos(legacyTodos);
    this.saveMemos(legacyMemos);
    this.saveSessions(legacySessions);
    this.saveSettings(currentSettings);

    return {
      imported: true,
      todos: legacyTodos.length,
      memos: legacyMemos.length,
      sessions: legacySessions.length,
      data: {
        todos: legacyTodos,
        memos: legacyMemos,
        sessions: legacySessions,
        settings: currentSettings,
      },
    };
  }

  parseBackupFile(filePath: string): BackupPayload {
    const parsed = readJsonSafe(filePath);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("유효한 JSON 백업 파일이 아닙니다.");
    }
    const obj = parsed as Record<string, unknown>;
    return {
      app: String(obj.app || "TODO"),
      version: String(obj.version || "3.1.0"),
      exported_at: String(obj.exported_at || nowIso()),
      todos: parseTodosPayload(obj.todos),
      memos: parseMemosPayload(obj.memos),
      focus_sessions: parseSessionsPayload(obj.focus_sessions),
    };
  }
}
