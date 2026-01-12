import { supabase } from "@/lib/supabaseClient";

export default async function SupabaseTestPage() {
  const { data, error } = await supabase.auth.getSession();

  return (
    <main style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Supabase 接続テスト</h1>

      {error ? (
        <pre>ERROR: {error.message}</pre>
      ) : (
        <pre>OK: connected. session = {JSON.stringify(data.session, null, 2)}</pre>
      )}

      <p style={{ marginTop: 12, opacity: 0.7 }}>
        ※まだログインしてないので session は null でOKです
      </p>
    </main>
  );
}