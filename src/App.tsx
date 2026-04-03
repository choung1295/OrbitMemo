"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import type { Folder } from "./lib/types";
import {
  listNotes,
  listFolders,
  createNote,
  createFolder as createFolderApi,
  readNote,
  saveNote,
} from "./lib/storage";
import { setTheme, setMode, initTheme } from "./lib/theme";
import type { ThemeName, ThemeMode } from "./lib/theme";
import FolderTree from "./components/FolderTree";
import NoteDetail from "./components/NoteDetail";
import OpenTabs from "./components/OpenTabs";
import ThemeToggle from "./components/ThemeToggle";

interface NoteMeta {
  id: string;
  title: string;
  folder_id: string;
  created_at: string;
  updated_at: string;
}

const SIDEBAR_MIN = 0;
const PANEL_MIN = 0;
const STORAGE_KEY_STACK = "orbit-card-stack";
const STACK_LIMIT = 30;
const SLIT_WIDTH = 44;
const EDITOR_MIN_WIDTH = 300;

// 기본 패널 비율: 22% / 56% / 22%
function calcSidebarWidth() { return typeof window !== "undefined" ? Math.round(window.innerWidth * 0.22) : 264; }
function calcPanelWidth()   { return typeof window !== "undefined" ? Math.round(window.innerWidth * 0.22) : 264; }
function getWindowWidth()   { return typeof window !== "undefined" ? window.innerWidth : 1200; }

function loadSavedStack(): { ids: string[]; activeId: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_STACK);
    if (saved) {
      return JSON.parse(saved) as { ids: string[]; activeId: string | null };
    }
  } catch {
    // ignore
  }
  return { ids: [], activeId: null };
}

