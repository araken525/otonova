"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";
import { ensureFacilityAccount } from "@/lib/facility";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { LogOut, Plus, CalendarDays, Wallet, ChevronRight, Users, CheckCircle2, Megaphone, History } from "lucide-react";

type Recruitment = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  status: "open" | "closed" | "matched";
};

export default function FacilityHome() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Recruitment[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ステータスごとのフィルタリング
  const openItems = items.filter((r) => r.status === "open");
  const matchedItems = items.filter((r) => r.status === "matched");
  const closedItems = items.filter((r) => r.status === "closed");

  useEffect(() => {
    const run = async () => {
      const role = await getMyRole();
      if (role !== "facility") {
        router.replace("/");
        return;
      }

      try {
        await ensureFacilityAccount();

        const { data, error } = await supabase
          .from("recruitments")
          .select("id,title,event_date,fee_yen,status")
          .order("created_at", { ascending: false });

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
    return new Date(dateStr).toLocaleString("ja-JP", {
      month: "short",
      day: "numeric",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6">
        <Skeleton className="h-24 w-full rounded-[32px]" />
        <Skeleton className="h-40 w-full rounded-[32px]" />
        <Skeleton className="h-40 w-full rounded-[32px]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header: 施設向けシンプルヘッダー */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="bg-cyan-100 p-1.5 rounded-lg text-lg">🏢</span>
          <h1 className="font-bold text-slate-800">施設ダッシュボード</h1>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={signOut}
          className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full"
        >
          <LogOut className="w-4 h-4 mr-1" />
          <span className="text-xs">ログアウト</span>
        </Button>
      </header>

      <main className="max-w-xl mx-auto px-4 py-8 space-y-10">

        {/* ■ Hero Action: 新規募集作成ボタン */}
        {/* 一番目立つように巨大なグラデーションカードにする */}
        <section>
          <button
            onClick={() => router.push("/facility/recruitments/new")}
            className="w-full group relative overflow-hidden bg-gradient-to-r from-cyan-500 to-blue-500 rounded-[32px] p-1 shadow-lg shadow-cyan-200/50 hover:shadow-xl transition-all duration-300 active:scale-[0.98]"
          >
            <div className="bg-white/10 backdrop-blur-sm rounded-[28px] p-6 flex items-center justify-between h-full w-full">
              <div className="text-left text-white">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">✨</span>
                  <span className="font-bold text-cyan-50 text-sm tracking-widest uppercase">New Event</span>
                </div>
                <h2 className="text-2xl font-extrabold leading-tight">
                  新しい演奏を<br/>募集する
                </h2>
              </div>
              <div className="bg-white text-cyan-600 rounded-full p-4 shadow-md group-hover:scale-110 transition-transform">
                <Plus className="w-8 h-8" />
              </div>
            </div>
          </button>
        </section>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold text-center">
            {errorMsg}
          </div>
        )}

        {/* ■ Section: マッチング成立（最優先で表示） */}
        {matchedItems.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 px-2">
               <div className="bg-green-100 p-1.5 rounded-full">
                 <CheckCircle2 className="w-5 h-5 text-green-600" />
               </div>
               <h2 className="text-lg font-bold text-slate-800">マッチング成立！🎉</h2>
            </div>
            
            <div className="grid gap-4">
              {matchedItems.map((r) => (
                <div 
                  key={r.id}
                  onClick={() => router.push(`/facility/recruitments/${r.id}`)}
                  className="bg-white border-2 border-green-100 rounded-[32px] p-5 shadow-sm hover:shadow-lg hover:border-green-300 transition-all cursor-pointer active:scale-[0.98] relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 bg-green-500 text-white text-[10px] font-bold px-4 py-1 rounded-bl-xl">
                    準備を進めましょう
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="bg-green-50 w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0">
                      🤝
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 leading-snug mb-1">{r.title}</h3>
                      <p className="text-sm text-slate-500 font-medium flex items-center gap-2">
                        <CalendarDays className="w-4 h-4" />
                        {formatDate(r.event_date)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-3 border-t border-green-50 flex justify-between items-center">
                    <span className="text-xs font-bold text-green-600 flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      奏者とチャットする
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ■ Section: 募集中 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-2">
             <div className="bg-cyan-100 p-1.5 rounded-full">
               <Megaphone className="w-5 h-5 text-cyan-600" />
             </div>
             <h2 className="text-lg font-bold text-slate-800">募集中 📣</h2>
          </div>

          {openItems.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-[32px] border border-dashed border-slate-200">
               <p className="text-slate-400 font-medium">現在、募集中の案件はありません</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {openItems.map((r) => (
                <div 
                  key={r.id}
                  onClick={() => router.push(`/facility/recruitments/${r.id}`)}
                  className="bg-white rounded-[32px] p-5 shadow-sm hover:shadow-md transition-all cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-start gap-4">
                    <div className="bg-cyan-50 w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0">
                      🎫
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-slate-800 leading-snug mb-1">{r.title}</h3>
                        <Badge variant="outline" className="border-cyan-200 text-cyan-600 bg-cyan-50 text-[10px]">
                          受付中
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1">
                        <p className="text-sm text-slate-500 font-medium flex items-center gap-1">
                          <CalendarDays className="w-3 h-3" />
                          {formatDate(r.event_date)}
                        </p>
                        <p className="text-sm text-slate-500 font-medium flex items-center gap-1">
                          <Wallet className="w-3 h-3" />
                          ¥{r.fee_yen.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ■ Section: 終了済み（控えめに表示） */}
        {closedItems.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2 px-2 opacity-60">
               <History className="w-5 h-5 text-slate-500" />
               <h2 className="text-base font-bold text-slate-600">過去の履歴</h2>
            </div>
            
            <div className="space-y-2 opacity-60 hover:opacity-100 transition-opacity">
              {closedItems.map((r) => (
                <div 
                  key={r.id}
                  onClick={() => router.push(`/facility/recruitments/${r.id}`)}
                  className="bg-gray-100 rounded-2xl p-4 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl grayscale">🏁</span>
                    <div>
                      <h3 className="font-bold text-slate-600 text-sm">{r.title}</h3>
                      <p className="text-xs text-slate-400">{formatDate(r.event_date)}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          </section>
        )}

      </main>
    </div>
  );
}