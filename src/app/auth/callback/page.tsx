"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [msg, setMsg] = useState("認証情報を処理中...");

  useEffect(() => {
    // 1. ページが開かれたら、すぐにセッションを確認しにいく（待ちぼうけ防止）
    const handleAuth = async () => {
      // URLにエラーが含まれていないかチェック
      const params = new URLSearchParams(window.location.search);
      const error = params.get("error");
      const error_description = params.get("error_description");
      
      if (error) {
        setMsg(`エラーが発生しました: ${error_description}`);
        setTimeout(() => router.replace("/login"), 3000);
        return;
      }

      // セッション取得を試みる
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        // すでにセッションがあれば即移動
        router.replace("/onboarding");
      } else {
        // まだなら、イベントリスナーで監視を続ける
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" || session) {
            router.replace("/onboarding");
          }
        });
        
        // 5秒待ってもダメならログイン画面へ戻す（永遠のグルグル防止）
        setTimeout(() => {
            setMsg("認証に時間がかかっています。ログイン画面に戻ります...");
            setTimeout(() => router.replace("/login"), 2000);
        }, 5000);

        return () => subscription.unsubscribe();
      }
    };

    handleAuth();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500 mb-4"></div>
      <p className="text-slate-500 font-bold text-sm px-4 text-center">{msg}</p>
    </div>
  );
}