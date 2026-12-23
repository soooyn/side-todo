import React, { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  platform: string;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ platform, onClose }) => {
  const mod = platform === "darwin" ? "⌘" : "Ctrl";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rows: Array<[string, string]> = [
    ["커맨드 팔레트 (빠른 검색)", `${mod}+K`],
    ["새 할 일 / 새 메모 작성", `${mod}+N`],
    ["실행 취소 (Undo)", `${mod}+Z`],
    ["단축키 안내", `${mod}+/`],
    ["할 일 / 메모장 / 집중 / 통계", "Alt+1 ~ 4"],
    ["상세 시트 / 팝업 닫기", "Esc"],
  ];

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="palette-box" style={{ maxWidth: 340 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="inspector-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 13 }}>
            <Keyboard size={15} />
            <span>키보드 단축키</span>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>
        <div className="shortcuts-grid">
          {rows.map(([label, keys]) => (
            <div key={label} className="shortcut-row">
              <span>{label}</span>
              <span className="kbd-chip">{keys}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
