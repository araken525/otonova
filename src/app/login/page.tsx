"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ■ 修正ポイント: ログイン状態をより強力に監視する
  useEffect(() => {
    // 1. ページを開いた瞬間にすでにログインしているかチェック
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace("/onboarding");
      }
    });

    // 2. ログイン状態の変化（Googleから戻ってきた時など）をリアルタイムで監視
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // ログイン成功イベント(SIGNED_IN)をキャッチしたら即座に移動
      if (event === "SIGNED_IN" && session) {
        router.replace("/onboarding");
      }
    });

    // クリーンアップ関数
    return () => subscription.unsubscribe();
  }, [router]);

  // メールログイン処理
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      // 成功時は useEffect の onAuthStateChange が感知して飛ばしてくれるので
      // ここで router.push を書く必要はありませんが、念のため書いてもOK
      router.replace("/onboarding");
    } catch (error: any) {
      setErrorMsg("ログインに失敗しました: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Googleログイン処理
  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          // 本番環境(Vercel)でもローカルでも動くように自動設定
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      // Google認証画面へリダイレクトされるので、ローディング状態のままにしておく
    } catch (error: any) {
      setErrorMsg("Googleログインエラー: " + error.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-sm space-y-8 bg-white p-8 rounded-[32px] shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">ログイン</h1>
          <p className="mt-2 text-sm text-slate-500">Otonovaへようこそ</p>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 font-bold">
            {errorMsg}
          </div>
        )}

        {/* Googleログインボタン */}
        <Button
          type="button"
          variant="outline"
          className="w-full h-12 rounded-full border-gray-300 font-bold text-slate-600 hover:bg-gray-50 flex items-center gap-2"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          {/* Google Logo SVG */}
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Googleでログイン
        </Button>

        <div className="flex items-center gap-4">
          <Separator className="flex-1" />
          <span className="text-xs text-slate-400 font-bold">OR</span>
          <Separator className="flex-1" />
        </div>

        {/* メールログインフォーム */}
        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-4">
            <div>
              <Input
                type="email"
                placeholder="メールアドレス"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 rounded-xl bg-gray-50 border-0 px-4"
              />
            </div>
            <div>
              <Input
                type="password"
                placeholder="パスワード"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-xl bg-gray-50 border-0 px-4"
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-12 rounded-full bg-slate-900 text-white font-bold hover:bg-slate-800"
            disabled={loading}
          >
            {loading ? "処理中..." : "メールでログイン"}
          </Button>
        </form>
      </div>
    </div>
  );
}