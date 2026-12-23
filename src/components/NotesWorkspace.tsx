import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  FilePlus2,
  FileText,
  Heading1,
  Heading2,
  ListTodo,
  Minus,
  Pin,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { MemoItem } from "../types/models";
import {
  formatShortTimestamp,
  getMemoDisplayTitle,
  getMemoPreview,
  memoToMarkdown,
  mergeUniqueTags,
} from "../lib/tasks";
import {
  parseMarkdown,
  toggleMarkdownChecklistLine,
  type InlineToken,
} from "../lib/markdown";

interface NotesWorkspaceProps {
  isWide: boolean;
  memos: MemoItem[];
  selectedMemoId: string | null;
  editorOpen: boolean;
  onOpenMemo: (id: string) => void;
  onCloseEditor: () => void;
  onCreateMemo: () => void;
  onUpdateMemo: (id: string, patch: Partial<MemoItem>) => void;
  onDeleteMemo: (id: string) => void;
  onExportMarkdown: (memo: MemoItem) => void;
  onToast: (message: string) => void;
}

type EditorMode = "edit" | "split" | "preview";

function renderInline(tokens: InlineToken[]) {
  return tokens.map((t, idx) => {
    switch (t.type) {
      case "bold":
        return <strong key={idx}>{t.text}</strong>;
      case "italic":
        return <em key={idx}>{t.text}</em>;
      case "strike":
        return <del key={idx}>{t.text}</del>;
      case "code":
        return (
          <code key={idx} className="md-code-inline">
            {t.text}
          </code>
        );
      default:
        return <React.Fragment key={idx}>{t.text}</React.Fragment>;
    }
  });
}

