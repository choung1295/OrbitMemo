import { redirect } from "next/navigation";
import { createServerClient } from "@/src/lib/supabase/server";
import App from "@/src/App";

export default async function Page() {
  const supabase = await createServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  console.log("[page] user:", user?.email ?? "none", "error:", error?.message ?? "none");

  if (!user) {
    redirect("/auth/login");
  }

  return <App />;
}
