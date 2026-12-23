export type ThemeId = "linen" | "latte" | "matcha" | "espresso";

export type WindowMode = "side" | "wide";

export type NavView =
  | "today"
  | "upcoming"
  | "important"
  | "all"
  | "done"
  | "memo"
  | "focus"
  | "insights"
  | `tag:${string}`;

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  done: boolean;
  important: boolean;
  note: string;
  due_date: string | null; // YYYY-MM-DD
  tags: string[];
  subtasks: SubTask[];
  created_at: string;
  completed_at: string | null;
}

export interface MemoItem {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface FocusSession {
  id: string;
  duration_minutes: number;
  task_id: string | null;
  task_title: string;
  completed_at: string;
}

export interface AppSettings {
  theme: ThemeId;
  compact: boolean;
  alwaysOnTop: boolean;
  closeToTray: boolean;
  launchAtLogin: boolean;
  opacity: number; // 0.72 .. 1.0
  windowMode: WindowMode;
  activeView: NavView;
  focusMinutes: number;
  windowBounds?: {
    width: number;
    height: number;
    x?: number;
    y?: number;
  };
}

export interface WorkspaceData {
  todos: TodoItem[];
  memos: MemoItem[];
  sessions: FocusSession[];
  settings: AppSettings;
  importedFromLegacy?: boolean;
}

export interface BackupPayload {
  app: string;
  version: string;
  exported_at: string;
  todos: TodoItem[];
  memos: MemoItem[];
  focus_sessions: FocusSession[];
}

export interface PlatformInfo {
  platform: "win32" | "darwin" | "linux" | string;
  version: string;
  dataDir: string;
}

export interface TodoDesktopAPI {
  getPlatformInfo: () => Promise<PlatformInfo>;
  loadWorkspace: () => Promise<WorkspaceData>;
  saveTodos: (todos: TodoItem[]) => Promise<void>;
  saveMemos: (memos: MemoItem[]) => Promise<void>;
  saveSessions: (sessions: FocusSession[]) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;
  importLegacyDesktopTodo: () => Promise<{ imported: boolean; todos: number; memos: number; sessions: number; data?: WorkspaceData }>;
  exportBackupDialog: (payload: BackupPayload) => Promise<{ canceled: boolean; filePath?: string }>;
  importBackupDialog: () => Promise<{ canceled: boolean; error?: string; data?: BackupPayload }>;
  exportMarkdownDialog: (defaultName: string, markdown: string) => Promise<{ canceled: boolean; filePath?: string }>;
  notify: (title: string, body: string) => Promise<void>;
  windowMinimize: () => Promise<void>;
  windowSnapToSide: () => Promise<void>;
  windowToggleSizeMode: () => Promise<WindowMode>;
  windowClose: () => Promise<void>;
  onTrayQuickAction: (cb: (action: string) => void) => () => void;
}

declare global {
  interface Window {
    todoAPI?: TodoDesktopAPI;
  }
}
