import React, { useState } from "react";
import { ArrowLeft, Check, Plus, Star, Timer, Trash2, X } from "lucide-react";
import type { TodoItem } from "../types/models";
import { addDaysIso, formatShortTimestamp, mergeUniqueTags, toLocalDateIso } from "../lib/tasks";

interface TaskInspectorProps {
  task: TodoItem;
  isWide: boolean;
  onUpdate: (id: string, patch: Partial<TodoItem>) => void;
  onToggleDone: (id: string) => void;
  onDelete: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
  onDeleteSubtask: (taskId: string, subId: string) => void;
  onStartFocus: (taskId: string) => void;
  onClose: () => void;
}

export const TaskInspector: React.FC<TaskInspectorProps> = ({
  task,
  isWide,
  onUpdate,
  onToggleDone,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onStartFocus,
  onClose,
}) => {
  const [tagDraft, setTagDraft] = useState("");
  const [subDraft, setSubDraft] = useState("");

  const today = toLocalDateIso();
  const tomorrow = addDaysIso(1);
  const nextWeek = addDaysIso(7);
  const doneSubCount = task.subtasks.filter((s) => s.done).length;

  const commitTag = () => {
    const cleaned = tagDraft.trim().replace(/^#+/, "");
    if (!cleaned) return;
    onUpdate(task.id, { tags: mergeUniqueTags(task.tags, [cleaned]) });
    setTagDraft("");
  };

  const commitSubtask = () => {
    const cleaned = subDraft.trim();
    if (!cleaned) return;
    onAddSubtask(task.id, cleaned);
    setSubDraft("");
  };

  return (
    <aside className="inspector" aria-label="작업 상세">
      <div className="inspector-topbar">
        {isWide ? (
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-secondary)", paddingLeft: 4 }}>
            작업 상세
          </span>
        ) : (
          <button className="back-pill-btn" onClick={onClose}>
            <ArrowLeft size={14.5} strokeWidth={2} />
            <span>목록으로</span>
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <button
            className="icon-btn"
            onClick={() => onUpdate(task.id, { important: !task.important })}
            title={task.important ? "중요 해제" : "중요 표시"}
          >
            <Star
              size={15.5}
              strokeWidth={1.8}
              fill={task.important ? "var(--important)" : "none"}
              color={task.important ? "var(--important)" : "currentColor"}
            />
          </button>
          <button className="icon-btn danger" onClick={() => onDelete(task.id)} title="작업 삭제">
            <Trash2 size={15} strokeWidth={1.8} />
          </button>
          {isWide && (
            <button className="icon-btn" onClick={onClose} title="닫기 (Esc)">
              <X size={15.5} strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      <div className="inspector-body">
        <div className="inspector-title-card">
          <button
            className={`task-check ${task.done ? "checked" : ""} ${task.important ? "important" : ""}`}
            onClick={() => onToggleDone(task.id)}
            aria-label="완료 전환"
            style={{ marginTop: 2 }}
          >
            <Check size={12.5} strokeWidth={3} />
          </button>
          <input
            className="inspector-title-input"
            value={task.title}
            onChange={(e) => onUpdate(task.id, { title: e.target.value })}
            placeholder="할 일 제목"
          />
        </div>

        <div className="inspector-card">
          <div className="inspector-label">마감일</div>
          <div className="chip-row">
            <button
              className={`date-chip ${task.due_date === today ? "active" : ""}`}
              onClick={() => onUpdate(task.id, { due_date: today })}
            >
              오늘
            </button>
            <button
              className={`date-chip ${task.due_date === tomorrow ? "active" : ""}`}
              onClick={() => onUpdate(task.id, { due_date: tomorrow })}
            >
              내일
            </button>
            <button
              className={`date-chip ${task.due_date === nextWeek ? "active" : ""}`}
              onClick={() => onUpdate(task.id, { due_date: nextWeek })}
            >
              +7일
            </button>
            <button
              className={`date-chip ${!task.due_date ? "active" : ""}`}
              onClick={() => onUpdate(task.id, { due_date: null })}
            >
              없음
            </button>
            <input
              type="date"
              className="date-native-input tabular"
              value={task.due_date ?? ""}
              onChange={(e) => onUpdate(task.id, { due_date: e.target.value || null })}
              aria-label="날짜 직접 선택"
            />
          </div>
        </div>

        <div className="inspector-card">
          <div className="inspector-label">
            <span>하위 작업</span>
            {task.subtasks.length > 0 && (
              <span className="tabular">
                {doneSubCount}/{task.subtasks.length}
              </span>
            )}
          </div>
          {task.subtasks.length > 0 && (
            <div className="subtask-list">
              {task.subtasks.map((st) => (
                <div key={st.id} className="subtask-item">
                  <button
                    className={`subtask-check ${st.done ? "checked" : ""}`}
                    onClick={() => onToggleSubtask(task.id, st.id)}
                    aria-label="하위 작업 완료"
                  >
                    <Check size={10} strokeWidth={3} />
                  </button>
                  <span className={`subtask-text ${st.done ? "done" : ""}`}>{st.title}</span>
                  <button
                    className="icon-btn danger"
                    style={{ width: 22, height: 22 }}
                    onClick={() => onDeleteSubtask(task.id, st.id)}
                    title="하위 작업 삭제"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 6 }}>
            <input
              className="inline-input"
              value={subDraft}
              onChange={(e) => setSubDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitSubtask();
                }
              }}
              placeholder="+ 하위 단계 추가 후 Enter..."
            />
            {subDraft.trim() && (
              <button className="icon-btn active" onClick={commitSubtask} title="추가">
                <Plus size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="inspector-card">
          <div className="inspector-label">태그</div>
          {task.tags.length > 0 && (
            <div className="chip-row">
              {task.tags.map((tg) => (
                <button
                  key={tg}
                  className="tag-chip-removable"
                  onClick={() => onUpdate(task.id, { tags: task.tags.filter((x) => x !== tg) })}
                  title="클릭하여 태그 제거"
                >
                  <span>#{tg}</span>
                  <X size={11} />
                </button>
              ))}
            </div>
          )}
          <input
            className="inline-input"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitTag();
              }
            }}
            placeholder="+ 태그 입력 후 Enter (예: 업무)"
          />
        </div>

        <div className="inspector-card">
          <div className="inspector-label">상세 메모</div>
          <textarea
            className="inspector-textarea"
            value={task.note}
            onChange={(e) => onUpdate(task.id, { note: e.target.value })}
            placeholder="할 일에 대한 설명, 링크, 참고 사항을 자유롭게 메모해 두세요..."
          />
        </div>
      </div>

      <div className="inspector-footer">
        <span className="meta-timestamp tabular">생성 {formatShortTimestamp(task.created_at)}</span>
        <button className="primary-btn" onClick={() => onStartFocus(task.id)}>
          <Timer size={14} strokeWidth={2} />
          <span>집중 시작</span>
        </button>
      </div>
    </aside>
  );
};
