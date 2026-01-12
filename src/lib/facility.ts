import { supabase } from "@/lib/supabaseClient";

export async function ensureFacilityAccount(): Promise<void> {
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error("未ログインです");

  const userId = userData.user.id;

  // すでにあるか確認
  const { data, error } = await supabase
    .from("facility_accounts")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  // ないなら作る（初回だけ）
  if (!data) {
    const { error: insErr } = await supabase.from("facility_accounts").insert({
      id: userId,
      name: "未設定の施設",
    });
    if (insErr) throw new Error(insErr.message);
  } else if (error) {
    // maybeSingleでもエラーになるケースを拾う
    throw new Error((error as any).message);
  }
}