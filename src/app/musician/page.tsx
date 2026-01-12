"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { LogOut, MapPin, Search, SlidersHorizontal, User, Heart, Home, Music, Clock } from "lucide-react";

type Recruitment = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  has_piano: boolean;
  has_parking: boolean;
  status: "open" | "closed" | "matched";
};

export default function MusicianHome() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Recruitment[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      const role = await getMyRole();
      if (role !== "musician") {
        router.replace("/");
        return;
      }
      try {
        const { data, error } = await supabase
          .from("recruitments")
          .select("id,title,event_date,fee_yen,has_piano,has_parking,status")
          .eq("status", "open")
          .order("event_date", { ascending: true });

        if (error) throw new Error(error.message);
        setItems((data ?? []) as Recruitment[]);
      } catch (e: any) {
        setErrorMsg(e?.message ?? "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return {
      date: d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" }),
      time: d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    };
  };

  return (
    // Wolt風のクリーンな白背景と、少しグレーがかったベース
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header: Wolt風の「現在地」表示ヘッダー */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100 px-4 h-16 flex items-center justify-between shadow-sm">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-cyan-600 tracking-wide uppercase">Current Location</span>
          <div className="flex items-center gap-1 text-slate-800 font-bold text-sm">
            <span className="truncate max-w-[150px]">Kawasaki, Kanagawa</span>
            <MapPin className="w-3 h-3 text-cyan-500 fill-cyan-500" />
          </div>
        </div>
        <div className="flex gap-3">
           {/* 検索ボタン（ダミー） */}
           <div className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center text-slate-600">
             <Search className="w-4 h-4" />
           </div>
           {/* ログアウト */}
           <button onClick={signOut} className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center text-slate-600">
             <LogOut className="w-4 h-4" />
           </button>
        </div>
      </header>

      {/* Spacer */}
      <div className="h-16"></div>

      <main className="max-w-md mx-auto px-4 pt-6 space-y-8">
        
        {/* ■ Hero Section: 「今日は何にする？」的なメッセージ */}
        <section>
          <h1 className="text-3xl font-extrabold text-slate-900 leading-tight">
            今日はどこで<br />
            <span className="text-cyan-600">演奏</span>しますか？ 🎻
          </h1>
          
          {/* ■ Category Filter (Horizontal Scroll) */}
          <div className="flex gap-3 overflow-x-auto py-6 no-scrollbar">
            {[
              { label: "おすすめ", icon: "🔥", active: true },
              { label: "ピアノあり", icon: "🎹", active: false },
              { label: "高単価", icon: "💰", active: false },
              { label: "週末", icon: "📅", active: false },
            ].map((cat, i) => (
              <button 
                key={i}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-transform active:scale-95 ${
                  cat.active 
                    ? "bg-cyan-600 text-white shadow-lg shadow-cyan-200" 
                    : "bg-white text-slate-600 border border-gray-100 shadow-sm"
                }`}
              >
                <span>{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* ■ Error Message */}
        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold text-center">
            {errorMsg}
          </div>
        )}

        {/* ■ Loading Skeleton */}
        {loading && (
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white h-64 rounded-3xl shadow-sm animate-pulse" />
            ))}
          </div>
        )}

        {/* ■ Recruitments List: Wolt風の「巨大カード」 */}
        {!loading && items.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🍽️</div>
            <p className="text-slate-900 font-bold">現在、案件はありません</p>
            <p className="text-slate-500 text-sm">新しいメニューをお待ちください</p>
          </div>
        ) : (
          <div className="grid gap-8">
            {items.map((r) => {
              const dateInfo = formatDate(r.event_date);
              // カードの背景色と絵文字をランダムっぽく（または条件で）変える
              const bgGradient = r.has_piano 
                ? "bg-gradient-to-br from-pink-50 to-rose-100" 
                : "bg-gradient-to-br from-cyan-50 to-blue-100";
              const heroEmoji = r.has_piano ? "🎹" : "🎺";

              return (
                <div 
                  key={r.id}
                  onClick={() => router.push(`/musician/recruitments/${r.id}`)}
                  className="group bg-white rounded-[32px] shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden active:scale-[0.98]"
                >
                  {/* Image Area: 写真の代わりに巨大な絵文字とグラデーション */}
                  <div className={`h-40 ${bgGradient} relative flex items-center justify-center`}>
                    <span className="text-8xl drop-shadow-sm transform group-hover:scale-110 transition-transform duration-300">
                      {heroEmoji}
                    </span>
                    
                    {/* 左上の「推し」バッジ */}
                    {r.fee_yen >= 5000 && (
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur text-cyan-700 text-xs font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                        高単価案件 ✨
                      </div>
                    )}

                    {/* 右下の「所要時間」風表示 */}
                    <div className="absolute bottom-4 right-4 bg-white text-slate-800 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {dateInfo.time}〜
                    </div>
                  </div>

                  {/* Content Area */}
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xl font-extrabold text-slate-800 leading-snug w-3/4">
                        {r.title}
                      </h3>
                      {/* 金額表示：Woltのデリバリー料金風に */}
                      <div className="flex flex-col items-end text-cyan-600">
                        <span className="text-sm font-extrabold bg-cyan-50 px-2 py-1 rounded-lg">
                          ¥{r.fee_yen.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-400 text-sm font-medium mb-4 line-clamp-1">
                      {r.has_piano ? "ピアノ伴奏可" : "楽器持参"} • 駐車場{r.has_parking ? "あり" : "なし"} • 施設演奏
                    </p>
                    
                    <div className="flex items-center gap-3 pt-3 border-t border-gray-50">
                       <div className="flex items-center gap-1.5 text-slate-700 font-bold text-sm bg-gray-100 px-3 py-1.5 rounded-full">
                         <span>📅</span>
                         {dateInfo.date}
                       </div>
                       <div className="flex items-center gap-1 text-xs text-gray-400 font-bold">
                          <span className="w-4 h-4 bg-green-100 text-green-600 rounded-full flex items-center justify-center">⚡</span>
                          即マッチング
                       </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ■ Bottom Navigation: Wolt風の浮いているナビゲーションバー */}
      <div className="fixed bottom-6 left-0 right-0 px-12 z-50">
        <div className="bg-white/90 backdrop-blur-md border border-gray-200 rounded-full shadow-2xl h-16 flex items-center justify-around max-w-sm mx-auto">
          <button 
            className="flex flex-col items-center justify-center w-12 gap-1 text-cyan-600"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className="bg-cyan-50 p-1.5 rounded-full">
               <Home className="w-5 h-5 fill-cyan-600" />
            </div>
            {/* <span className="text-[9px] font-bold">発見</span> */}
          </button>

          <button 
            className="flex flex-col items-center justify-center w-12 gap-1 text-gray-400 hover:text-cyan-600 transition-colors"
            onClick={() => router.push("/musician/applications")}
          >
             <div className="p-1.5">
               <Heart className="w-6 h-6" />
             </div>
          </button>
          
          <button 
            className="flex flex-col items-center justify-center w-12 gap-1 text-gray-400 hover:text-cyan-600 transition-colors"
            onClick={() => router.push("/musician/profile")}
          >
             <div className="p-1.5">
               <User className="w-6 h-6" />
             </div>
          </button>
        </div>
      </div>

    </div>
  );
}