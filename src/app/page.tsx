"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// Shadcn UI Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { MapPin, Search, Music, Clock, ChevronRight, LogIn, Sparkles } from "lucide-react";

type Recruitment = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  has_piano: boolean;
  has_parking: boolean;
  status: "open" | "closed" | "matched";
};

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Recruitment[]>([]);

  useEffect(() => {
    const fetchPublicRecruitments = async () => {
      try {
        // 未ログインでも見れるように、RLS（セキュリティ）で
        // "recruitments" テーブルの select を anon（未認証）にも許可しておく必要があります
        const { data, error } = await supabase
          .from("recruitments")
          .select("id,title,event_date,fee_yen,has_piano,has_parking,status")
          .eq("status", "open")
          .order("event_date", { ascending: true })
          .limit(10); // トップページなので10件くらいに制限

        if (error) throw error;
        setItems((data ?? []) as Recruitment[]);
      } catch (e) {
        console.error("Fetch error:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchPublicRecruitments();
  }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return {
      date: d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" }),
      time: d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header: ゲスト向けシンプルヘッダー */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-6 h-16 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎵</span>
          <h1 className="text-xl font-extrabold tracking-tight text-cyan-600">
            Otonova
          </h1>
        </div>
        
        {/* PC向けログインボタン（スマホでは下にフローティング） */}
        <div className="hidden sm:flex gap-3">
          <Link href="/login">
            <Button variant="ghost" className="rounded-full text-slate-600">ログイン</Button>
          </Link>
          <Link href="/login?mode=signup">
            <Button className="rounded-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold px-6">
              無料で始める
            </Button>
          </Link>
        </div>
      </header>

      {/* Spacer */}
      <div className="h-16"></div>

      <main className="max-w-md mx-auto px-4 pt-8 space-y-10">
        
        {/* ■ Hero Section: キャッチコピー */}
        <section className="text-center space-y-4">
          <div className="inline-block bg-cyan-50 text-cyan-700 text-xs font-extrabold px-3 py-1 rounded-full mb-2 animate-bounce">
            NEW OPEN! 🎉
          </div>
          <h2 className="text-4xl font-extrabold text-slate-900 leading-tight">
            あなたの演奏を<br />
            <span className="text-cyan-600">待っている人</span>がいる
          </h2>
          <p className="text-slate-500 font-medium">
            施設での演奏依頼を、デリバリーのように気軽に。<br/>
            まずは募集を見てみましょう。
          </p>
        </section>

        {/* ■ Recruitment List Title */}
        <div className="flex items-center gap-2 px-2">
           <Sparkles className="w-5 h-5 text-yellow-400 fill-yellow-400" />
           <h3 className="text-lg font-bold text-slate-800">新着の募集</h3>
        </div>

        {/* ■ Loading Skeleton */}
        {loading && (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white h-56 rounded-[32px] shadow-sm animate-pulse" />
            ))}
          </div>
        )}

        {/* ■ Cards List (Cyan Pop Style) */}
        {!loading && (
          <div className="grid gap-6">
            {items.map((r) => {
               const dateInfo = formatDate(r.event_date);
               const bgGradient = r.has_piano 
                 ? "bg-gradient-to-br from-pink-50 to-rose-100" 
                 : "bg-gradient-to-br from-cyan-50 to-blue-100";
               const heroEmoji = r.has_piano ? "🎹" : "🎺";

               return (
                <div 
                  key={r.id}
                  onClick={() => router.push("/login")} // 未ログインなのでログインへ誘導
                  className="group bg-white rounded-[32px] shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden active:scale-[0.98] relative"
                >
                  {/* Image Area */}
                  <div className={`h-36 ${bgGradient} relative flex items-center justify-center overflow-hidden`}>
                    <span className="text-7xl drop-shadow-sm transform group-hover:scale-110 transition-transform duration-300 select-none">
                      {heroEmoji}
                    </span>
                    
                    {/* 右上の「金額」バッジ */}
                    <div className="absolute top-4 right-4 bg-white text-cyan-600 font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                       ¥{r.fee_yen.toLocaleString()}
                    </div>
                  </div>

                  {/* Content Area */}
                  <div className="p-5">
                    <h3 className="text-lg font-extrabold text-slate-800 leading-snug mb-2">
                      {r.title}
                    </h3>
                    
                    <div className="flex items-center gap-3 text-sm font-bold text-slate-500 mb-4">
                       <div className="flex items-center gap-1">
                         <Clock className="w-4 h-4" />
                         {dateInfo.date}
                       </div>
                       <div className="flex items-center gap-1">
                         <MapPin className="w-4 h-4" />
                         川崎・横浜
                       </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-50 pt-3">
                       <div className="flex gap-2">
                          {r.has_piano && <Badge variant="secondary" className="bg-pink-50 text-pink-600 text-[10px]">ピアノあり</Badge>}
                          {r.has_parking && <Badge variant="secondary" className="bg-blue-50 text-blue-600 text-[10px]">駐車場あり</Badge>}
                       </div>
                       <span className="text-xs font-bold text-cyan-600 flex items-center">
                         詳細を見る <ChevronRight className="w-3 h-3 ml-1" />
                       </span>
                    </div>
                  </div>

                  {/* ログイン誘導オーバーレイ（ホバー時に少しヒントを出す演出など） */}
                </div>
               );
            })}
          </div>
        )}

        {/* 案件がない場合 */}
        {!loading && items.length === 0 && (
           <div className="text-center py-10 opacity-70">
              <span className="text-4xl block mb-2">😴</span>
              <p>現在、公開されている募集はありません</p>
           </div>
        )}

      </main>

      {/* ■ Floating Bottom Action (Mobile) */}
      <div className="fixed bottom-6 left-0 right-0 px-6 z-50 sm:hidden">
         <div className="bg-slate-900/90 backdrop-blur-md text-white rounded-[32px] shadow-2xl p-4 flex items-center justify-between">
            <div className="flex flex-col ml-2">
               <span className="text-xs font-bold text-slate-300">はじめての方はこちら</span>
               <span className="font-bold">無料で会員登録</span>
            </div>
            <Link href="/login">
              <Button className="rounded-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold h-12 px-6 shadow-lg shadow-cyan-900/50">
                 始める <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
         </div>
      </div>
      
      {/* 施設向けリンク（ひっそりと） */}
      <div className="text-center pb-8">
         <Link href="/login?role=facility" className="text-xs font-bold text-slate-400 hover:text-cyan-600 underline">
            施設のご担当者様はこちら
         </Link>
      </div>

    </div>
  );
}