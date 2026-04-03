import { useState } from "react";
import type { Folder } from "../lib/types";

interface NoteMeta {
  id: string;
  title: string;
  folder_id: string;
  created_at: string;
  updated_at: string;
}

interface FolderTreeProps {
  folders: Folder[];
  notes: NoteMeta[];
  selectedNoteId: string | null;
  selectedFolderId: string | null;
  onSelectNote: (id: string) => void;
  onSelectFolder: (id: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  creatingFolder: boolean;
  onCreatingFolderChange: (value: boolean) => void;
}

function FolderTree({
  folders,
  notes,
  selectedNoteId,
  selectedFolderId,
  onSelectNote,
  onSelectFolder,
  onCreateFolder,
  creatingFolder,
  onCreatingFolderChange,
}: FolderTreeProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [newFolderName, setNewFolderName] = useState("");

  const toggleCollapse = (folderId: string) => {
    setCollapsed((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (name) {
      onCreateFolder(name, selectedFolderId);
      setNewFolderName("");
      onCreatingFolderChange(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCreateFolder();
    } else if (e.key === "Escape") {
      onCreatingFolderChange(false);
      setNewFolderName("");
    }
  };

  const rootFolders = folders.filter((f) => f.parent_id === null);
  const rootNotes = notes.filter(
    (n) => !folders.some((f) => f.id === n.folder_id)
  );

  const getChildFolders = (parentId: string) =>
    folders.filter((f) => f.parent_id === parentId);

  const getFolderNotes = (folderId: string) =>
    notes.filter((n) => n.folder_id === folderId);

  const renderFolder = (folder: Folder, depth: number) => {
    const isCollapsed = collapsed[folder.id] ?? false;
    const childFolders = getChildFolders(folder.id);
    const folderNotes = getFolderNotes(folder.id);
    const isSelected = selectedFolderId === folder.id;

    return (
      <div key={folder.id}>
        <div
          style={{
            ...styles.folderRow,
            paddingLeft: 14 + depth * 16,
            backgroundColor: isSelected ? "var(--bg-item-hover)" : "transparent",
          }}
          onClick={() => {
            onSelectFolder(folder.id);
            toggleCollapse(folder.id);
          }}
        >
          <span style={styles.folderArrow}>
            {childFolders.length > 0 || folderNotes.length > 0
              ? isCollapsed
                ? "\u25B6"
                : "\u25BC"
              : " "}
          </span>
          <span style={styles.folderIcon}>{folder.icon || "\uD83D\uDCC2"}</span>
          <span style={styles.folderName}>{folder.name}</span>
        </div>
        {!isCollapsed && (
          <>
            {childFolders.map((cf) => renderFolder(cf, depth + 1))}
            {folderNotes.map((note) => renderNoteItem(note, depth + 1))}
          </>
        )}
      </div>
    );
  };

  const renderNoteItem = (note: NoteMeta, depth: number) => {
    const isSelected = selectedNoteId === note.id;
    return (
      <div
        key={note.id}
        style={{
          ...styles.noteRow,
          paddingLeft: 14 + depth * 16 + 20,
          backgroundColor: isSelected ? "var(--bg-item-active)" : "transparent",
          color: isSelected ? "var(--accent)" : "var(--text-primary)",
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectNote(note.id);
        }}
      >
        <span style={styles.noteIcon}>{"\uD83D\uDCC4"}</span>
        <span style={styles.noteTitle}>{note.title}</span>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        {creatingFolder && (
          <div style={styles.newFolderRow}>
            <span style={styles.folderIcon}>{"\uD83D\uDCC2"}</span>
            <input
              style={styles.newFolderInput}
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                if (!newFolderName.trim()) {
                  onCreatingFolderChange(false);
                }
              }}
              placeholder="Folder name"
              autoFocus
            />
          </div>
        )}
        {rootFolders.map((f) => renderFolder(f, 0))}
        {rootNotes.map((n) => renderNoteItem(n, 0))}
        {folders.length === 0 && notes.length === 0 && !creatingFolder && (
          <div style={styles.emptyMessage}>No notes yet</div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    overflow: "hidden",
  },
  content: {
    flex: 1,
    overflow: "auto",
    paddingTop: 4,
    paddingBottom: 4,
  },
  folderRow: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    padding: "5px 14px",
    cursor: "pointer",
    fontSize: 13,
    userSelect: "none" as const,
  },
  folderArrow: {
    fontSize: 8,
    width: 12,
    textAlign: "center" as const,
    color: "var(--text-secondary)",
  },
  folderIcon: {
    fontSize: 14,
    width: 20,
    textAlign: "center" as const,
  },
  folderName: {
    fontSize: 13,
    fontWeight: 500,
    color: "var(--text-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
  },
  noteRow: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    padding: "4px 14px",
    cursor: "pointer",
    fontSize: 13,
    userSelect: "none" as const,
  },
  noteIcon: {
    fontSize: 12,
    width: 16,
    textAlign: "center" as const,
    opacity: 0.6,
  },
  noteTitle: {
    fontSize: 13,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
  },
  newFolderRow: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    padding: "4px 14px",
  },
  newFolderInput: {
    flex: 1,
    border: "1px solid var(--border-color)",
    borderRadius: 4,
    padding: "3px 8px",
    fontSize: 13,
    fontFamily: "inherit",
    background: "var(--bg-editor)",
    color: "var(--text-primary)",
    outline: "none",
  },
  emptyMessage: {
    padding: "12px 14px",
    fontSize: 13,
    color: "var(--text-secondary)",
  },
};

export default FolderTree;
