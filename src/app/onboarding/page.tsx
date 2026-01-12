"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMyRole, setMyRole, type UserRole } from "@/lib/userProfile";
import { supabase } from "@/lib/supabaseClient";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { Music, Building2, ChevronRight, Sparkles, CheckCircle2 } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [processingRole, setProcessingRole] = useState<UserRole | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      // セッション確認
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }

      // 既にロール設定済みならリダイレクト
      const role = await getMyRole();
      if (role) {
        router.replace(role === "facility" ? "/facility" : "/musician");
        return;
      }

      setLoading(false);
    };
    checkSession();
  }, [router]);

  const handleChoose = async (role: UserRole) => {
    try {
      setErrorMsg(null);
      setProcessingRole(role);

      // ロール保存
      await setMyRole(role);

      // 少しだけ「完了！」の余韻を見せてから遷移
      setTimeout(() => {
        router.replace(role === "facility" ? "/facility" : "/musician");
      }, 800);

    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message ?? "設定に失敗しました");
      setProcessingRole(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center justify-center space-y-6">
        <Skeleton className="h-8 w-48 rounded-full" />
        <Skeleton className="h-64 w-full max-w-sm rounded-[40px]" />
        <Skeleton className="h-64 w-full max-w-sm rounded-[40px]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans p-6 flex flex-col items-center justify-center">
      
      {/* ■ Header Message */}
      <div className="text-center mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="inline-block bg-white p-3 rounded-full shadow-sm mb-4">
           <span className="text-4xl">👋</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-800 mb-2">
          ようこそ、Otonovaへ
        </h1>
        <p className="text-slate-500 text-sm font-medium">
          まずはあなたの立場を教えてください
        </p>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold mb-6">
          {errorMsg}
        </div>
      )}

      {/* ■ Selection Cards */}
      <div className="w-full max-w-sm space-y-6">
        
        {/* 1. Musician Card */}
        <button
          onClick={() => handleChoose("musician")}
          disabled={!!processingRole}
          className={`
            w-full relative group overflow-hidden transition-all duration-300 active:scale-[0.98]
            bg-white rounded-[40px] p-1 text-left
            ${processingRole === "musician" ? "ring-4 ring-cyan-400 shadow-xl shadow-cyan-200" : "shadow-sm hover:shadow-xl hover:shadow-cyan-100"}
          `}
        >
          {/* Gradient Border Content */}
          <div className="bg-white rounded-[36px] p-6 h-full relative z-10 overflow-hidden">
             {/* Background Decoration */}
             <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-cyan-100 transition-colors"></div>
             
             <div className="flex items-center gap-4 mb-4">
               <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm transition-colors ${processingRole === "musician" ? "bg-cyan-500 text-white" : "bg-cyan-50 text-cyan-600 group-hover:bg-cyan-100"}`}>
                 🎻
               </div>
               <div>
                 <h2 className="text-lg font-extrabold text-slate-800 group-hover:text-cyan-600 transition-colors">
                   演奏家として
                 </h2>
                 <p className="text-xs text-slate-400 font-bold">I am a Musician</p>
               </div>
             </div>
             
             <p className="text-sm text-slate-500 font-medium leading-relaxed mb-4">
               演奏の機会を探して、<br/>
               あなたの音楽を届けましょう。
             </p>

             <div className={`flex items-center text-xs font-bold transition-colors ${processingRole === "musician" ? "text-cyan-600" : "text-slate-300 group-hover:text-cyan-500"}`}>
               {processingRole === "musician" ? (
                 <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> 設定中...</span>
               ) : (
                 <span className="flex items-center gap-1">選択する <ChevronRight className="w-4 h-4" /></span>
               )}
             </div>
          </div>
        </button>

        {/* 2. Facility Card */}
        <button
          onClick={() => handleChoose("facility")}
          disabled={!!processingRole}
          className={`
            w-full relative group overflow-hidden transition-all duration-300 active:scale-[0.98]
            bg-white rounded-[40px] p-1 text-left
            ${processingRole === "facility" ? "ring-4 ring-orange-400 shadow-xl shadow-orange-200" : "shadow-sm hover:shadow-xl hover:shadow-orange-100"}
          `}
        >
          <div className="bg-white rounded-[36px] p-6 h-full relative z-10 overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-orange-100 transition-colors"></div>
             
             <div className="flex items-center gap-4 mb-4">
               <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm transition-colors ${processingRole === "facility" ? "bg-orange-500 text-white" : "bg-orange-50 text-orange-600 group-hover:bg-orange-100"}`}>
                 🏢
               </div>
               <div>
                 <h2 className="text-lg font-extrabold text-slate-800 group-hover:text-orange-600 transition-colors">
                   施設として
                 </h2>
                 <p className="text-xs text-slate-400 font-bold">I am a Facility</p>
               </div>
             </div>
             
             <p className="text-sm text-slate-500 font-medium leading-relaxed mb-4">
               演奏家を招いて、<br/>
               素敵なイベントを開きましょう。
             </p>

             <div className={`flex items-center text-xs font-bold transition-colors ${processingRole === "facility" ? "text-orange-600" : "text-slate-300 group-hover:text-orange-500"}`}>
               {processingRole === "facility" ? (
                 <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> 設定中...</span>
               ) : (
                 <span className="flex items-center gap-1">選択する <ChevronRight className="w-4 h-4" /></span>
               )}
             </div>
          </div>
        </button>

      </div>
      
      {/* Footer Text */}
      <p className="mt-8 text-[10px] text-slate-300 text-center">
        ※ この設定は後から変更できない場合があります。<br/>
        正しい方を選択してください。
      </p>

    </div>
  );
}