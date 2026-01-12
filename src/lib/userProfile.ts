import { supabase } from "@/lib/supabaseClient";

export type UserRole = "facility" | "musician";

export async function getMyRole(): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("role")
    .single();

  if (error) return null; // 行がない or 未ログインなど
  return (data?.role as UserRole) ?? null;
}

export async function setMyRole(role: UserRole): Promise<void> {
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error("未ログインです");

  const userId = userData.user.id;

  const { error } = await supabase.from("user_profiles").upsert({
    id: userId,
    role,
  });

  if (error) throw new Error(error.message);
}