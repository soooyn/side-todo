import type { FocusSession, MemoItem, NavView, TodoItem } from "../types/models";

const TAG_REGEX = /(?:^|\s)#([^\s#,.:;!?/\\]{1,24})/g;

export function createId(prefix = ""): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return prefix ? `${prefix}_${rand}` : rand;
}

export function nowIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function toLocalDateIso(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysIso(days: number, base: Date = new Date()): string {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toLocalDateIso(next);
}

export function formatHeaderDate(d: Date = new Date()): string {
  const weekdays = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${weekdays[d.getDay()]}`;
}

export function formatShortTimestamp(iso: string): string {
  if (!iso) return "";
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return iso.slice(0, 10);
  const [, y, m, day, hh, mm] = match;
  const today = toLocalDateIso();
  if (`${y}-${m}-${day}` === today) {
    return `오늘 ${hh}:${mm}`;
  }
  return `${Number(m)}월 ${Number(day)}일 ${hh}:${mm}`;
}

export function parseInlineTags(rawText: string): { title: string; tags: string[] } {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const match of rawText.matchAll(TAG_REGEX)) {
    const tag = match[1].trim();
    const low = tag.toLowerCase();
    if (tag && !seen.has(low)) {
      tags.push(tag);
      seen.add(low);
    }
  }
  const cleaned = rawText.replace(TAG_REGEX, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return { title: rawText.replace(/\s+/g, " ").trim(), tags };
  }
  return { title: cleaned, tags };
}

export function mergeUniqueTags(existing: string[], extra: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...existing, ...extra]) {
    const cleaned = raw.trim().replace(/^#+/, "").trim().slice(0, 24);
    const low = cleaned.toLowerCase();
    if (cleaned && !seen.has(low)) {
      out.push(cleaned);
      seen.add(low);
    }
  }
  return out;
}

export interface DueBadge {
  label: string;
  tone: "overdue" | "today" | "soon" | "future" | "";
}

export function formatDueBadge(dueDate: string | null, refDate: Date = new Date()): DueBadge {
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return { label: "", tone: "" };
  }
  const [y, m, d] = dueDate.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const ref = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  const delta = Math.round((target.getTime() - ref.getTime()) / 86_400_000);

  if (delta < 0) return { label: `D+${Math.abs(delta)} 지남`, tone: "overdue" };
  if (delta === 0) return { label: "오늘", tone: "today" };
  if (delta === 1) return { label: "내일", tone: "soon" };
  if (delta <= 7) return { label: `D-${delta} (${m}/${d})`, tone: "soon" };
  return { label: `${m}월 ${d}일`, tone: "future" };
}

export function isOverdue(item: TodoItem, refIso: string = toLocalDateIso()): boolean {
  return !item.done && Boolean(item.due_date && item.due_date < refIso);
}

export function filterTasksForView(
  todos: TodoItem[],
  view: NavView,
  refIso: string = toLocalDateIso(),
): TodoItem[] {
  const activeSort = (a: TodoItem, b: TodoItem): number => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return 0;
  };

  if (view === "today") {
    return todos
      .filter((t) => {
        if (t.done) {
          return t.completed_at?.slice(0, 10) === refIso || t.due_date === refIso;
        }
        return t.due_date === refIso || (t.due_date !== null && t.due_date < refIso);
      })
      .sort(activeSort);
  }
  if (view === "upcoming") {
    return todos
      .filter((t) => !t.done && t.due_date !== null && t.due_date > refIso)
      .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
  }
  if (view === "important") {
    return todos.filter((t) => t.important).sort(activeSort);
  }
  if (view === "done") {
    return todos
      .filter((t) => t.done)
      .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  }
  if (view.startsWith("tag:")) {
    const tagLow = view.slice(4).toLowerCase();
    return todos
      .filter((t) => t.tags.some((tg) => tg.toLowerCase() === tagLow))
      .sort(activeSort);
  }
  return [...todos].sort(activeSort);
}

export function computeSidebarCounts(todos: TodoItem[], memos: MemoItem[], refIso = toLocalDateIso()) {
  let today = 0;
  let upcoming = 0;
  let important = 0;
  let all = 0;
  let done = 0;

  for (const t of todos) {
    if (t.done) {
      done += 1;
      continue;
    }
    all += 1;
    if (t.important) important += 1;
    if (t.due_date && t.due_date <= refIso) today += 1;
    if (t.due_date && t.due_date > refIso) upcoming += 1;
  }

  return {
    today,
    upcoming,
    important,
    all,
    done,
    memo: memos.length,
  };
}

export function collectTags(todos: TodoItem[], memos: MemoItem[]): Array<{ name: string; count: number }> {
  const map = new Map<string, { name: string; count: number }>();
  for (const t of todos) {
    for (const tag of t.tags) {
      const low = tag.toLowerCase();
      const entry = map.get(low) ?? { name: tag, count: 0 };
      if (!t.done) entry.count += 1;
      map.set(low, entry);
    }
  }
  for (const m of memos) {
    for (const tag of m.tags) {
      const low = tag.toLowerCase();
      if (!map.has(low)) {
        map.set(low, { name: tag, count: 0 });
      }
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function reorderTodos(todos: TodoItem[], sourceId: string, targetId: string): TodoItem[] {
  if (sourceId === targetId) return todos;
  const fromIdx = todos.findIndex((t) => t.id === sourceId);
  const toIdx = todos.findIndex((t) => t.id === targetId);
  if (fromIdx < 0 || toIdx < 0) return todos;
  const copy = [...todos];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}

export function getMemoDisplayTitle(memo: MemoItem): string {
  const explicit = memo.title.replace(/\s+/g, " ").trim();
  if (explicit) return explicit;
  for (const line of memo.content.split(/\r?\n/)) {
    const cleaned = line.trim().replace(/^#+\s*/, "").trim();
    if (cleaned) return cleaned.length > 56 ? `${cleaned.slice(0, 55)}…` : cleaned;
  }
  return "제목 없는 메모";
}

export function getMemoPreview(memo: MemoItem): string {
  const hasExplicit = Boolean(memo.title.trim());
  const lines = memo.content
    .split(/\r?\n/)
    .map((l) =>
      l
        .trim()
        .replace(/^[-*#>\s]+/, "")
        .replace(/^\[[ xX]\]\s*/, "")
        .replace(/(\*\*|__|~~|`)/g, "")
        .trim(),
    )
    .filter(Boolean);
  const slice = hasExplicit ? lines : lines.slice(1);
  return slice.slice(0, 2).join(" ");
}

