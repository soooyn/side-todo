import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Layers,
  Palette,
  PanelRight,
  Search,
  Star,
  Sun,
  Timer,
} from "lucide-react";
import type { MemoItem, NavView, ThemeId, TodoItem } from "../types/models";
import { getMemoDisplayTitle } from "../lib/tasks";

interface CommandPaletteProps {
  todos: TodoItem[];
  memos: MemoItem[];
  isWeb?: boolean;
  onClose: () => void;
  onSelectView: (view: NavView) => void;
  onOpenTask: (taskId: string) => void;
  onOpenMemo: (memoId: string) => void;
  onCreateMemo: () => void;
  onSetTheme: (theme: ThemeId) => void;
  onSnapToSide: () => void;
  onExportBackup: () => void;
}

interface PaletteEntry {
  id: string;
  title: string;
  kind: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  todos,
  memos,
  isWeb = false,
  onClose,
  onSelectView,
  onOpenTask,
  onOpenMemo,
  onCreateMemo,
  onSetTheme,
  onSnapToSide,
  onExportBackup,
}) => {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const entries = useMemo<PaletteEntry[]>(() => {
    const base: PaletteEntry[] = [
      { id: "v-today", title: "오늘 할 일", kind: "뷰", icon: <Sun size={15} />, run: () => onSelectView("today") },
      { id: "v-upcoming", title: "예정된 일정", kind: "뷰", icon: <Calendar size={15} />, run: () => onSelectView("upcoming") },
      { id: "v-important", title: "중요 작업", kind: "뷰", icon: <Star size={15} />, run: () => onSelectView("important") },
      { id: "v-all", title: "전체 할 일", kind: "뷰", icon: <Layers size={15} />, run: () => onSelectView("all") },
      { id: "v-memo", title: "메모장", kind: "탭", icon: <FileText size={15} />, run: () => onSelectView("memo") },
      { id: "v-focus", title: "집중 타이머", kind: "탭", icon: <Timer size={15} />, run: () => onSelectView("focus") },
      { id: "v-insights", title: "주간 통계", kind: "탭", icon: <BarChart3 size={15} />, run: () => onSelectView("insights") },
      { id: "a-new-memo", title: "새 메모 작성", kind: "동작", icon: <FilePlus2 size={15} />, run: onCreateMemo },
      ...(!isWeb
        ? [{ id: "a-snap", title: "화면 오른쪽 사이드에 정렬", kind: "창", icon: <PanelRight size={15} />, run: onSnapToSide }]
        : []),
      { id: "a-backup", title: "전체 데이터 JSON 백업", kind: "동작", icon: <Download size={15} />, run: onExportBackup },
      { id: "t-linen", title: "테마: 리넨 (따뜻한 로즈)", kind: "테마", icon: <Palette size={15} />, run: () => onSetTheme("linen") },
      { id: "t-latte", title: "테마: 라떼 (캐러멜)", kind: "테마", icon: <Palette size={15} />, run: () => onSetTheme("latte") },
      { id: "t-matcha", title: "테마: 말차 (세이지)", kind: "테마", icon: <Palette size={15} />, run: () => onSetTheme("matcha") },
      { id: "t-espresso", title: "테마: 에스프레소 (다크)", kind: "테마", icon: <Palette size={15} />, run: () => onSetTheme("espresso") },
    ];

    const taskItems: PaletteEntry[] = todos.map((t) => ({
      id: `task-${t.id}`,
      title: t.title,
      kind: t.done ? "완료" : "할 일",
      icon: <CheckCircle2 size={15} />,
      run: () => onOpenTask(t.id),
    }));

    const memoItems: PaletteEntry[] = memos.map((m) => ({
      id: `memo-${m.id}`,
      title: getMemoDisplayTitle(m),
      kind: "메모",
      icon: <FileText size={15} />,
      run: () => onOpenMemo(m.id),
    }));

    const all = [...taskItems, ...memoItems, ...base];
    const q = query.trim().toLowerCase();
    if (!q) return [...base.slice(0, 7), ...taskItems.slice(0, 5), ...memoItems.slice(0, 3)];
    return all.filter(
      (item) => item.title.toLowerCase().includes(q) || item.kind.toLowerCase().includes(q),
    );
  }, [todos, memos, isWeb, query, onSelectView, onOpenTask, onOpenMemo, onCreateMemo, onSetTheme, onSnapToSide, onExportBackup]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const execute = (entry?: PaletteEntry) => {
    if (!entry) return;
    entry.run();
    onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="palette-box" onMouseDown={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Search size={15} />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIdx((i) => Math.min(entries.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                execute(entries[selectedIdx]);
              }
            }}
            placeholder="할 일, 메모, 테마 검색..."
          />
          <span className="kbd-chip">ESC</span>
        </div>

        <div className="palette-list">
          {entries.length === 0 ? (
            <div style={{ padding: "22px 12px", textAlign: "center", color: "var(--text-tertiary)", fontSize: 12.5 }}>
              일치하는 항목이 없어요.
            </div>
          ) : (
            entries.slice(0, 14).map((item, idx) => (
              <button
                key={item.id}
                className={`palette-item ${idx === selectedIdx ? "selected" : ""}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => execute(item)}
              >
                <span className="palette-item-left">
                  <span style={{ color: "var(--text-secondary)", display: "inline-flex" }}>{item.icon}</span>
                  <span className="palette-item-title">{item.title}</span>
                </span>
                <span className="palette-item-kind">{item.kind}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
