import { NextResponse } from "next/server";
import { createServerClient } from "@/src/lib/supabase/server";

// 폴더 목록 조회
export async function GET() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("folders")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

// 폴더 생성
export async function POST(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    name: string;
    icon: string;
    parent_id: string | null;
  };

  const { data, error } = await supabase
    .from("folders")
    .insert({
      user_id: user.id,
      name: body.name,
      icon: body.icon,
      parent_id: body.parent_id,
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

// 폴더 수정 (이름, 아이콘)
export async function PUT(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    id: string;
    name?: string;
    icon?: string;
  };

  const updates: Record<string, string> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.icon !== undefined) updates.icon = body.icon;

  const { error } = await supabase
    .from("folders")
    .update(updates)
    .eq("id", body.id);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

// 폴더 삭제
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

  const { error } = await supabase.from("folders").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