export function memoToMarkdown(memo: MemoItem): string {
  const lines = [`# ${getMemoDisplayTitle(memo)}`];
  if (memo.tags.length > 0) {
    lines.push(memo.tags.map((t) => `#${t}`).join(" "));
  }
  lines.push("");
  lines.push(memo.content.trimEnd());
  return `${lines.join("\n").trimEnd()}\n`;
}

export interface DaySeriesPoint {
  iso: string;
  label: string;
  isToday: boolean;
  value: number;
}

export function computeWeeklyCompletionSeries(todos: TodoItem[], ref: Date = new Date()): DaySeriesPoint[] {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const counts = new Map<string, number>();
  for (const t of todos) {
    if (t.done && t.completed_at) {
      const d = t.completed_at.slice(0, 10);
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
  }
  const points: DaySeriesPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dt = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + offset);
    const iso = toLocalDateIso(dt);
    points.push({
      iso,
      label: offset === 0 ? "오늘" : days[dt.getDay()],
      isToday: offset === 0,
      value: counts.get(iso) ?? 0,
    });
  }
  return points;
}

export function computeWeeklyFocusSeries(sessions: FocusSession[], ref: Date = new Date()): DaySeriesPoint[] {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const mins = new Map<string, number>();
  for (const s of sessions) {
    const d = s.completed_at.slice(0, 10);
    mins.set(d, (mins.get(d) ?? 0) + s.duration_minutes);
  }
  const points: DaySeriesPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dt = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + offset);
    const iso = toLocalDateIso(dt);
    points.push({
      iso,
      label: offset === 0 ? "오늘" : days[dt.getDay()],
      isToday: offset === 0,
      value: mins.get(iso) ?? 0,
    });
  }
  return points;
}

export function computeCompletionStreak(todos: TodoItem[], ref: Date = new Date()): number {
  const activeDates = new Set<string>();
  for (const t of todos) {
    if (t.done && t.completed_at) {
      activeDates.add(t.completed_at.slice(0, 10));
    }
  }
  if (activeDates.size === 0) return 0;

  let streak = 0;
  let cursor = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  if (!activeDates.has(toLocalDateIso(cursor))) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  while (activeDates.has(toLocalDateIso(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}
