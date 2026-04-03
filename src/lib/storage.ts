import type { Note, Folder } from "./types";

interface NoteMeta {
  id: string;
  title: string;
  folder_id: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

// --- Notes ---

export async function createNote(folderId: string, content: string): Promise<Note> {
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder_id: folderId, content }),
  });
  const json = (await res.json()) as ApiResponse<Note>;
  if (!json.success) throw new Error(json.error ?? "노트 생성에 실패했어요.");
  return json.data;
}

export async function readNote(id: string): Promise<string> {
  const res = await fetch(`/api/notes?id=${id}`);
  const json = (await res.json()) as ApiResponse<{ content: string }>;
  if (!json.success) throw new Error(json.error ?? "노트를 불러올 수 없어요.");
  return json.data.content ?? "";
}

export async function saveNote(id: string, content: string): Promise<NoteMeta> {
  const res = await fetch("/api/notes", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, content }),
  });
  const json = (await res.json()) as ApiResponse<NoteMeta>;
  if (!json.success) throw new Error(json.error ?? "저장에 실패했어요.");
  return json.data;
}

export async function deleteNote(id: string): Promise<void> {
  const res = await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
  const json = (await res.json()) as ApiResponse<null>;
  if (!json.success) throw new Error(json.error ?? "삭제에 실패했어요.");
}

export async function listNotes(): Promise<NoteMeta[]> {
  const res = await fetch("/api/notes");
  const json = (await res.json()) as ApiResponse<NoteMeta[]>;
  if (!json.success) throw new Error(json.error ?? "목록을 불러올 수 없어요.");
  return json.data;
}

export async function moveNote(id: string, folderId: string): Promise<void> {
  const res = await fetch("/api/notes", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, folder_id: folderId }),
  });
  const json = (await res.json()) as ApiResponse<NoteMeta>;
  if (!json.success) throw new Error(json.error ?? "이동에 실패했어요.");
}

// --- Folders ---

export async function createFolder(
  name: string,
  icon: string,
  parentId: string | null
): Promise<Folder> {
  const res = await fetch("/api/folders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon, parent_id: parentId }),
  });
  const json = (await res.json()) as ApiResponse<Folder>;
  if (!json.success) throw new Error(json.error ?? "폴더 생성에 실패했어요.");
  return json.data;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const res = await fetch("/api/folders", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, name }),
  });
  const json = (await res.json()) as ApiResponse<null>;
  if (!json.success) throw new Error(json.error ?? "이름 변경에 실패했어요.");
}

export async function updateFolderIcon(id: string, icon: string): Promise<void> {
  const res = await fetch("/api/folders", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, icon }),
  });
  const json = (await res.json()) as ApiResponse<null>;
  if (!json.success) throw new Error(json.error ?? "아이콘 변경에 실패했어요.");
}

export async function deleteFolder(id: string): Promise<void> {
  const res = await fetch(`/api/folders?id=${id}`, { method: "DELETE" });
  const json = (await res.json()) as ApiResponse<null>;
  if (!json.success) throw new Error(json.error ?? "폴더 삭제에 실패했어요.");
}

export async function listFolders(): Promise<Folder[]> {
  const res = await fetch("/api/folders");
  const json = (await res.json()) as ApiResponse<Folder[]>;
  if (!json.success) throw new Error(json.error ?? "폴더 목록을 불러올 수 없어요.");
  return json.data;
}
