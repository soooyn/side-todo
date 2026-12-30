import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FolderInput,
  Maximize2,
  Minimize2,
  Minus,
  PanelRight,
  Pin,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import type { AppSettings, ThemeId } from "../types/models";
import { formatHeaderDate } from "../lib/tasks";

interface TitlebarProps {
  platform: string;
  settings: AppSettings;
  isWide: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSnapToSide: () => void;
  onToggleSizeMode: () => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onImportLegacy: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

const THEMES: Array<{ id: ThemeId; name: string; swatch: string }> = [
  { id: "linen", name: "리넨", swatch: "linear-gradient(135deg, #FAF6F0 50%, #E85B71 50%)" },
  { id: "latte", name: "라떼", swatch: "linear-gradient(135deg, #F8F2E8 50%, #D97A26 50%)" },
  { id: "matcha", name: "말차", swatch: "linear-gradient(135deg, #F4F6EF 50%, #2E8B5B 50%)" },
  { id: "espresso", name: "에스프레소", swatch: "linear-gradient(135deg, #1C1816 50%, #F27B8E 50%)" },
];

export const Titlebar: React.FC<TitlebarProps> = ({
  platform,
  settings,
  isWide,
  onUpdateSettings,
  onSnapToSide,
  onToggleSizeMode,
  onExportBackup,
  onImportBackup,
  onImportLegacy,
  onMinimize,
  onClose,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const isWeb = platform === "web";
  const releasesUrl = "https://github.com/soooyn/side-todo/releases/latest";

  useEffect(() => {
    if (!popoverOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClick);
    return () => window.removeEventListener("mousedown", handleClick);
  }, [popoverOpen]);

  return (
    <header className="companion-header">
      <div className="header-brand">
        <img src="./icon.png" alt="" className="brand-icon" />
        <div className="brand-title-col">
          <span className="brand-name">TODO</span>
          <span className="brand-date">{formatHeaderDate()}</span>
        </div>
      </div>

      <div className="header-actions">
        {!isWeb && (
          <button
            className={`icon-btn ${settings.alwaysOnTop ? "active" : ""}`}
            onClick={() => onUpdateSettings({ alwaysOnTop: !settings.alwaysOnTop })}
            title={settings.alwaysOnTop ? "항상 위 고정됨 (클릭하여 해제)" : "항상 화면 위에 고정"}
            aria-label="항상 위 고정"
          >
            <Pin size={14.5} strokeWidth={1.9} fill={settings.alwaysOnTop ? "currentColor" : "none"} />
          </button>
        )}

        {isWeb && (
          <a
            href={releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="web-download-pill"
            title="Windows · macOS · Linux 데스크톱 앱 다운로드"
          >
            <Download size={12.5} strokeWidth={2} />
            <span>앱 다운로드</span>
          </a>
        )}

        <button
          className="icon-btn"
          onClick={onToggleSizeMode}
          title={isWide ? "사이드 컴팩트 모드로 접기" : "넓은 화면으로 펼치기"}
          aria-label="창 크기 전환"
        >
          {isWide ? <Minimize2 size={14} strokeWidth={1.9} /> : <Maximize2 size={14} strokeWidth={1.9} />}
        </button>

        <div className="popover-anchor" ref={popRef}>
          <button
            className={`icon-btn ${popoverOpen ? "active" : ""}`}
            onClick={() => setPopoverOpen((v) => !v)}
            title="테마 및 환경설정"
            aria-label="환경설정"
          >
            <SlidersHorizontal size={14.5} strokeWidth={1.9} />
          </button>

          {popoverOpen && (
            <div className="settings-popover">
              <div>
                <div className="inspector-label" style={{ marginBottom: 7 }}>
                  따뜻한 테마
                </div>
                <div className="theme-grid">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      className={`theme-swatch-btn ${settings.theme === t.id ? "active" : ""}`}
                      onClick={() => onUpdateSettings({ theme: t.id })}
                    >
                      <span className="theme-dot" style={{ background: t.swatch }} />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {!isWeb && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div className="inspector-label">
                    <span>창 투명도</span>
                    <span className="tabular">{Math.round((settings.opacity ?? 0.98) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={74}
                    max={100}
                    value={Math.round((settings.opacity ?? 0.98) * 100)}
                    onChange={(e) => onUpdateSettings({ opacity: Number(e.target.value) / 100 })}
                    className="opacity-slider"
                  />
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 9, paddingTop: 4 }}>
                {!isWeb && (
                  <label className="toggle-row">
                    <span>항상 화면 위에 고정</span>
                    <button
                      role="switch"
                      aria-checked={settings.alwaysOnTop}
                      className={`toggle-switch ${settings.alwaysOnTop ? "on" : ""}`}
                      onClick={() => onUpdateSettings({ alwaysOnTop: !settings.alwaysOnTop })}
                    />
                  </label>
                )}
                <label className="toggle-row">
                  <span>컴팩트 카드 보기</span>
                  <button
                    role="switch"
                    aria-checked={settings.compact}
                    className={`toggle-switch ${settings.compact ? "on" : ""}`}
                    onClick={() => onUpdateSettings({ compact: !settings.compact })}
                  />
                </label>
                {!isWeb && (
                  <label className="toggle-row">
                    <span>닫을 때 트레이로 숨기기</span>
                    <button
                      role="switch"
                      aria-checked={settings.closeToTray}
                      className={`toggle-switch ${settings.closeToTray ? "on" : ""}`}
                      onClick={() => onUpdateSettings({ closeToTray: !settings.closeToTray })}
                    />
                  </label>
                )}
                {(platform === "win32" || platform === "darwin") && (
                  <label className="toggle-row">
                    <span>로그인 시 자동 실행</span>
                    <button
                      role="switch"
                      aria-checked={settings.launchAtLogin}
                      className={`toggle-switch ${settings.launchAtLogin ? "on" : ""}`}
                      onClick={() => onUpdateSettings({ launchAtLogin: !settings.launchAtLogin })}
                    />
                  </label>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                {!isWeb && (
                  <button
                    className="secondary-btn"
                    style={{ width: "100%", justifyContent: "center", height: 32 }}
                    onClick={() => {
                      setPopoverOpen(false);
                      onSnapToSide();
                    }}
                  >
                    <PanelRight size={13.5} />
                    <span>화면 오른쪽 사이드에 정렬</span>
                  </button>
                )}
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className="secondary-btn"
                    style={{ flex: 1, justifyContent: "center", height: 32 }}
                    onClick={() => {
                      setPopoverOpen(false);
                      onExportBackup();
                    }}
                  >
                    <Download size={13} />
                    <span>백업</span>
                  </button>
                  <button
                    className="secondary-btn"
                    style={{ flex: 1, justifyContent: "center", height: 32 }}
                    onClick={() => {
                      setPopoverOpen(false);
                      onImportBackup();
                    }}
                  >
                    <Upload size={13} />
                    <span>복원</span>
                  </button>
                </div>
                {isWeb && (
                  <a
                    href={releasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="secondary-btn"
                    style={{ width: "100%", justifyContent: "center", height: 32, textDecoration: "none" }}
                    onClick={() => setPopoverOpen(false)}
                  >
                    <ExternalLink size={13} />
                    <span>데스크톱 앱 받기 (Win/Mac/Linux)</span>
                  </a>
                )}
                {platform === "linux" && (
                  <button
                    className="secondary-btn"
                    style={{ width: "100%", justifyContent: "center", height: 32 }}
                    onClick={() => {
                      setPopoverOpen(false);
                      onImportLegacy();
                    }}
                  >
                    <FolderInput size={13.5} />
                    <span>기존 리눅스 데이터 가져오기</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {!isWeb && (
          <>
            <button className="icon-btn" onClick={onMinimize} title="최소화" aria-label="최소화">
              <Minus size={14} strokeWidth={2} />
            </button>
            <button className="icon-btn danger" onClick={onClose} title="닫기" aria-label="닫기">
              <X size={14.5} strokeWidth={2} />
            </button>
          </>
        )}
      </div>
    </header>
  );
};
