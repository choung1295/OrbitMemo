import { NextResponse } from "next/server";
import { createServerClient } from "@/src/lib/supabase/server";

const FREE_NOTE_LIMIT = 50;
const PRO_NOTE_LIMIT = 1000;

// 노트 목록 조회
export async function GET(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  // 단일 노트 content 조회
  if (id) {
    const { data, error } = await supabase
      .from("notes")
      .select("content")
      .eq("id", id)
      .single();

    if (error || !data) {
      return NextResponse.json({ success: false, error: error?.message }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  }

  // 전체 목록
  const { data, error } = await supabase
    .from("notes")
    .select("id, title, folder_id, created_at, updated_at")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

// 노트 생성
export async function POST(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data: plan } = await supabase
    .from("user_plans")
    .select("plan, note_count")
    .eq("user_id", user.id)
    .single();

  const currentPlan = plan?.plan ?? "free";
  const noteCount = plan?.note_count ?? 0;
  const limit = currentPlan === "pro" ? PRO_NOTE_LIMIT : FREE_NOTE_LIMIT;

  if (noteCount >= limit) {
    return NextResponse.json(
      {
        success: false,
        error: currentPlan === "free"
          ? `무료 플랜은 노트를 최대 ${FREE_NOTE_LIMIT}개까지 만들 수 있어요.`
          : `현재 플랜의 노트 한도(${PRO_NOTE_LIMIT}개)에 도달했어요.`,
      },
      { status: 403 }
    );
  }

  const body = await request.json() as { folder_id: string; content: string };
  const { folder_id, content } = body;
  const title = content.split("\n")[0].trim() || "Untitled";
  const storage_size = new TextEncoder().encode(content).length;

  const { data: note, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title,
      content,
      folder_id: folder_id === "root" ? null : folder_id,
      storage_size,
    })
    .select()
    .single();

  if (error || !note) {
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
  }

  await supabase
    .from("user_plans")
    .upsert({ user_id: user.id, plan: currentPlan, note_count: noteCount + 1 });

  return NextResponse.json({ success: true, data: note });
}

// 노트 수정
export async function PUT(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    id: string;
    content?: string;
    folder_id?: string;
  };

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.content !== undefined) {
    updates.content = body.content;
    updates.title = body.content.split("\n")[0].trim() || "Untitled";
    updates.storage_size = new TextEncoder().encode(body.content).length;
  }

  if (body.folder_id !== undefined) {
    updates.folder_id = body.folder_id === "root" ? null : body.folder_id;
  }

  const { data, error } = await supabase
    .from("notes")
    .update(updates)
    .eq("id", body.id)
    .select("id, title, folder_id, created_at, updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

// 노트 삭제
export async function DELETE(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
  }

  const { error } = await supabase.from("notes").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
