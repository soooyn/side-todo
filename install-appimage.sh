#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ID="io.sia.todo"
LEGACY_ID="io.sia.DesktopTodo"
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
AUTOSTART_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/autostart"
ENABLE_AUTOSTART=false

for arg in "$@"; do
    case "$arg" in
        --autostart)
            ENABLE_AUTOSTART=true
            ;;
        -h|--help)
            echo "사용법: $0 [--autostart]"
            exit 0
            ;;
        *)
            echo "알 수 없는 옵션: $arg" >&2
            exit 1
            ;;
    esac
done

APPIMAGE="$(ls -t "${APP_DIR}"/release/TODO-*.AppImage 2>/dev/null | head -n 1 || true)"
if [[ -z "$APPIMAGE" || ! -f "$APPIMAGE" ]]; then
    echo "AppImage 파일을 찾을 수 없습니다. 먼저 'npm run dist:linux'를 실행하세요." >&2
    exit 1
fi

chmod +x "$APPIMAGE"
mkdir -p "$APPS_DIR"

# Remove legacy GTK4 desktop entry so 'TODO' does not appear twice in the app menu
rm -f "$APPS_DIR/${LEGACY_ID}.desktop"

DESKTOP_FILE="$APPS_DIR/${APP_ID}.desktop"
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=TODO
Name[ko]=TODO
Comment=Warm cross-platform side-companion To-Do, Notes & Focus Timer
Comment[ko]=사이드에 띄워두는 할 일 · 메모장 · 집중 타이머
Exec="${APPIMAGE}" %U
Icon=${APP_DIR}/build/icon.png
Terminal=false
Categories=Utility;
Keywords=todo;task;checklist;memo;notes;pomodoro;focus;투두;투두리스트;할일;메모장;집중;
StartupNotify=true
StartupWMClass=TODO
EOF

echo "앱 목록 등록 완료: $DESKTOP_FILE"
echo "실행 대상 AppImage: $APPIMAGE"

if $ENABLE_AUTOSTART || [[ -f "$AUTOSTART_DIR/${LEGACY_ID}.desktop" ]]; then
    mkdir -p "$AUTOSTART_DIR"
    rm -f "$AUTOSTART_DIR/${LEGACY_ID}.desktop"
    AUTOSTART_FILE="$AUTOSTART_DIR/${APP_ID}.desktop"
    cp "$DESKTOP_FILE" "$AUTOSTART_FILE"
    echo "X-GNOME-Autostart-enabled=true" >> "$AUTOSTART_FILE"
    echo "로그인 자동 실행 갱신 완료: $AUTOSTART_FILE"
fi

if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APPS_DIR" 2>/dev/null || true
fi

echo "완료! 앱 목록에서 'TODO'를 검색해 바로 실행할 수 있습니다."
