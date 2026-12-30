import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CheckSquare,
  FileText,
  Keyboard,
  Search,
  Timer,
} from "lucide-react";
import type {
  AppSettings,
  BackupPayload,
  FocusSession,
  MemoItem,
  NavView,
  ThemeId,
  TodoItem,
} from "./types/models";
import { desktopClient } from "./lib/storageClient";
import {
  collectTags,
  computeSidebarCounts,
  createId,
  getMemoDisplayTitle,
  memoToMarkdown,
  mergeUniqueTags,
  nowIso,
  parseInlineTags,
  reorderTodos,
} from "./lib/tasks";
import { Titlebar } from "./components/Titlebar";
import { TasksWorkspace } from "./components/TasksWorkspace";
import { NotesWorkspace } from "./components/NotesWorkspace";
import { FocusWorkspace } from "./components/FocusWorkspace";
import { InsightsWorkspace } from "./components/InsightsWorkspace";
import { CommandPalette } from "./components/CommandPalette";
import { ShortcutsModal } from "./components/ShortcutsModal";

const DEFAULT_SETTINGS: AppSettings = {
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

interface UndoSnapshot {
  label: string;
  todos?: TodoItem[];
  memos?: MemoItem[];
}

export const App: React.FC = () => {
  const [loaded, setLoaded] = useState(false);
  const [platform, setPlatform] = useState<string>(() => (desktopClient.isElectron() ? "linux" : "web"));
  const [viewportWide, setViewportWide] = useState<boolean>(() => window.innerWidth >= 680);

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedMemoId, setSelectedMemoId] = useState<string | null>(null);
  const [memoEditorOpen, setMemoEditorOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [lastTaskView, setLastTaskView] = useState<NavView>("today");

  const [toast, setToast] = useState<{ message: string; undo?: UndoSnapshot } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [focusPreset, setFocusPreset] = useState(25);
  const [focusIsBreak, setFocusIsBreak] = useState(false);
  const [focusTotalSec, setFocusTotalSec] = useState(25 * 60);
  const [focusRemainingSec, setFocusRemainingSec] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  const composerInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string, undo?: UndoSnapshot) => {
    setToast({ message, undo });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const isWeb = platform === "web";
  const isWide = isWeb ? viewportWide && settings.windowMode === "wide" : viewportWide;

  // Track responsive side vs wide mode cleanly
  useEffect(() => {
    const onResize = () => setViewportWide(window.innerWidth >= 680);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([desktopClient.getPlatformInfo(), desktopClient.loadWorkspace()]).then(
      ([info, data]) => {
        if (!mounted) return;
        setPlatform(info.platform);
        setTodos(data.todos);
        setMemos(data.memos);
        setSessions(data.sessions);
        setSettings(data.settings);
        const mins = data.settings.focusMinutes || 25;
        setFocusPreset(mins);
        setFocusTotalSec(mins * 60);
        setFocusRemainingSec(mins * 60);
        if (data.memos.length > 0) {
          setSelectedMemoId(data.memos[0].id);
        }
        setLoaded(true);
        if (data.importedFromLegacy) {
          showToast(`기존 TODO 데이터를 가져왔습니다 (할 일 ${data.todos.length}개)`);
        }
      },
    );

    if (window.todoAPI) {
      const offTray = window.todoAPI.onTrayQuickAction((action) => {
        if (action === "new-task") {
          setSettings((prev) => ({ ...prev, activeView: "today" }));
          setTimeout(() => composerInputRef.current?.focus(), 60);
        } else if (action === "open-focus") {
          setSettings((prev) => ({ ...prev, activeView: "focus" }));
        }
      });
      return () => {
        mounted = false;
        offTray();
      };
    }
    return () => {
      mounted = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (!loaded) return;
    void desktopClient.saveTodos(todos);
  }, [todos, loaded]);

  useEffect(() => {
    if (!loaded) return;
    void desktopClient.saveMemos(memos);
  }, [memos, loaded]);

  useEffect(() => {
    if (!loaded) return;
    void desktopClient.saveSessions(sessions);
  }, [sessions, loaded]);

  useEffect(() => {
    if (!loaded) return;
    void desktopClient.saveSettings(settings);
  }, [settings, loaded]);

  const recordFocusSession = useCallback(
    (minutes: number) => {
      const task = todos.find((t) => t.id === focusTaskId);
      const nextSession: FocusSession = {
        id: createId("fs"),
        duration_minutes: Math.max(1, minutes),
        task_id: task?.id ?? null,
        task_title: task?.title ?? "",
        completed_at: nowIso(),
      };
      setSessions((prev) => [...prev, nextSession]);
      void desktopClient.notify(
        "집중 세션 완료",
        `${minutes}분 집중을 마쳤습니다${task ? ` · ${task.title}` : ""}`,
      );
      showToast(`${minutes}분 집중 기록됨`);
    },
    [todos, focusTaskId, showToast],
  );

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemainingSec((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          if (!focusIsBreak) {
            recordFocusSession(focusPreset);
          } else {
            void desktopClient.notify("휴식 종료", "다시 집중할 준비가 되었나요?");
            showToast("휴식 종료!");
          }
          return focusTotalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, focusIsBreak, focusPreset, focusTotalSec, recordFocusSession, showToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setActiveView = useCallback(
    (view: NavView) => {
      if (view !== "memo" && view !== "focus" && view !== "insights") {
        setLastTaskView(view);
      }
      if (view !== "memo") {
        setMemoEditorOpen(false);
      }
      updateSettings({ activeView: view });
    },
    [updateSettings],
  );

  // Task operations
  const handleAddTask = useCallback(
    (rawTitle: string, opts: { important: boolean; dueDate: string | null; extraTags: string[] }) => {
      const { title, tags } = parseInlineTags(rawTitle);
      if (!title) return;
      const newTask: TodoItem = {
        id: createId("t"),
        title,
        done: false,
        important: opts.important,
        note: "",
        due_date: opts.dueDate,
        tags: mergeUniqueTags(tags, opts.extraTags),
        subtasks: [],
        created_at: nowIso(),
        completed_at: null,
      };
      setTodos((prev) => [newTask, ...prev]);
      if (settings.activeView === "done") {
        setActiveView("all");
      }
    },
    [settings.activeView, setActiveView],
  );

  const handleUpdateTask = useCallback((id: string, patch: Partial<TodoItem>) => {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const handleToggleDone = useCallback((id: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, done: !t.done, completed_at: !t.done ? nowIso() : null }
          : t,
      ),
    );
  }, []);

  const handleDeleteTask = useCallback(
    (id: string) => {
      setTodos((prev) => {
        const target = prev.find((t) => t.id === id);
        if (!target) return prev;
        showToast(`"${target.title}" 삭제됨`, { label: "취소", todos: prev });
        return prev.filter((t) => t.id !== id);
      });
      setSelectedTaskId((cur) => (cur === id ? null : cur));
    },
    [showToast],
  );

  const handleClearDone = useCallback(() => {
    setTodos((prev) => {
      const doneCount = prev.filter((t) => t.done).length;
      if (doneCount === 0) return prev;
      showToast(`완료 ${doneCount}개 비움`, { label: "되돌리기", todos: prev });
      return prev.filter((t) => !t.done);
    });
    setSelectedTaskId(null);
  }, [showToast]);

  const handleReorder = useCallback((sourceId: string, targetId: string) => {
    setTodos((prev) => reorderTodos(prev, sourceId, targetId));
  }, []);

  const handleAddSubtask = useCallback((taskId: string, title: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: [...t.subtasks, { id: createId("sub"), title, done: false }] }
          : t,
      ),
    );
  }, []);

  const handleToggleSubtask = useCallback((taskId: string, subId: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
            }
          : t,
      ),
    );
  }, []);

  const handleDeleteSubtask = useCallback((taskId: string, subId: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subId) } : t,
      ),
    );
  }, []);

  // Memo operations
  const handleCreateMemo = useCallback(() => {
    const now = nowIso();
    const fresh: MemoItem = {
      id: createId("m"),
      title: "",
      content: "",
      pinned: false,
      tags: [],
      created_at: now,
      updated_at: now,
    };
    setMemos((prev) => [fresh, ...prev]);
    setSelectedMemoId(fresh.id);
    setMemoEditorOpen(true);
    updateSettings({ activeView: "memo" });
  }, [updateSettings]);

  const handleOpenMemo = useCallback(
    (id: string) => {
      setSelectedMemoId(id);
      setMemoEditorOpen(true);
      updateSettings({ activeView: "memo" });
    },
    [updateSettings],
  );

  const handleUpdateMemo = useCallback((id: string, patch: Partial<MemoItem>) => {
    setMemos((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch, updated_at: nowIso() } : m)),
    );
  }, []);

  const handleDeleteMemo = useCallback(
    (id: string) => {
      setMemos((prev) => {
        const target = prev.find((m) => m.id === id);
        if (!target) return prev;
        showToast(`"${getMemoDisplayTitle(target)}" 삭제됨`, { label: "취소", memos: prev });
        const next = prev.filter((m) => m.id !== id);
        setSelectedMemoId(next[0]?.id ?? null);
        if (!isWide) setMemoEditorOpen(false);
        return next;
      });
    },
    [showToast, isWide],
  );

  const handleExportMarkdown = useCallback(
    async (memo: MemoItem) => {
      const res = await desktopClient.exportMarkdown(getMemoDisplayTitle(memo), memoToMarkdown(memo));
      if (!res.canceled) showToast(".md 파일로 저장됨");
    },
    [showToast],
  );

  // Backup / Restore / Legacy
  const handleExportBackup = useCallback(async () => {
    const payload: BackupPayload = {
      app: "TODO",
      version: "3.1.0",
      exported_at: nowIso(),
      todos,
      memos,
      focus_sessions: sessions,
    };
    const res = await desktopClient.exportBackup(payload);
    if (!res.canceled) showToast("JSON 백업 저장됨");
  }, [todos, memos, sessions, showToast]);

  const handleImportBackup = useCallback(async () => {
    const res = await desktopClient.importBackup();
    if (res.canceled) return;
    if (res.error || !res.data) {
      showToast(res.error ?? "복원 실패");
      return;
    }
    setTodos(res.data.todos);
    setMemos(res.data.memos);
    setSessions(res.data.focus_sessions);
    showToast(`백업 복원 완료 (${res.data.todos.length}개)`);
  }, [showToast]);

  const handleImportLegacy = useCallback(async () => {
    const res = await desktopClient.importLegacyDesktopTodo();
    if (!res.imported || !res.data) {
      showToast("가져올 기존 데이터가 없어요");
      return;
    }
    setTodos(res.data.todos);
    setMemos(res.data.memos);
    setSessions(res.data.sessions);
    showToast(`기존 데이터 가져오기 완료 (${res.todos}개)`);
  }, [showToast]);

  // Focus controls
  const handleSelectFocusPreset = useCallback(
    (minutes: number, isBreak: boolean) => {
      setFocusRunning(false);
      setFocusPreset(minutes);
      setFocusIsBreak(isBreak);
      setFocusTotalSec(minutes * 60);
      setFocusRemainingSec(minutes * 60);
      if (!isBreak) updateSettings({ focusMinutes: minutes });
    },
    [updateSettings],
  );

  const handleStartFocusForTask = useCallback(
    (taskId: string) => {
      setFocusTaskId(taskId);
      setFocusIsBreak(false);
      setFocusTotalSec(focusPreset * 60);
      setFocusRemainingSec(focusPreset * 60);
      setFocusRunning(true);
      setSelectedTaskId(null);
      setActiveView("focus");
    },
    [focusPreset, setActiveView],
  );

  const handleCompleteFocusEarly = useCallback(() => {
    const elapsedMin = Math.max(1, Math.round((focusTotalSec - focusRemainingSec) / 60));
    setFocusRunning(false);
    setFocusRemainingSec(focusTotalSec);
    recordFocusSession(elapsedMin);
  }, [focusTotalSec, focusRemainingSec, recordFocusSession]);

  const handleUndo = useCallback(() => {
    if (!toast?.undo) return;
    if (toast.undo.todos) setTodos(toast.undo.todos);
    if (toast.undo.memos) setMemos(toast.undo.memos);
    setToast(null);
  }, [toast]);

  const handleSnapToSide = useCallback(async () => {
    await window.todoAPI?.windowSnapToSide();
    showToast("화면 오른쪽 사이드에 정렬했어요");
  }, [showToast]);

  const handleToggleSizeMode = useCallback(async () => {
    if (window.todoAPI) {
      const next = await window.todoAPI.windowToggleSizeMode();
      if (next) {
        updateSettings({ windowMode: next });
      }
      return;
    }
    const next = settings.windowMode === "wide" ? "side" : "wide";
    updateSettings({ windowMode: next });
  }, [settings.windowMode, updateSettings]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (mod && key === "/") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (mod && key === "n") {
        e.preventDefault();
        if (settings.activeView === "memo") {
          handleCreateMemo();
        } else {
          if (settings.activeView === "focus" || settings.activeView === "insights") {
            setActiveView("today");
          }
          setTimeout(() => composerInputRef.current?.focus(), 30);
        }
        return;
      }
      if (mod && key === "z" && toast?.undo) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (e.altKey && e.key >= "1" && e.key <= "4") {
        e.preventDefault();
        const tabs: NavView[] = ["today", "memo", "focus", "insights"];
        setActiveView(tabs[Number(e.key) - 1]);
        return;
      }
      if (e.key === "Escape") {
        if (paletteOpen) setPaletteOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (selectedTaskId) setSelectedTaskId(null);
        else if (memoEditorOpen && !isWide) setMemoEditorOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    settings.activeView,
    toast,
    paletteOpen,
    shortcutsOpen,
    selectedTaskId,
    memoEditorOpen,
    isWide,
    setActiveView,
    handleCreateMemo,
    handleUndo,
  ]);

  const counts = useMemo(() => computeSidebarCounts(todos, memos), [todos, memos]);
  const tags = useMemo(() => collectTags(todos, memos), [todos, memos]);

  const focusRemainingText = `${String(Math.floor(focusRemainingSec / 60)).padStart(2, "0")}:${String(
    focusRemainingSec % 60,
  ).padStart(2, "0")}`;

  const isTasksTab =
    settings.activeView !== "memo" &&
    settings.activeView !== "focus" &&
    settings.activeView !== "insights";

  const totalDone = todos.filter((t) => t.done).length;
  const modKey = platform === "darwin" ? "⌘K" : "Ctrl+K";

  return (
    <div className="window-stage" data-theme={settings.theme} data-platform={platform}>
      <div
        className="app-shell"
        data-theme={settings.theme}
        data-platform={platform}
        data-compact={String(settings.compact)}
        data-wide={String(isWide)}
      >
        <Titlebar
          platform={platform}
          settings={settings}
          isWide={isWide}
          onUpdateSettings={updateSettings}
          onSnapToSide={() => void handleSnapToSide()}
          onToggleSizeMode={() => void handleToggleSizeMode()}
          onExportBackup={() => void handleExportBackup()}
          onImportBackup={() => void handleImportBackup()}
          onImportLegacy={() => void handleImportLegacy()}
          onMinimize={() => void window.todoAPI?.windowMinimize()}
          onClose={() => void window.todoAPI?.windowClose()}
        />

        <div className="workspace-tabs-wrap">
          <div className="workspace-tabs" role="tablist" aria-label="메인 탭">
            <button
              className={`workspace-tab ${isTasksTab ? "active" : ""}`}
              onClick={() => setActiveView(lastTaskView)}
            >
              <CheckSquare size={14} strokeWidth={2} />
              <span>할 일</span>
            </button>
            <button
              className={`workspace-tab ${settings.activeView === "memo" ? "active" : ""}`}
              onClick={() => setActiveView("memo")}
            >
              <FileText size={14} strokeWidth={2} />
              <span>메모장</span>
            </button>
            <button
              className={`workspace-tab ${settings.activeView === "focus" ? "active" : ""}`}
              onClick={() => setActiveView("focus")}
            >
              <Timer size={14} strokeWidth={2} />
              <span>집중</span>
              {focusRunning && <span className="tab-dot" />}
            </button>
            <button
              className={`workspace-tab ${settings.activeView === "insights" ? "active" : ""}`}
              onClick={() => setActiveView("insights")}
            >
              <BarChart3 size={14} strokeWidth={2} />
              <span>통계</span>
            </button>
          </div>
        </div>

        <div className="app-body">
          {isTasksTab && (
            <TasksWorkspace
              view={settings.activeView}
              isWide={isWide}
              todos={todos}
              counts={counts}
              tags={tags}
              selectedTaskId={selectedTaskId}
              composerInputRef={composerInputRef}
              onSelectView={setActiveView}
              onSelectTask={setSelectedTaskId}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onToggleDone={handleToggleDone}
              onDeleteTask={handleDeleteTask}
              onClearDone={handleClearDone}
              onReorder={handleReorder}
              onAddSubtask={handleAddSubtask}
              onToggleSubtask={handleToggleSubtask}
              onDeleteSubtask={handleDeleteSubtask}
              onStartFocus={handleStartFocusForTask}
            />
          )}

          {settings.activeView === "memo" && (
            <NotesWorkspace
              isWide={isWide}
              memos={memos}
              selectedMemoId={selectedMemoId}
              editorOpen={memoEditorOpen}
              onOpenMemo={handleOpenMemo}
              onCloseEditor={() => setMemoEditorOpen(false)}
              onCreateMemo={handleCreateMemo}
              onUpdateMemo={handleUpdateMemo}
              onDeleteMemo={handleDeleteMemo}
              onExportMarkdown={(m) => void handleExportMarkdown(m)}
              onToast={(msg) => showToast(msg)}
            />
          )}

          {settings.activeView === "focus" && (
            <FocusWorkspace
              todos={todos}
              sessions={sessions}
              presetMinutes={focusPreset}
              isBreak={focusIsBreak}
              totalSeconds={focusTotalSec}
              remainingSeconds={focusRemainingSec}
              running={focusRunning}
              linkedTaskId={focusTaskId}
              onSelectPreset={handleSelectFocusPreset}
              onToggleRun={() => setFocusRunning((r) => !r)}
              onReset={() => {
                setFocusRunning(false);
                setFocusRemainingSec(focusTotalSec);
              }}
              onCompleteEarly={handleCompleteFocusEarly}
              onLinkTask={setFocusTaskId}
              onToggleTaskDone={handleToggleDone}
            />
          )}

          {settings.activeView === "insights" && (
            <InsightsWorkspace todos={todos} memos={memos} sessions={sessions} />
          )}
        </div>

        <footer className="companion-dock">
          <button className="dock-search-btn" onClick={() => setPaletteOpen(true)} title="빠른 검색">
            <Search size={12.5} />
            <span>빠른 검색</span>
            <span className="kbd-chip">{modKey}</span>
          </button>

          <div className="dock-right">
            {focusRunning && (
              <button className="focus-pill tabular" onClick={() => setActiveView("focus")}>
                <Timer size={12} />
                <span>{focusRemainingText}</span>
              </button>
            )}
            <span className="dock-progress tabular">
              {totalDone}/{todos.length}
            </span>
            <button
              className="icon-btn"
              style={{ width: 25, height: 25 }}
              onClick={() => setShortcutsOpen(true)}
              title="단축키 안내 (Ctrl+/)"
            >
              <Keyboard size={13.5} />
            </button>
          </div>
        </footer>

        {paletteOpen && (
          <CommandPalette
            todos={todos}
            memos={memos}
            isWeb={isWeb}
            onClose={() => setPaletteOpen(false)}
            onSelectView={setActiveView}
            onOpenTask={(id) => {
              setActiveView("all");
              setSelectedTaskId(id);
            }}
            onOpenMemo={handleOpenMemo}
            onCreateMemo={handleCreateMemo}
            onSetTheme={(theme: ThemeId) => updateSettings({ theme })}
            onSnapToSide={() => void handleSnapToSide()}
            onExportBackup={() => void handleExportBackup()}
          />
        )}

        {shortcutsOpen && (
          <ShortcutsModal platform={platform} onClose={() => setShortcutsOpen(false)} />
        )}

        {toast && (
          <div className="toast" role="status">
            <span>{toast.message}</span>
            {toast.undo && (
              <button className="toast-undo" onClick={handleUndo}>
                {toast.undo.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
