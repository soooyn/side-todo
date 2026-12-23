import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  Tray,
} from "electron";
import fs from "node:fs";
import path from "node:path";
import type { AppSettings, BackupPayload, FocusSession, MemoItem, TodoItem, WindowMode } from "../src/types/models";
import { DesktopStorage } from "./storage";

const SIDE_WIDTH = 396;
const SIDE_HEIGHT = 700;
const WIDE_WIDTH = 860;
const WIDE_HEIGHT = 680;
const EDGE_MARGIN = 18;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let storage: DesktopStorage;
let currentSettings: AppSettings;

function resolveAssetPath(relativePath: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "app.asar", relativePath);
  }
  return path.join(__dirname, "..", relativePath);
}

function getAppIcon(): Electron.NativeImage {
  const iconPath = resolveAssetPath("build/icon.png");
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath);
  }
  return nativeImage.createEmpty();
}

function applyLoginItem(enabled: boolean): void {
  if (process.platform === "win32" || process.platform === "darwin") {
    try {
      app.setLoginItemSettings({ openAtLogin: enabled });
    } catch {
      // Ignore in unsigned/dev environments
    }
  }
}

function computeSideDockBounds(width = SIDE_WIDTH, height = SIDE_HEIGHT) {
  const { workArea } = screen.getPrimaryDisplay();
  const h = Math.min(height, Math.max(500, workArea.height - EDGE_MARGIN * 2));
  const w = Math.min(width, Math.max(340, workArea.width - EDGE_MARGIN * 2));
  const x = workArea.x + workArea.width - w - EDGE_MARGIN;
  const y = workArea.y + Math.max(EDGE_MARGIN, Math.round((workArea.height - h) / 2));
  return { x, y, width: w, height: h };
}

function snapWindowToSide(): void {
  if (!mainWindow) return;
  const bounds = computeSideDockBounds(SIDE_WIDTH, SIDE_HEIGHT);
  mainWindow.setBounds(bounds, true);
  currentSettings = {
    ...currentSettings,
    windowMode: "side",
    windowBounds: bounds,
  };
  storage.saveSettings(currentSettings);
}

function setupTray(): void {
  if (tray) return;
  try {
    const icon = getAppIcon().resize({ width: 20, height: 20 });
    tray = new Tray(icon);
    tray.setToolTip("TODO");
    const menu = Menu.buildFromTemplate([
      {
        label: "TODO 열기",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
      },
      {
        label: "화면 오른쪽에 도킹",
        click: () => {
          mainWindow?.show();
          snapWindowToSide();
        },
      },
      {
        label: "새 할 일 추가",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
          mainWindow?.webContents.send("tray:quick-action", "new-task");
        },
      },
      {
        label: "집중 타이머 열기",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
          mainWindow?.webContents.send("tray:quick-action", "open-focus");
        },
      },
      { type: "separator" },
      {
        label: "종료",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(menu);
    tray.on("click", () => {
      if (!mainWindow) return;
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
      }
    });
  } catch {
    // Tray may be unavailable in headless Xvfb environments
  }
}

