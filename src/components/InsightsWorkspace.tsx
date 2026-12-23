import React, { useMemo } from "react";
import type { FocusSession, MemoItem, TodoItem } from "../types/models";
import {
  computeCompletionStreak,
  computeWeeklyCompletionSeries,
  computeWeeklyFocusSeries,
  toLocalDateIso,
} from "../lib/tasks";

interface InsightsWorkspaceProps {
  todos: TodoItem[];
  memos: MemoItem[];
  sessions: FocusSession[];
}

export const InsightsWorkspace: React.FC<InsightsWorkspaceProps> = ({ todos, memos, sessions }) => {
  const totalTasks = todos.length;
  const doneTasks = todos.filter((t) => t.done).length;
  const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const streak = useMemo(() => computeCompletionStreak(todos), [todos]);
  const taskSeries = useMemo(() => computeWeeklyCompletionSeries(todos), [todos]);
  const focusSeries = useMemo(() => computeWeeklyFocusSeries(sessions), [sessions]);

  const todayIso = toLocalDateIso();
  const todayFocusMin = sessions
    .filter((s) => s.completed_at.slice(0, 10) === todayIso)
    .reduce((acc, s) => acc + s.duration_minutes, 0);
  const totalFocusMin = sessions.reduce((acc, s) => acc + s.duration_minutes, 0);

  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - completionPct / 100);

  const maxTaskVal = Math.max(1, ...taskSeries.map((p) => p.value));
  const maxFocusVal = Math.max(1, ...focusSeries.map((p) => p.value));

  return (
    <div className="insights-workspace">
      <div className="kpi-grid">
        <div className="kpi-panel">
          <svg width="64" height="64" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
            <circle cx="32" cy="32" r={ringRadius} fill="none" stroke="var(--bg-pill)" strokeWidth="6.5" />
            <circle
              cx="32"
              cy="32"
              r={ringRadius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 32 32)"
            />
            <text
              x="32"
              y="36"
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="800"
              fill="var(--text-primary)"
              className="tabular"
            >
              {completionPct}%
            </text>
          </svg>
          <div>
            <div className="kpi-label">전체 완료율</div>
            <div className="kpi-value tabular">
              {doneTasks} / {totalTasks}
            </div>
            <div className="kpi-sub">남은 할 일 {totalTasks - doneTasks}개</div>
          </div>
        </div>

        <div className="kpi-sub-row">
          <div className="kpi-panel">
            <div>
              <div className="kpi-label">연속 달성</div>
              <div className="kpi-value tabular">{streak}일</div>
              <div className="kpi-sub">{streak > 0 ? "꾸준히 진행 중" : "오늘 시작해요"}</div>
            </div>
          </div>

          <div className="kpi-panel">
            <div>
              <div className="kpi-label">오늘 집중</div>
              <div className="kpi-value tabular">{todayFocusMin}분</div>
              <div className="kpi-sub tabular">
                누적 {totalFocusMin}분 · 메모 {memos.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-panel">
          <h2 className="chart-title">최근 7일 완료한 할 일</h2>
          <div className="bar-chart">
            {taskSeries.map((pt) => {
              const pct = pt.value > 0 ? Math.max(14, Math.round((pt.value / maxTaskVal) * 100)) : 5;
              return (
                <div key={pt.iso} className="bar-col">
                  <span className="bar-val tabular">{pt.value > 0 ? pt.value : ""}</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${pt.isToday && pt.value > 0 ? "today" : pt.value > 0 ? "has-val" : ""}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className={`bar-label ${pt.isToday ? "today" : ""}`}>{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-panel">
          <h2 className="chart-title">최근 7일 집중 시간 (분)</h2>
          <div className="bar-chart">
            {focusSeries.map((pt) => {
              const pct = pt.value > 0 ? Math.max(14, Math.round((pt.value / maxFocusVal) * 100)) : 5;
              return (
                <div key={pt.iso} className="bar-col">
                  <span className="bar-val tabular">{pt.value > 0 ? pt.value : ""}</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${pt.isToday && pt.value > 0 ? "today" : pt.value > 0 ? "has-val" : ""}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className={`bar-label ${pt.isToday ? "today" : ""}`}>{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