function App() {
  const [notes, setNotes] = useState<NoteMeta[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [currentContent, setCurrentContent] = useState<string>("");
  const [openNoteIds, setOpenNoteIds] = useState<string[]>([]);
  const [focusedNoteId, setFocusedNoteId] = useState<string | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<ThemeName>("sage-green");
  const [currentMode, setCurrentMode] = useState<ThemeMode>("light");
  const [hoveredSlitId, setHoveredSlitId] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(0);
  const [panelWidth, setPanelWidth] = useState(0);
  const [centerWidth, setCenterWidth] = useState(0);
  const [isResizing, setIsResizing] = useState(false);
  const [draggingHandle, setDraggingHandle] = useState<"left" | "right" | null>(null);

  const sidebarRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLElement>(null);
  const latestReadRequestRef = useRef(0);

  // 마운트 후 실제 창 크기 기반 패널 너비 설정 (SSR hydration 불일치 방지)
  useEffect(() => {
    setSidebarWidth(calcSidebarWidth());
    setPanelWidth(calcPanelWidth());
  }, []);

  // 카드 스택 localStorage 저장
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY_STACK,
      JSON.stringify({ ids: openNoteIds, activeId: selectedNoteId })
    );
  }, [openNoteIds, selectedNoteId]);

  // 드래그 리사이즈
  const handleMouseDown = useCallback(
    (side: "left" | "right", e: React.MouseEvent) => {
      e.preventDefault();
      setIsResizing(true);
      setDraggingHandle(side);
      const startX = e.clientX;
      const startWidth = side === "left" ? sidebarWidth : panelWidth;
      let moved = false;

      const onMouseMove = (ev: MouseEvent) => {
        if (Math.abs(ev.clientX - startX) > 3) moved = true;
        const delta = side === "left" ? ev.clientX - startX : startX - ev.clientX;
        const newWidth = Math.min(Math.max(startWidth + delta, 0), getWindowWidth() - 8);
        if (side === "left") {
          setSidebarWidth(newWidth);
          if (newWidth > getWindowWidth() - panelWidth - 20) setPanelWidth(0);
        } else {
          setPanelWidth(newWidth);
          if (newWidth > getWindowWidth() - sidebarWidth - 20) setSidebarWidth(0);
        }
      };

      const onMouseUp = () => {
        setIsResizing(false);
        setDraggingHandle(null);

        // 클릭(움직임 없음)이면 기본 비율로 복원
        if (!moved) {
          setSidebarWidth(calcSidebarWidth());
          setPanelWidth(calcPanelWidth());
        }

        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    },
    [sidebarWidth, panelWidth]
  );

  // 테마 초기화
  useEffect(() => {
    const { theme, mode } = initTheme();
    setCurrentTheme(theme);
    setCurrentMode(mode);
  }, []);

  const handleChangeTheme = useCallback((theme: ThemeName) => {
    setCurrentTheme(theme);
    setTheme(theme);
  }, []);

  const handleToggleMode = useCallback(() => {
    setCurrentMode((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      setMode(next);
      return next;
    });
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [loadedNotes, loadedFolders] = await Promise.all([
        listNotes(),
        listFolders(),
      ]);
      setNotes(loadedNotes);
      setFolders(loadedFolders);
    } catch (err: unknown) {
      console.error("Failed to load data:", err);
    }
  }, []);

  // 앱 시작 시 데이터 로드 + 저장된 스택 복원
  useEffect(() => {
    loadData().then(() => {
      const saved = loadSavedStack();
      if (saved.ids.length > 0) {
        setOpenNoteIds(saved.ids.slice(-STACK_LIMIT));
        if (saved.activeId) {
          readNote(saved.activeId)
            .then((content) => {
              setCurrentContent(content);
              setSelectedNoteId(saved.activeId);
            })
            .catch(() => {});
        }
      }
    });
  }, [loadData]);

  useEffect(() => {
    const node = centerRef.current;
    if (!node) return;

    const updateWidth = () => {
      setCenterWidth(node.clientWidth);
    };

    updateWidth();

    const observer = new ResizeObserver(() => {
      updateWidth();
    });

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  const addToOpenNotes = useCallback((id: string) => {
    setOpenNoteIds((prev) => {
      const next = prev.filter((noteId) => noteId !== id);
      next.push(id);
      return next.slice(-STACK_LIMIT);
    });
  }, []);

  const loadNoteContent = useCallback(async (id: string) => {
    const requestId = latestReadRequestRef.current + 1;
    latestReadRequestRef.current = requestId;

    try {
      const content = await readNote(id);
      if (latestReadRequestRef.current !== requestId) return;
      setCurrentContent(content);
      setSelectedNoteId(id);
    } catch (err: unknown) {
      console.error("Failed to read note:", err);
    }
  }, []);

  const handleSelectNote = useCallback(
    async (id: string) => {
      addToOpenNotes(id);
      setFocusedNoteId(null);
      await loadNoteContent(id);
    },
    [addToOpenNotes, loadNoteContent]
  );

  const handleSelectStackNote = useCallback(
    async (id: string) => {
      flushSync(() => {
        setFocusedNoteId(id);
        setSelectedNoteId(id);
      });
      await loadNoteContent(id);
    },
    [loadNoteContent]
  );

  const handleContentChange = useCallback(
    async (noteId: string, content: string) => {
      setCurrentContent(content);
      try {
        const updatedMeta = await saveNote(noteId, content);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? { ...n, title: updatedMeta.title, updated_at: updatedMeta.updated_at }
              : n
          )
        );
      } catch (err: unknown) {
        console.error("Failed to save note:", err);
      }
    },
    []
  );

  const handleNewNote = useCallback(async () => {
    try {
      const folderId = selectedFolderId || "root";
      const note = await createNote(folderId, "");
      await loadData();
      setCurrentContent("");
      addToOpenNotes(note.id);
      setSelectedNoteId(note.id);
      setFocusedNoteId(null);
    } catch (err: unknown) {
      console.error("Failed to create note:", err);
    }
  }, [selectedFolderId, loadData, addToOpenNotes]);

  const handleCreateFolder = useCallback(
    async (name: string, parentId: string | null) => {
      try {
        await createFolderApi(name, "\uD83D\uDCC2", parentId);
        await loadData();
      } catch (err: unknown) {
        console.error("Failed to create folder:", err);
      }
    },
    [loadData]
  );

  const handleSelectFolder = useCallback((id: string | null) => {
    setSelectedFolderId(id);
  }, []);

  const handleCloseCard = useCallback(
    (id: string) => {
      setOpenNoteIds((prev) => {
        const filtered = prev.filter((nid) => nid !== id);
        if (selectedNoteId === id) {
          const nextId = filtered.length > 0 ? filtered[filtered.length - 1] : null;
          if (nextId) {
            readNote(nextId).then((c) => {
              setCurrentContent(c);
              setSelectedNoteId(nextId);
            });
          } else {
            setCurrentContent("");
            setSelectedNoteId(null);
            setFocusedNoteId(null);
          }
        }
        return filtered;
      });
    },
    [selectedNoteId]
  );

  const handleCloseAll = useCallback(() => {
    setOpenNoteIds([]);
    setSelectedNoteId(null);
    setCurrentContent("");
    setFocusedNoteId(null);
  }, []);

  const handleClean = useCallback(() => {
    setOpenNoteIds((prev) => prev.slice(0, 5));
  }, []);

  const handleFocus = useCallback(() => {
    if (selectedNoteId) {
      flushSync(() => {
        setOpenNoteIds([selectedNoteId]);
        setFocusedNoteId(selectedNoteId);
      });
    }
  }, [selectedNoteId]);

  const isFocusMode = focusedNoteId !== null;
  const activeNoteId = isFocusMode ? focusedNoteId : selectedNoteId;

  const openNotes = openNoteIds
    .map((id) => {
      const note = notes.find((n) => n.id === id);
      return note ? { id: note.id, title: note.title } : null;
    })
    .filter((n): n is { id: string; title: string } => n !== null);
  const stackNotes = openNotes.filter((note) => note.id !== selectedNoteId);
  const visibleStackCount = Math.max(
    0,
    Math.floor(Math.max(centerWidth - EDITOR_MIN_WIDTH, 0) / SLIT_WIDTH)
  );
  const visibleStackNotes =
    visibleStackCount > 0 ? stackNotes.slice(-visibleStackCount) : [];

  return (
    <div
      className="app-container"
      style={{
        ...styles.container,
        cursor: isResizing ? "col-resize" : undefined,
        userSelect: isResizing ? "none" : undefined,
      }}
    >
      {/* 단일 헤더 */}
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-brand">Orbit Memo</div>
          <div className="app-header-divider" />
          <div className="app-header-notes">
            <span className="app-header-notes-title">NOTES</span>
            <button
              className="app-header-notes-add"
              onClick={() => setCreatingFolder(true)}
              title="New Folder"
            >
              +
            </button>
          </div>
        </div>
        <div className="app-header-spacer" />
        <div className="app-header-actions">
          <ThemeToggle
            currentTheme={currentTheme}
            currentMode={currentMode}
            onChangeTheme={handleChangeTheme}
            onToggleMode={handleToggleMode}
          />
          <button
            className="app-header-logout-btn"
            onClick={async () => {
              const { createClient } = await import("./lib/supabase/client");
              await createClient().auth.signOut();
              window.location.href = "/auth/login";
            }}
            title="로그아웃"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 3분할 레이아웃 */}
      <div style={styles.body}>
        {/* 좌측 — 폴더 트리 + 노트 목록 */}
        <aside
          ref={sidebarRef}
          style={{ ...styles.leftPanel, width: sidebarWidth }}
        >
          <button className="sidebar-new-note-btn" onClick={handleNewNote}>
            + New Note
          </button>
          <FolderTree
            folders={folders}
            notes={notes}
            selectedNoteId={selectedNoteId}
            selectedFolderId={selectedFolderId}
            onSelectNote={handleSelectNote}
            onSelectFolder={handleSelectFolder}
            onCreateFolder={handleCreateFolder}
            creatingFolder={creatingFolder}
            onCreatingFolderChange={setCreatingFolder}
          />
          {/* 좌측 하단 — 카드 스택 관리 버튼 */}
          {openNotes.length > 0 && (
            <div style={styles.sidebarFooter}>
              <button style={styles.sidebarFooterBtn} onClick={handleClean}>Clean</button>
              <button style={styles.sidebarFooterBtn} onClick={handleFocus}>Focus</button>
              <button style={styles.sidebarFooterBtn} onClick={handleCloseAll}>Close All</button>
            </div>
          )}
        </aside>

        {/* 핸들 1 */}
        <div
          className={`resize-handle${sidebarWidth < 20 ? " collapsed" : ""}`}
          style={{
            ...styles.resizeHandle,
            width: sidebarWidth < 20 ? 10 : 4,
            background: draggingHandle === "left" ? "var(--accent)" : undefined,
          }}
          onMouseDown={(e) => handleMouseDown("left", e)}
          title={sidebarWidth < 20 ? "클릭해서 패널 열기" : undefined}
        >
          {sidebarWidth < 20 && <span style={styles.handleHint}>›</span>}
        </div>

        {/* 중앙 — 카드 스택 */}
        <main ref={centerRef} style={styles.centerPanel}>
          {openNotes.length === 0 ? (
            <div style={styles.emptyEditor}>
              <div style={styles.emptyEditorText}>
                Select a note or create a new one
              </div>
            </div>
          ) : isFocusMode && activeNoteId ? (
            <div style={styles.focusEditor}>
              <NoteDetail
                noteId={activeNoteId}
                content={currentContent}
                onContentChange={handleContentChange}
              />
            </div>
          ) : (
            <div style={styles.cardStack}>
              {/* 슬릿들 (비활성 카드) */}
              {visibleStackNotes.map((card) => {
                return (
                  <div
                    key={card.id}
                    style={styles.cardSlit}
                    onClick={() => handleSelectStackNote(card.id)}
                    onMouseEnter={() => setHoveredSlitId(card.id)}
                    onMouseLeave={() => setHoveredSlitId((prev) => (prev === card.id ? null : prev))}
                  >
                    <span style={styles.slitTitle}>
                      {card.title || "Untitled"}
                    </span>
                    <span
                      style={{
                        ...styles.slitClose,
                        opacity: hoveredSlitId === card.id ? 0.7 : 0,
                        pointerEvents: hoveredSlitId === card.id ? "auto" : "none",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseCard(card.id);
                      }}
                    >
                      {"\u2715"}
                    </span>
                  </div>
                );
              })}

              {/* 펼쳐진 카드 (활성) */}
              {selectedNoteId && (
                <div style={styles.cardOpen}>
                  <NoteDetail
                    noteId={selectedNoteId}
                    content={currentContent}
                    onContentChange={handleContentChange}
                  />
                </div>
              )}
            </div>
          )}
        </main>

        {/* 핸들 2 */}
        <div
          className={`resize-handle${panelWidth < 20 ? " collapsed" : ""}`}
          style={{
            ...styles.resizeHandle,
            width: panelWidth < 20 ? 10 : 4,
            background: draggingHandle === "right" ? "var(--accent)" : undefined,
          }}
          onMouseDown={(e) => handleMouseDown("right", e)}
          title={panelWidth < 20 ? "클릭해서 패널 열기" : undefined}
        >
          {panelWidth < 20 && <span style={styles.handleHint}>‹</span>}
        </div>

        {/* 우측 — 열린 노트 스택 */}
        <aside
          ref={panelRef}
          style={{ ...styles.rightPanel, width: panelWidth }}
        >
          <OpenTabs />
        </aside>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    overflow: "hidden",
  },
  body: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },
  leftPanel: {
    minWidth: SIDEBAR_MIN,
    flexShrink: 0,
    backgroundColor: "var(--bg-sidebar)",
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
    transition: "background 0.2s ease",
    borderRight: "1px solid var(--border-color)",
  },
  sidebarFooter: {
    display: "flex",
    gap: 4,
    padding: "8px 10px",
    borderTop: "1px solid var(--border-color)",
    flexShrink: 0,
  },
  sidebarFooterBtn: {
    flex: 1,
    padding: "5px 0",
    border: "1px solid var(--border-color)",
    borderRadius: 4,
    background: "var(--bg-button)",
    cursor: "pointer",
    fontSize: 11,
    fontFamily: "inherit",
    color: "var(--text-secondary)",
  },
  resizeHandle: {
    width: 4,
    flexShrink: 0,
    cursor: "col-resize",
    background: "transparent",
    transition: "background 0.15s ease",
    position: "relative" as const,
    zIndex: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  handleHint: {
    position: "absolute" as const,
    fontSize: 16,
    color: "var(--text-muted)",
    pointerEvents: "none" as const,
    opacity: 0.6,
    lineHeight: 1,
  },
  centerPanel: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    backgroundColor: "var(--bg-editor)",
    display: "flex",
    flexDirection: "row" as const,
    transition: "background 0.2s ease",
  },
  cardStack: {
    display: "flex",
    flexDirection: "row" as const,
    width: "100%",
    height: "100%",
    overflow: "hidden",
  },
  cardSlit: {
    width: 44,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 0",
    backgroundColor: "var(--bg-sidebar)",
    borderRight: "1px solid var(--border-color)",
    cursor: "pointer",
    transition: "background 0.15s ease",
    overflow: "hidden",
    position: "relative" as const,
  },
  slitTitle: {
    writingMode: "vertical-rl" as const,
    textOrientation: "mixed" as const,
    fontSize: 15,
    fontWeight: 500,
    color: "var(--text-stack)",
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxHeight: "calc(100% - 40px)",
    flex: 1,
    padding: "8px 0",
  },
  slitClose: {
    fontSize: 10,
    color: "var(--text-muted)",
    width: 20,
    height: 20,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 3,
    flexShrink: 0,
    transition: "background 0.15s ease, color 0.15s ease, opacity 0.15s ease",
    cursor: "pointer",
  },
  cardOpen: {
    flex: 1,
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
    backgroundColor: "var(--bg-editor)",
    minWidth: 300,
  },
  focusEditor: {
    flex: 1,
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
    backgroundColor: "var(--bg-editor)",
    width: "100%",
  },
  rightPanel: {
    minWidth: PANEL_MIN,
    flexShrink: 0,
    backgroundColor: "var(--bg-panel)",
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
    transition: "background 0.2s ease",
    borderLeft: "1px solid var(--border-color)",
  },
  emptyEditor: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyEditorText: {
    fontSize: 14,
    color: "var(--text-muted)",
  },
  rightHandleOverlay: {
    position: "fixed" as const,
    right: 0,
    top: "50%",
    transform: "translateY(-50%)",
    width: 10,
    height: 60,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "col-resize",
    zIndex: 100,
    background: "rgba(255,255,255,0.04)",
    borderRadius: "6px 0 0 6px",
  },
};

export default App;
