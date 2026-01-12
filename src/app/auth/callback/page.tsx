"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    // このページが開かれた時点で、URLに認証コードが含まれているはず
    // Supabaseがそれを自動検知してセッションを作ってくれるのを待つ
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || session) {
        // ログイン完了！オンボーディングへ移動
        router.replace("/onboarding");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500 mb-4"></div>
      <p className="text-slate-500 font-bold text-sm">ログイン情報を処理中...</p>
    </div>
  );
}