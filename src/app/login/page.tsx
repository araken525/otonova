"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

// Shadcn UI
import { Button } from "@/components/ui/button";

// Icons
import { Github, Music, ArrowLeft, Sparkles } from "lucide-react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  const signInWithGithub = async () => {
    try {
      setLoading(true);
      await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: `${location.origin}/onboarding`,
        },
      });
    } catch (error) {
      console.error(error);
    } finally {
      // リダイレクトされるのでloadingは戻さないことが多いが、
      // エラー時用に戻す
      // setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 font-sans">
      
      {/* ■ Header: 戻るボタンだけシンプルに */}
      <div className="absolute top-6 left-6">
        <Link href="/">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-white hover:text-cyan-600 transition-colors">
             <ArrowLeft className="w-6 h-6 text-slate-400" />
          </Button>
        </Link>
      </div>

      {/* ■ Main Card: 極端に丸く、影を柔らかく */}
      <div className="w-full max-w-sm bg-white rounded-[40px] shadow-xl shadow-slate-200/50 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
        
        {/* Visual Header */}
        <div className="h-48 bg-gradient-to-br from-cyan-400 to-blue-500 relative flex items-center justify-center overflow-hidden">
          {/* 背景の装飾円 */}
          <div className="absolute top-[-50%] left-[-50%] w-full h-full bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-20%] right-[-20%] w-60 h-60 bg-yellow-300/20 rounded-full blur-2xl"></div>
          
          {/* メインアイコン（揺れるアニメーション） */}
          <div className="relative z-10 flex flex-col items-center">
             <span className="text-7xl drop-shadow-md animate-bounce delay-100">🎵</span>
             <div className="mt-2 bg-white/20 backdrop-blur-sm px-4 py-1 rounded-full border border-white/30 text-white text-xs font-bold tracking-widest uppercase">
               Otonova
             </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-8 text-center space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 mb-2">
              おかえりなさい！
            </h1>
            <p className="text-slate-400 text-sm font-medium leading-relaxed">
              あなたの演奏を待っている場所へ。<br/>
              さあ、ログインして始めましょう。
            </p>
          </div>

          <div className="space-y-4">
            {/* GitHub Button: 黒ベースだが丸くポップに */}
            <Button
              onClick={signInWithGithub}
              disabled={loading}
              className="w-full h-14 rounded-full bg-[#24292F] hover:bg-[#24292F]/90 text-white font-bold text-base shadow-lg shadow-slate-400/20 transition-all active:scale-[0.98] group"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Github className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
                  GitHubで続ける
                </>
              )}
            </Button>
            
            {/* 将来用のGoogleボタン（今はダミー/無効化で置いておくと「っぽく」なる） */}
            {/* <Button variant="outline" className="w-full h-14 rounded-full border-2 border-slate-100 text-slate-600 font-bold hover:bg-slate-50 hover:border-slate-200">
               Googleで続ける
            </Button> 
            */}
          </div>

          {/* Footer Note */}
          <div className="pt-2">
            <p className="text-[10px] text-slate-300">
              ログインすることで、<br/>
              <span className="underline decoration-slate-200 cursor-pointer hover:text-cyan-500">利用規約</span> と <span className="underline decoration-slate-200 cursor-pointer hover:text-cyan-500">プライバシーポリシー</span> に同意したものとみなします。
            </p>
          </div>
        </div>

      </div>

      {/* ■ Bottom Decoration */}
      <div className="mt-8 flex items-center gap-2 text-slate-400 text-xs font-bold opacity-60">
         <Sparkles className="w-3 h-3 text-yellow-400" />
         <span>Enjoy Music, Enjoy Life.</span>
      </div>

    </div>
  );
}