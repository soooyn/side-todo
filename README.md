<div align="center">

<img src="build/icon.png" alt="TODO App Icon" width="84" height="84" />

# TODO (Side Companion)

**화면 오른쪽에 작고 따뜻하게 띄워두고 언제든 확인하는 크로스플랫폼 데스크톱 투두 · 메모 · 집중 타이머 앱**

![Windows](https://img.shields.io/badge/Windows-EXE%20%2F%20Portable-2F66F5?style=flat-square)
![macOS](https://img.shields.io/badge/macOS-DMG%20(Intel%20%26%20Apple%20Silicon)-1C1816?style=flat-square)
![Linux](https://img.shields.io/badge/Linux-AppImage%20%2F%20DEB-2E8B5B?style=flat-square)
![Version](https://img.shields.io/badge/Version-3.1.0-E85B71?style=flat-square)

**[최신 버전 다운로드 (GitHub Releases)](https://github.com/soooyn/side-todo/releases/latest)** · **[브라우저에서 바로 쓰기 (Web Demo)](https://soooyn.github.io/side-todo/)**

<br />

<img src="docs/screenshots/hero-showcase.png" alt="TODO Side Companion Showcase" width="100%" />

</div>

---

## 어떤 앱인가요?

**TODO**는 브라우저 탭이나 무거운 노트 앱을 찾아 헤매지 않고, **작업 중인 화면 한쪽(오른쪽 사이드)에 둥글고 아담한 창(`396 × 700`)으로 항상 띄워두고 쓰는 데스크톱 컴패니언 앱**입니다.

- **항상 보이는 사이드 도킹**: 실행 시 화면 오른쪽 가장자리에 자동 정렬되며, `항상 화면 위에 고정`이 기본 활성화되어 다른 창에서 작업하면서도 할 일과 타이머를 한눈에 확인할 수 있습니다.
- **부드러운 라운드 디자인 & 따뜻한 4가지 테마**: 각진 모서리 없는 22px 플로팅 라운드 창과 눈이 편안한 **리넨(Linen) · 라떼(Latte) · 말차(Matcha) · 에스프레소(Espresso)** 테마, 창 투명도 슬라이더(74%~100%)를 제공합니다.
- **필요할 때 1클릭 와이드 확장**: 평소에는 사이드 컴패니언 크기로 쓰다가, 긴 마크다운 메모나 통계를 넓게 보고 싶을 때 상단 확장 버튼(`↗`)을 누르면 2단 분할 화면으로 즉시 넓어집니다.
- **100% 로컬 저장 & 오프라인 동작**: 로그인이나 클라우드 구독 없이 내 PC에 안전하게 JSON 파일로 저장되며, 전체 데이터 JSON 백업/복원과 `.md` 내보내기를 지원합니다.

---

## 주요 화면 및 기능

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/tasks-linen.png" alt="할 일 목록 (리넨 테마)" width="300" /><br />
      <b>스마트 할 일 목록 (리넨 테마)</b><br />
      <sub>오늘 · 예정 · 중요 · 전체 · 완료 필터, <code>#태그</code> 자동 인식,<br />마감일 D-Day 배지, 드래그 앤 드롭 순서 변경</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/detail-linen.png" alt="작업 상세 시트" width="300" /><br />
      <b>슬라이드오버 작업 상세 시트</b><br />
      <sub>할 일을 클릭하면 마감일 달력, 하위 체크리스트,<br />태그 관리, 상세 메모 작성 및 바로 집중 시작</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/notes-latte.png" alt="메모장 (라떼 테마)" width="300" /><br />
      <b>마크다운 메모장 (라떼 테마)</b><br />
      <sub>실시간 검색 · 상단 핀 고정, 마크다운 서식 툴바,<br />편집/미리보기(체크리스트 클릭 가능) 및 <code>.md</code> 내보내기</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/focus-espresso.png" alt="집중 타이머 (에스프레소 다크)" width="300" /><br />
      <b>포모도로 집중 타이머 (에스프레소 다크)</b><br />
      <sub>25분/50분 집중 · 5분/15분 휴식 원형 링 타이머,<br />할 일 연동, 하단 미니 카운트다운 및 OS 완료 알림</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/screenshots/insights-matcha.png" alt="주간 생산성 통계 (말차 테마)" width="300" /><br />
      <b>주간 생산성 통계 (말차 테마)</b><br />
      <sub>전체 완료율 링, 연속 달성 스트릭, 오늘/누적 집중 시간 및 최근 7일 완료·집중 차트</sub>
    </td>
  </tr>
</table>

---

## OS별 설치 방법

### 0. 설치 파일 다운로드 (또는 웹에서 바로 실행)
- **설치 없이 바로 쓰기**: **[GitHub Pages 웹 버전](https://soooyn.github.io/side-todo/)** 에서 브라우저(`localStorage`)로 즉시 사용할 수 있습니다.
- **데스크톱 앱 설치 파일**: **[GitHub Releases 최신 버전](https://github.com/soooyn/side-todo/releases/latest)** 페이지 하단의 **Assets**에서 본인 OS에 맞는 설치 파일을 바로 다운로드하세요. *(GitHub 로그인 불필요)*

---

### Windows 설치 방법

**Assets**에서 원하는 방식의 설치 파일을 다운로드합니다.

#### 방법 A: 일반 설치형 (추천) — `TODO Setup 3.1.0.exe`
1. `TODO Setup 3.1.0.exe`를 더블클릭합니다.
2. **"Windows의 PC 보호"**(SmartScreen) 창이 뜨면 **`추가 정보`** → **`실행`**을 클릭합니다. *(개인/미서명 빌드에서 나타나는 정상 안내입니다.)*
3. 설치 경로를 선택하고 설치를 완료하면 **바탕화면 바로가기**와 **Windows 시작 메뉴**에 `TODO` 앱이 등록됩니다.
4. 앱 우측 상단 **설정(`⚙`) → 로그인 시 자동 실행**을 켜두면 PC를 켤 때마다 오른쪽 사이드에 자동으로 뜹니다.

#### 방법 B: 무설치 포터블 — `TODO 3.1.0.exe`
- 설치 과정 없이 `TODO 3.1.0.exe`를 더블클릭하면 바로 실행됩니다. USB나 원하는 폴더에 두고 쓰기에 편리합니다.

---

### macOS 설치 방법

**Assets**에서 Mac 칩셋에 맞는 `.dmg` 파일을 다운로드합니다.
- **Apple Silicon (M1 / M2 / M3 / M4 Mac)**: `TODO-3.1.0-arm64.dmg`
- **Intel Mac**: `TODO-3.1.0.dmg`

1. 본인 Mac에 맞는 `.dmg` 파일을 더블클릭해 엽니다.
2. 열린 창에서 **`TODO.app`** 아이콘을 **`Applications` (응용 프로그램)** 폴더로 드래그해 복사합니다.
3. 처음 실행 시 **"확인되지 않은 개발자"** 또는 **"손상되어 열 수 없음"** 경고가 표시되면 *(미서명 빌드 보호 기능)* 아래 중 하나로 허용해 주세요:
   - **설정에서 허용**: `시스템 설정 → 개인정보 보호 및 보안` 맨 아래에서 **`확인 없이 열기`** 클릭
   - **터미널에서 1회 해제** (가장 확실):
     ```bash
     xattr -cr /Applications/TODO.app
     ```
4. 이후 Spotlight(`⌘ + Space`)에서 **`TODO`**를 검색해 실행할 수 있으며, 앱 설정에서 **로그인 시 자동 실행**도 켤 수 있습니다.

---

### Linux (Ubuntu / Debian) 설치 방법

**Assets**에서 `.deb` 패키지 또는 `.AppImage` 파일을 다운로드합니다.

#### 방법 A: `.deb` 패키지 설치 (Ubuntu / Debian 추천)
터미널에서 아래 명령으로 설치하면 앱 목록에 `TODO`가 자동 등록됩니다:
```bash
sudo apt install ./todo-desktop_3.1.0_amd64.deb
```

#### 방법 B: `.AppImage` 실행 및 앱 목록 등록
```bash
# 1. 실행 권한 부여 후 바로 실행
chmod +x TODO-3.1.0.AppImage
./TODO-3.1.0.AppImage
```
*(Ubuntu 24.04 이상에서 AppImage가 실행되지 않으면 `sudo apt install libfuse2t64` 설치 후 실행하세요.)*

소스 저장소에서 직접 앱 목록 등록 + 로그인 자동 실행까지 설정하려면 포함된 스크립트를 사용할 수 있습니다:
```bash
./install-appimage.sh --autostart
```

---

## 키보드 단축키

| 기능 | Windows / Linux | macOS |
| :--- | :---: | :---: |
| 커맨드 팔레트 (할 일·메모·테마 빠른 검색) | `Ctrl + K` | `⌘ + K` |
| 새 할 일 / 새 메모 바로 입력 | `Ctrl + N` | `⌘ + N` |
| 실행 취소 (삭제 되돌리기) | `Ctrl + Z` | `⌘ + Z` |
| 단축키 안내 보기 | `Ctrl + /` | `⌘ + /` |
| 탭 전환 (할 일 · 메모장 · 집중 · 통계) | `Alt + 1 ~ 4` | `⌥ + 1 ~ 4` |
| 상세 시트 / 팝업 닫기 | `Esc` | `Esc` |

---

## 데이터 저장 위치 및 백업

모든 데이터는 내 PC 로컬 폴더에 자동 저장되며, 앱 상단 **설정(`⚙`) → 백업 / 복원**으로 언제든 다른 PC(예: Linux ↔ Windows ↔ macOS)로 옮길 수 있습니다.

- **Windows**: `%APPDATA%\TODO\data\`
- **macOS**: `~/Library/Application Support/TODO/data/`
- **Linux**: `~/.config/TODO/data/` *(기존 GTK4 `desktop-todo` 데이터가 있으면 첫 실행 시 자동 가져오기)*

---

## 개발 및 직접 빌드 (Developer)

```bash
# 의존성 설치
npm install

# 단위 테스트 실행 (Vitest)
npm test

# 프로덕션 빌드 후 로컬 실행
npm run start

# 개발 모드 (Vite HMR + Electron)
npm run dev:electron

# OS별 설치 파일 빌드
npm run dist:win     # Windows (.exe NSIS / Portable)
npm run dist:mac     # macOS (.dmg / .zip)
npm run dist:linux   # Linux (.AppImage / .deb)
```