export const NotesWorkspace: React.FC<NotesWorkspaceProps> = ({
  isWide,
  memos,
  selectedMemoId,
  editorOpen,
  onOpenMemo,
  onCloseEditor,
  onCreateMemo,
  onUpdateMemo,
  onDeleteMemo,
  onExportMarkdown,
  onToast,
}) => {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<EditorMode>("edit");
  const [tagDraft, setTagDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredMemos = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? memos.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.content.toLowerCase().includes(q) ||
            m.tags.some((t) => t.toLowerCase().includes(q)),
        )
      : [...memos];
    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updated_at.localeCompare(a.updated_at);
    });
  }, [memos, query]);

  const activeMemo = memos.find((m) => m.id === selectedMemoId) ?? (isWide ? filteredMemos[0] ?? null : null);
  const effectiveMode: EditorMode = !isWide && mode === "split" ? "edit" : mode;
  const parsedBlocks = useMemo(() => (activeMemo ? parseMarkdown(activeMemo.content) : []), [activeMemo]);

  const showEditor = isWide || (editorOpen && activeMemo !== null);

  const insertSnippet = (before: string, after = "") => {
    if (!activeMemo) return;
    const el = textareaRef.current;
    if (!el) {
      onUpdateMemo(activeMemo.id, { content: `${activeMemo.content}\n${before}${after}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = activeMemo.content.slice(start, end);
    const next =
      activeMemo.content.slice(0, start) + before + selected + after + activeMemo.content.slice(end);
    onUpdateMemo(activeMemo.id, { content: next });
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + before.length + selected.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleCopy = async () => {
    if (!activeMemo) return;
    try {
      await navigator.clipboard.writeText(memoToMarkdown(activeMemo));
      onToast("마크다운을 복사했습니다");
    } catch {
      onToast("클립보드 복사에 실패했습니다");
    }
  };

  const commitTag = () => {
    if (!activeMemo) return;
    const cleaned = tagDraft.trim().replace(/^#+/, "");
    if (!cleaned) return;
    onUpdateMemo(activeMemo.id, { tags: mergeUniqueTags(activeMemo.tags, [cleaned]) });
    setTagDraft("");
  };

  return (
    <div className="workspace">
      <section className="notes-list-pane" aria-label="메모 목록">
        <div className="notes-list-header">
          <div className="notes-search">
            <Search size={13.5} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="메모, #태그 검색..."
            />
            {query && (
              <button className="icon-btn" style={{ width: 20, height: 20 }} onClick={() => setQuery("")}>
                <X size={12} />
              </button>
            )}
          </div>
          <button
            className="primary-btn"
            style={{ height: 34, padding: "0 12px", flexShrink: 0 }}
            onClick={onCreateMemo}
          >
            <FilePlus2 size={14} />
            <span>새 메모</span>
          </button>
        </div>

        <div className="notes-cards">
          {filteredMemos.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FileText size={21} />
              </div>
              <p className="empty-title">{query ? "검색 결과가 없어요" : "아직 작성한 메모가 없어요"}</p>
              <p className="empty-desc">
                회의 메모, 아이디어, 체크리스트를 따뜻한 마크다운 메모장에 가볍게 기록해 보세요.
              </p>
            </div>
          ) : (
            filteredMemos.map((memo) => {
              const selected = isWide && activeMemo?.id === memo.id;
              const preview = getMemoPreview(memo);
              return (
                <div
                  key={memo.id}
                  className={`note-card ${selected ? "selected" : ""}`}
                  onClick={() => onOpenMemo(memo.id)}
                >
                  <div className="note-card-top">
                    <span className="note-card-title">{getMemoDisplayTitle(memo)}</span>
                    {memo.pinned && <Pin size={12.5} color="var(--important)" fill="var(--important)" />}
                  </div>
                  {preview && <div className="note-card-preview">{preview}</div>}
                  <div className="note-card-foot tabular">
                    <span>{formatShortTimestamp(memo.updated_at)}</span>
                    {memo.tags.slice(0, 2).map((tg) => (
                      <span key={tg} className="meta-badge" style={{ fontSize: 10, padding: "1px 6px" }}>
                        #{tg}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {showEditor && (
        <section className="note-editor-pane" aria-label="메모 에디터">
          {!activeMemo ? (
            <div className="empty-state" style={{ margin: "auto" }}>
              <div className="empty-icon">
                <FileText size={22} />
              </div>
              <p className="empty-title">메모를 선택하거나 새로 작성하세요</p>
              <button className="primary-btn" style={{ marginTop: 6 }} onClick={onCreateMemo}>
                <FilePlus2 size={14} />
                <span>새 메모 작성</span>
              </button>
            </div>
          ) : (
            <>
              <div className="note-toolbar">
                {!isWide ? (
                  <button className="back-pill-btn" onClick={onCloseEditor}>
                    <ArrowLeft size={14.5} strokeWidth={2} />
                    <span>목록</span>
                  </button>
                ) : (
                  <div className="segmented" role="tablist" aria-label="편집기 보기 모드">
                    <button
                      className={`seg-btn ${effectiveMode === "edit" ? "active" : ""}`}
                      onClick={() => setMode("edit")}
                    >
                      편집
                    </button>
                    <button
                      className={`seg-btn ${effectiveMode === "split" ? "active" : ""}`}
                      onClick={() => setMode("split")}
                    >
                      분할
                    </button>
                    <button
                      className={`seg-btn ${effectiveMode === "preview" ? "active" : ""}`}
                      onClick={() => setMode("preview")}
                    >
                      미리보기
                    </button>
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  {!isWide && (
                    <div className="segmented" role="tablist" aria-label="보기 모드">
                      <button
                        className={`seg-btn ${effectiveMode === "edit" ? "active" : ""}`}
                        onClick={() => setMode("edit")}
                      >
                        편집
                      </button>
                      <button
                        className={`seg-btn ${effectiveMode === "preview" ? "active" : ""}`}
                        onClick={() => setMode("preview")}
                      >
                        보기
                      </button>
                    </div>
                  )}

                  <button
                    className="icon-btn"
                    onClick={() => onUpdateMemo(activeMemo.id, { pinned: !activeMemo.pinned })}
                    title={activeMemo.pinned ? "고정 해제" : "상단 고정"}
                  >
                    <Pin
                      size={14.5}
                      color={activeMemo.pinned ? "var(--important)" : "currentColor"}
                      fill={activeMemo.pinned ? "var(--important)" : "none"}
                    />
                  </button>
                  <button className="icon-btn" onClick={handleCopy} title="복사">
                    <Copy size={14} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => onExportMarkdown(activeMemo)}
                    title=".md 내보내기"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => onDeleteMemo(activeMemo.id)}
                    title="삭제"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {effectiveMode !== "preview" && (
                <div className="md-format-bar">
                  <button className="fmt-btn" onClick={() => insertSnippet("# ")} title="제목 1">
                    <Heading1 size={13} />
                  </button>
                  <button className="fmt-btn" onClick={() => insertSnippet("## ")} title="제목 2">
                    <Heading2 size={13} />
                  </button>
                  <button className="fmt-btn" onClick={() => insertSnippet("**", "**")} title="굵게">
                    B
                  </button>
                  <button className="fmt-btn" onClick={() => insertSnippet("- [ ] ")} title="체크리스트">
                    <ListTodo size={13} />
                    <span>체크</span>
                  </button>
                  <button className="fmt-btn" onClick={() => insertSnippet("```\n", "\n```")} title="코드">
                    <Code2 size={13} />
                  </button>
                  <button className="fmt-btn" onClick={() => insertSnippet("\n---\n")} title="구분선">
                    <Minus size={13} />
                  </button>
                </div>
              )}

              <div className="note-editor-header">
                <input
                  className="note-title-input"
                  value={activeMemo.title}
                  onChange={(e) => onUpdateMemo(activeMemo.id, { title: e.target.value })}
                  placeholder="제목 없는 메모"
                />
                <div className="chip-row" style={{ alignItems: "center" }}>
                  {activeMemo.tags.map((tg) => (
                    <button
                      key={tg}
                      className="tag-chip-removable"
                      onClick={() =>
                        onUpdateMemo(activeMemo.id, { tags: activeMemo.tags.filter((x) => x !== tg) })
                      }
                      title="클릭하여 태그 제거"
                    >
                      <span>#{tg}</span>
                      <X size={11} />
                    </button>
                  ))}
                  <input
                    className="inline-input"
                    style={{ width: 120, height: 25, fontSize: 11.5 }}
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitTag();
                      }
                    }}
                    placeholder="+ 태그..."
                  />
                </div>
              </div>

              <div className="note-editor-body">
                {effectiveMode !== "preview" && (
                  <textarea
                    ref={textareaRef}
                    className="note-textarea"
                    value={activeMemo.content}
                    onChange={(e) => onUpdateMemo(activeMemo.id, { content: e.target.value })}
                    placeholder="마크다운으로 자유롭게 적어보세요... (# 제목, - [ ] 체크리스트, **강조**)"
                  />
                )}

                {effectiveMode !== "edit" && (
                  <div className={`note-preview ${effectiveMode === "preview" ? "full" : ""}`}>
                    {parsedBlocks.length === 0 ? (
                      <p className="md-p" style={{ color: "var(--text-tertiary)" }}>
                        작성한 마크다운이 여기에 미리보기로 표시됩니다.
                      </p>
                    ) : (
                      parsedBlocks.map((block, idx) => {
                        switch (block.type) {
                          case "heading":
                            if (block.level === 1)
                              return (
                                <h1 key={idx} className="md-h1">
                                  {renderInline(block.tokens)}
                                </h1>
                              );
                            if (block.level === 2)
                              return (
                                <h2 key={idx} className="md-h2">
                                  {renderInline(block.tokens)}
                                </h2>
                              );
                            return (
                              <h3 key={idx} className="md-h3">
                                {renderInline(block.tokens)}
                              </h3>
                            );
                          case "hr":
                            return <hr key={idx} className="md-hr" />;
                          case "quote":
                            return (
                              <blockquote key={idx} className="md-quote">
                                {renderInline(block.tokens)}
                              </blockquote>
                            );
                          case "codeblock":
                            return (
                              <pre key={idx} className="md-codeblock">
                                <code>{block.code}</code>
                              </pre>
                            );
                          case "check":
                            return (
                              <div
                                key={idx}
                                className="md-check-row"
                                onClick={() =>
                                  onUpdateMemo(activeMemo.id, {
                                    content: toggleMarkdownChecklistLine(activeMemo.content, block.lineIndex),
                                  })
                                }
                              >
                                <span
                                  className={`subtask-check ${block.checked ? "checked" : ""}`}
                                  style={{ marginTop: 3 }}
                                >
                                  <Check size={10} strokeWidth={3} />
                                </span>
                                <span
                                  style={{
                                    textDecoration: block.checked ? "line-through" : "none",
                                    color: block.checked ? "var(--text-done)" : "var(--text-primary)",
                                  }}
                                >
                                  {renderInline(block.tokens)}
                                </span>
                              </div>
                            );
                          case "bullet":
                            return (
                              <div key={idx} className="md-bullet-row">
                                <span style={{ color: "var(--accent)", fontWeight: 700 }}>•</span>
                                <span>{renderInline(block.tokens)}</span>
                              </div>
                            );
                          case "ordered":
                            return (
                              <div key={idx} className="md-bullet-row">
                                <span className="tabular" style={{ color: "var(--text-secondary)", fontWeight: 600 }}>
                                  {block.index}
                                </span>
                                <span>{renderInline(block.tokens)}</span>
                              </div>
                            );
                          case "spacer":
                            return <div key={idx} className="md-spacer" />;
                          default:
                            return (
                              <p key={idx} className="md-p">
                                {renderInline(block.tokens)}
                              </p>
                            );
                        }
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="note-statusbar tabular">
                <span>자동 저장됨 · {formatShortTimestamp(activeMemo.updated_at)}</span>
                <span>{activeMemo.content.length}자</span>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};
