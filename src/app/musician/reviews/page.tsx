"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

type Row = {
  id: string;
  rating: number | null;
  comment: string | null;
  created_at: string;
  application_id: string;
};

export default function MusicianReviewsPage() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        setErr(null);
        setLoading(true);

        const role = await getMyRole();
        if (role !== "musician") {
          location.replace("/");
          return;
        }

        const { data, error } = await supabase
          .from("reviews")
          .select("id,rating,comment,created_at,application_id")
          .order("created_at", { ascending: false });

        if (error) throw new Error(error.message);
        setRows((data ?? []) as Row[]);
      } catch (e: any) {
        console.error(e);
        setErr(e?.message ?? "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  if (loading) return <main style={{ padding: 24 }}>読み込み中…</main>;

  return (
    <main style={{ padding: 24 }}>
      <a href="/musician">← 演奏家ホーム</a>
      <h1 style={{ marginTop: 8 }}>レビュー</h1>

      {err && <p style={{ color: "crimson" }}>{err}</p>}

      {rows.length === 0 ? (
        <p style={{ opacity: 0.8 }}>まだレビューがありません。</p>
      ) : (
        <ul style={{ marginTop: 10 }}>
          {rows.map((r) => (
            <li key={r.id} style={{ marginBottom: 12 }}>
              <div>
                <strong>評価: {r.rating ?? "—"}</strong>{" "}
                <span style={{ opacity: 0.7 }}>
                  / {new Date(r.created_at).toLocaleString()}
                </span>
              </div>
              {r.comment && <div style={{ opacity: 0.9 }}>{r.comment}</div>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}