function createWindow(): void {
  const workspace = storage.loadWorkspace();
  currentSettings = workspace.settings;

  const fallbackBounds = computeSideDockBounds(SIDE_WIDTH, SIDE_HEIGHT);
  const saved = currentSettings.windowBounds;
  const width = Math.max(340, Math.min(1400, saved?.width ?? fallbackBounds.width));
  const height = Math.max(460, Math.min(1200, saved?.height ?? fallbackBounds.height));
  const x = saved?.x ?? fallbackBounds.x;
  const y = saved?.y ?? fallbackBounds.y;

  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    minWidth: 340,
    minHeight: 460,
    title: "TODO",
    icon: getAppIcon(),
    frame: false,
    transparent: true,
    hasShadow: false,
    roundedCorners: true,
    backgroundColor: "#00000000",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setAlwaysOnTop(Boolean(currentSettings.alwaysOnTop), "floating");
  if (typeof currentSettings.opacity === "number") {
    try {
      mainWindow.setOpacity(Math.min(1, Math.max(0.72, currentSettings.opacity)));
    } catch {
      // Ignore if platform compositor does not support setOpacity
    }
  }
  applyLoginItem(Boolean(currentSettings.launchAtLogin));

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  let saveBoundsTimer: NodeJS.Timeout | null = null;
  const scheduleBoundsSave = () => {
    if (!mainWindow || mainWindow.isMaximized() || mainWindow.isMinimized()) return;
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer);
    saveBoundsTimer = setTimeout(() => {
      if (!mainWindow) return;
      const b = mainWindow.getBounds();
      currentSettings = {
        ...currentSettings,
        windowMode: b.width >= 680 ? "wide" : "side",
        windowBounds: { width: b.width, height: b.height, x: b.x, y: b.y },
      };
      storage.saveSettings(currentSettings);
    }, 350);
  };

  mainWindow.on("resize", scheduleBoundsSave);
  mainWindow.on("move", scheduleBoundsSave);

  mainWindow.on("close", (event) => {
    if (!isQuitting && currentSettings.closeToTray && tray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

function registerIpc(): void {
  ipcMain.handle("app:platform-info", () => ({
    platform: process.platform,
    version: app.getVersion(),
    dataDir: storage.dataDir,
  }));

  ipcMain.handle("store:load", () => storage.loadWorkspace());

  ipcMain.handle("store:save-todos", (_e, todos: TodoItem[]) => {
    storage.saveTodos(todos);
  });

  ipcMain.handle("store:save-memos", (_e, memos: MemoItem[]) => {
    storage.saveMemos(memos);
  });

  ipcMain.handle("store:save-sessions", (_e, sessions: FocusSession[]) => {
    storage.saveSessions(sessions);
  });

  ipcMain.handle("store:save-settings", (_e, settings: AppSettings) => {
    currentSettings = {
      ...settings,
      windowBounds: currentSettings?.windowBounds ?? settings.windowBounds,
    };
    storage.saveSettings(currentSettings);
    if (mainWindow) {
      mainWindow.setAlwaysOnTop(Boolean(currentSettings.alwaysOnTop), "floating");
      try {
        mainWindow.setOpacity(Math.min(1, Math.max(0.72, currentSettings.opacity ?? 0.98)));
      } catch {
        // Ignore
      }
    }
    applyLoginItem(Boolean(currentSettings.launchAtLogin));
  });

  ipcMain.handle("store:import-legacy", () => storage.tryImportLegacyData());

  ipcMain.handle("dialog:export-backup", async (_e, payload: BackupPayload) => {
    if (!mainWindow) return { canceled: true };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: "TODO 전체 데이터 백업",
      defaultPath: `todo-backup-${dateStamp}.json`,
      filters: [{ name: "JSON Backup", extensions: ["json"] }],
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    fs.writeFileSync(result.filePath, JSON.stringify(payload, null, 2), "utf-8");
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle("dialog:import-backup", async () => {
    if (!mainWindow) return { canceled: true };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "TODO 백업 파일 복원",
      properties: ["openFile"],
      filters: [{ name: "JSON Backup", extensions: ["json"] }],
    });
    if (result.canceled || result.filePaths.length === 0) return { canceled: true };
    try {
      const data = storage.parseBackupFile(result.filePaths[0]);
      storage.saveTodos(data.todos);
      storage.saveMemos(data.memos);
      storage.saveSessions(data.focus_sessions);
      return { canceled: false, data };
    } catch (err) {
      return { canceled: false, error: err instanceof Error ? err.message : "복원 실패" };
    }
  });

  ipcMain.handle("dialog:export-markdown", async (_e, defaultName: string, markdown: string) => {
    if (!mainWindow) return { canceled: true };
    const safe = defaultName.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "memo";
    const result = await dialog.showSaveDialog(mainWindow, {
      title: "마크다운(.md)으로 내보내기",
      defaultPath: safe.endsWith(".md") ? safe : `${safe}.md`,
      filters: [{ name: "Markdown", extensions: ["md"] }],
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    fs.writeFileSync(result.filePath, markdown, "utf-8");
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle("app:notify", (_e, title: string, body: string) => {
    if (Notification.isSupported()) {
      new Notification({ title, body, icon: getAppIcon() }).show();
    }
  });

  ipcMain.handle("window:minimize", () => {
    mainWindow?.minimize();
  });

  ipcMain.handle("window:snap-side", () => {
    snapWindowToSide();
  });

  ipcMain.handle("window:toggle-size-mode", (): WindowMode => {
    if (!mainWindow) return "side";
    const cur = mainWindow.getBounds();
    const { workArea } = screen.getPrimaryDisplay();
    if (cur.width < 640) {
      const w = Math.min(WIDE_WIDTH, workArea.width - 48);
      const h = Math.min(WIDE_HEIGHT, workArea.height - 48);
      const x = Math.max(workArea.x + EDGE_MARGIN, workArea.x + workArea.width - w - EDGE_MARGIN);
      const y = workArea.y + Math.max(EDGE_MARGIN, Math.round((workArea.height - h) / 2));
      mainWindow.setBounds({ x, y, width: w, height: h }, true);
      currentSettings = { ...currentSettings, windowMode: "wide", windowBounds: { x, y, width: w, height: h } };
      storage.saveSettings(currentSettings);
      return "wide";
    }
    snapWindowToSide();
    return "side";
  });

  ipcMain.handle("window:close", () => {
    mainWindow?.close();
  });
}

app.setName("TODO");

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  const customDir = process.env.TODO_DATA_DIR;
  storage = new DesktopStorage(customDir || path.join(app.getPath("userData"), "data"));
  registerIpc();
  setupTray();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow?.show();
    }
  });
});

app.on("before-quit", () => {
  isQuitting = true;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
