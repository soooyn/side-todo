import React from "react";
import { Check, CheckCircle2, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import type { FocusSession, TodoItem } from "../types/models";
import { formatShortTimestamp, toLocalDateIso } from "../lib/tasks";

interface FocusWorkspaceProps {
  todos: TodoItem[];
  sessions: FocusSession[];
  presetMinutes: number;
  isBreak: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  linkedTaskId: string | null;
  onSelectPreset: (minutes: number, isBreak: boolean) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onCompleteEarly: () => void;
  onLinkTask: (taskId: string | null) => void;
  onToggleTaskDone: (taskId: string) => void;
}

const PRESETS = [
  { label: "25분", minutes: 25, isBreak: false },
  { label: "50분", minutes: 50, isBreak: false },
  { label: "5분 휴식", minutes: 5, isBreak: true },
  { label: "15분 휴식", minutes: 15, isBreak: true },
];

export const FocusWorkspace: React.FC<FocusWorkspaceProps> = ({
  todos,
  sessions,
  presetMinutes,
  isBreak,
  totalSeconds,
  remainingSeconds,
  running,
  linkedTaskId,
  onSelectPreset,
  onToggleRun,
  onReset,
  onCompleteEarly,
  onLinkTask,
  onToggleTaskDone,
}) => {
  const activeTodos = todos.filter((t) => !t.done);
  const linkedTask = todos.find((t) => t.id === linkedTaskId) ?? null;

  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  const mm = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const ss = String(remainingSeconds % 60).padStart(2, "0");

  const todayIso = toLocalDateIso();
  const todaySessions = sessions
    .filter((s) => s.completed_at.slice(0, 10) === todayIso)
    .slice()
    .reverse();
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.duration_minutes, 0);

  return (
    <div className="focus-workspace">
      <div className="focus-inner">
        <div className="chip-row" style={{ justifyContent: "center" }}>
          {PRESETS.map((p) => {
            const active = presetMinutes === p.minutes && isBreak === p.isBreak;
            return (
              <button
                key={p.label}
                className={`date-chip ${active ? "active" : ""}`}
                onClick={() => onSelectPreset(p.minutes, p.isBreak)}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="focus-ring-wrap">
          <svg width="204" height="204" viewBox="0 0 204 204">
            <circle
              cx="102"
              cy="102"
              r={radius}
              fill="none"
              stroke="var(--bg-pill)"
              strokeWidth="10"
            />
            <circle
              cx="102"
              cy="102"
              r={radius}
              fill="none"
              stroke={isBreak ? "var(--success)" : "var(--accent)"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 102 102)"
              style={{ transition: "stroke-dashoffset 280ms ease" }}
            />
          </svg>
          <div className="focus-ring-center">
            <span className="focus-clock tabular">
              {mm}:{ss}
            </span>
            <span className="focus-phase-label">
              {running ? (isBreak ? "휴식 중" : "집중 중") : isBreak ? "휴식 준비" : "시작 준비"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            className="primary-btn"
            style={{ height: 38, padding: "0 20px", fontSize: 13 }}
            onClick={onToggleRun}
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
            <span>{running ? "일시 정지" : "집중 시작"}</span>
          </button>
          <button className="secondary-btn" style={{ height: 38, padding: "0 12px" }} onClick={onReset} title="초기화">
            <RotateCcw size={14.5} />
          </button>
          {!isBreak && remainingSeconds < totalSeconds && (
            <button
              className="secondary-btn"
              style={{ height: 38 }}
              onClick={onCompleteEarly}
              title="완료로 기록"
            >
              <SkipForward size={14} />
              <span>기록</span>
            </button>
          )}
        </div>

        <div className="focus-linked-bar">
          <select
            className="focus-select"
            value={linkedTaskId ?? ""}
            onChange={(e) => onLinkTask(e.target.value || null)}
            aria-label="집중할 작업 선택"
          >
            <option value="">자유 집중 (작업 연결 안 함)</option>
            {activeTodos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
            {linkedTask && linkedTask.done && (
              <option value={linkedTask.id}>[완료됨] {linkedTask.title}</option>
            )}
          </select>
          {linkedTask && !linkedTask.done && (
            <button
              className="date-chip active"
              style={{ height: 26, flexShrink: 0 }}
              onClick={() => onToggleTaskDone(linkedTask.id)}
            >
              <Check size={12} />
              <span>완료</span>
            </button>
          )}
        </div>

        <div className="focus-history">
          <div className="inspector-label" style={{ padding: "0 2px" }}>
            <span>오늘 집중 기록</span>
            <span className="tabular" style={{ color: "var(--accent)" }}>
              {todayMinutes}분 · {todaySessions.length}세션
            </span>
          </div>
          {todaySessions.length === 0 ? (
            <div className="session-row" style={{ justifyContent: "center", color: "var(--text-tertiary)" }}>
              타이머를 마치면 오늘 집중 기록이 자동으로 쌓입니다
            </div>
          ) : (
            todaySessions.slice(0, 6).map((s) => (
              <div key={s.id} className="session-row">
                <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                  <CheckCircle2 size={14} color="var(--success)" style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      fontWeight: 600,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s.task_title || "자유 집중"}
                  </span>
                </div>
                <span className="tabular" style={{ fontWeight: 700, flexShrink: 0, color: "var(--text-secondary)" }}>
                  {s.duration_minutes}분 · {formatShortTimestamp(s.completed_at).replace(/^오늘 /, "")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
