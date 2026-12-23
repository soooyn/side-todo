import React, { useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Calendar,
  Check,
  CheckSquare,
  ListChecks,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import type { NavView, TodoItem } from "../types/models";
import {
  addDaysIso,
  filterTasksForView,
  formatDueBadge,
  toLocalDateIso,
} from "../lib/tasks";
import { TaskInspector } from "./TaskInspector";

interface TasksWorkspaceProps {
  view: NavView;
  isWide: boolean;
  todos: TodoItem[];
  counts: {
    today: number;
    upcoming: number;
    important: number;
    all: number;
    done: number;
  };
  tags: Array<{ name: string; count: number }>;
  selectedTaskId: string | null;
  composerInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectView: (view: NavView) => void;
  onSelectTask: (id: string | null) => void;
  onAddTask: (rawTitle: string, opts: { important: boolean; dueDate: string | null; extraTags: string[] }) => void;
  onUpdateTask: (id: string, patch: Partial<TodoItem>) => void;
  onToggleDone: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onClearDone: () => void;
  onReorder: (sourceId: string, targetId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
  onDeleteSubtask: (taskId: string, subId: string) => void;
  onStartFocus: (taskId: string) => void;
}

type DueMode = "auto" | "today" | "tomorrow" | "none";

export const TasksWorkspace: React.FC<TasksWorkspaceProps> = ({
  view,
  isWide,
  todos,
  counts,
  tags,
  selectedTaskId,
  composerInputRef,
  onSelectView,
  onSelectTask,
  onAddTask,
  onUpdateTask,
  onToggleDone,
  onDeleteTask,
  onClearDone,
  onReorder,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onStartFocus,
}) => {
  const [draft, setDraft] = useState("");
  const [draftImportant, setDraftImportant] = useState(false);
  const [dueMode, setDueMode] = useState<DueMode>("auto");
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const draggingIdRef = useRef<string | null>(null);

  const visibleTasks = useMemo(() => filterTasksForView(todos, view), [todos, view]);
  const activeTasks = useMemo(() => visibleTasks.filter((t) => !t.done), [visibleTasks]);
  const doneTasks = useMemo(() => visibleTasks.filter((t) => t.done), [visibleTasks]);
  const selectedTask = todos.find((t) => t.id === selectedTaskId) ?? null;

  const effectiveDueDate = (): string | null => {
    if (dueMode === "today") return toLocalDateIso();
    if (dueMode === "tomorrow") return addDaysIso(1);
    if (dueMode === "none") return null;
    if (view === "today") return toLocalDateIso();
    if (view === "upcoming") return addDaysIso(1);
    return null;
  };

  const effDue = effectiveDueDate();
  const dueChipLabel =
    effDue === toLocalDateIso() ? "오늘" : effDue === addDaysIso(1) ? "내일" : "기한없음";

  const cycleDueMode = () => {
    if (effDue === toLocalDateIso()) setDueMode("tomorrow");
    else if (effDue === addDaysIso(1)) setDueMode("none");
    else setDueMode("today");
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    const extraTags = view.startsWith("tag:") ? [view.slice(4)] : [];
    onAddTask(cleaned, {
      important: draftImportant || view === "important",
      dueDate: effDue,
      extraTags,
    });
    setDraft("");
    setDraftImportant(false);
    setDueMode("auto");
  };

  const filters: Array<{ id: NavView; label: string; count: number }> = [
    { id: "today", label: "오늘", count: counts.today },
    { id: "upcoming", label: "예정", count: counts.upcoming },
    { id: "important", label: "중요", count: counts.important },
    { id: "all", label: "전체", count: counts.all },
    { id: "done", label: "완료", count: counts.done },
  ];

  const renderTaskCard = (item: TodoItem) => {
    const due = formatDueBadge(item.due_date);
    const subDone = item.subtasks.filter((s) => s.done).length;
    const isSelected = item.id === selectedTaskId;

    return (
      <div
        key={item.id}
        className={`task-card ${item.done ? "done" : ""} ${item.important ? "important" : ""} ${isSelected ? "selected" : ""} ${dragOverId === item.id ? "drag-over" : ""}`}
        draggable
        onDragStart={() => {
          draggingIdRef.current = item.id;
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (draggingIdRef.current && draggingIdRef.current !== item.id) {
            setDragOverId(item.id);
          }
        }}
        onDragLeave={() => {
          if (dragOverId === item.id) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOverId(null);
          if (draggingIdRef.current && draggingIdRef.current !== item.id) {
            onReorder(draggingIdRef.current, item.id);
          }
          draggingIdRef.current = null;
        }}
        onDragEnd={() => {
          draggingIdRef.current = null;
          setDragOverId(null);
        }}
        onClick={() => onSelectTask(isSelected && isWide ? null : item.id)}
      >
        <button
          className={`task-check ${item.done ? "checked" : ""} ${item.important ? "important" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone(item.id);
          }}
          aria-label="완료 체크"
        >
          <Check size={12.5} strokeWidth={3} />
        </button>

        <div className="task-content">
          <div className="task-title">{item.title}</div>

          {(due.label || item.subtasks.length > 0 || item.tags.length > 0) && (
            <div className="task-meta">
              {due.label && (
                <span className={`meta-badge tabular ${due.tone}`}>
                  <Calendar size={10.5} />
                  {due.label}
                </span>
              )}
              {item.subtasks.length > 0 && (
                <span className="meta-badge tabular">
                  <CheckSquare size={10.5} />
                  {subDone}/{item.subtasks.length}
                </span>
              )}
              {item.tags.map((tg) => (
                <span key={tg} className="meta-badge">
                  #{tg}
                </span>
              ))}
            </div>
          )}

          {item.note.trim() && (
            <div className="task-note-snippet">{item.note.trim().split(/\r?\n/)[0]}</div>
          )}
        </div>

        <div className="task-card-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className="icon-btn"
            style={{ width: 25, height: 25 }}
            onClick={() => onUpdateTask(item.id, { important: !item.important })}
            title="중요 표시"
          >
            <Star
              size={14}
              strokeWidth={1.8}
              fill={item.important ? "var(--important)" : "none"}
              color={item.important ? "var(--important)" : "currentColor"}
            />
          </button>
          <button
            className="icon-btn danger"
            style={{ width: 25, height: 25 }}
            onClick={() => onDeleteTask(item.id)}
            title="삭제"
          >
            <Trash2 size={13.5} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="workspace">
      <div className="tasks-main">
        <div className="filter-strip" role="tablist" aria-label="스마트 필터">
          {filters.map((f) => {
            const active = view === f.id;
            return (
              <button
                key={f.id}
                className={`filter-pill ${active ? "active" : ""}`}
                onClick={() => onSelectView(f.id)}
              >
                <span>{f.label}</span>
                {f.count > 0 && <span className="filter-pill-count tabular">{f.count}</span>}
              </button>
            );
          })}
        </div>

        {tags.length > 0 && (
          <div className="tag-strip" aria-label="태그 필터">
            {tags.slice(0, 8).map((t) => {
              const id: NavView = `tag:${t.name}`;
              const active = view.toLowerCase() === id.toLowerCase();
              return (
                <button
                  key={t.name}
                  className={`tag-filter-pill ${active ? "active" : ""}`}
                  onClick={() => onSelectView(active ? "today" : id)}
                >
                  #{t.name}
                </button>
              );
            })}
          </div>
        )}

        <form className="composer-wrap" onSubmit={handleSubmit}>
          <div className="composer">
            <Plus size={16} strokeWidth={2.2} color="var(--text-tertiary)" />
            <input
              ref={composerInputRef}
              className="composer-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="새 할 일 추가... (#태그)"
            />
            <button
              type="button"
              className={`composer-chip ${effDue ? "active" : ""}`}
              onClick={cycleDueMode}
              title="마감일 전환 (오늘 / 내일 / 기한없음)"
            >
              {dueChipLabel}
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              onClick={() => setDraftImportant((v) => !v)}
              title="중요 표시"
            >
              <Star
                size={14.5}
                strokeWidth={1.8}
                fill={draftImportant ? "var(--important)" : "none"}
                color={draftImportant ? "var(--important)" : "currentColor"}
              />
            </button>
            {draft.trim() && (
              <button type="submit" className="composer-submit" title="추가 (Enter)">
                <ArrowUp size={15} strokeWidth={2.4} />
              </button>
            )}
          </div>
        </form>

        <div className="task-list-scroll">
          {visibleTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <ListChecks size={22} strokeWidth={1.8} />
              </div>
              <p className="empty-title">
                {view === "today"
                  ? "오늘 할 일이 비어 있어요"
                  : view === "done"
                    ? "아직 완료한 항목이 없어요"
                    : "표시할 할 일이 없어요"}
              </p>
              <p className="empty-desc">
                위 입력창에 가볍게 적어두고 Enter를 누르세요. 카드를 누르면 상세 메모와 하위 체크리스트를 적을 수 있어요.
              </p>
            </div>
          ) : view === "done" ? (
            <>
              <div className="section-sep" style={{ marginTop: 2 }}>
                <span>완료됨 ({doneTasks.length})</span>
                <button className="clear-done-link" onClick={onClearDone}>
                  모두 비우기
                </button>
              </div>
              {doneTasks.map(renderTaskCard)}
            </>
          ) : (
            <>
              {activeTasks.map(renderTaskCard)}
              {doneTasks.length > 0 && (
                <>
                  <div className="section-sep">
                    <span>완료됨 ({doneTasks.length})</span>
                    <button className="clear-done-link" onClick={onClearDone}>
                      비우기
                    </button>
                  </div>
                  {doneTasks.map(renderTaskCard)}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {selectedTask && (
        <TaskInspector
          task={selectedTask}
          isWide={isWide}
          onUpdate={onUpdateTask}
          onToggleDone={onToggleDone}
          onDelete={onDeleteTask}
          onAddSubtask={onAddSubtask}
          onToggleSubtask={onToggleSubtask}
          onDeleteSubtask={onDeleteSubtask}
          onStartFocus={onStartFocus}
          onClose={() => onSelectTask(null)}
        />
      )}
    </div>
  );
};
