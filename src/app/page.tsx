"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// UI Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";

// Icons
import { Music, MapPin, Calendar, ArrowRight, LogIn, UserPlus } from "lucide-react";

type Recruitment = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  facility: {
    name: string;
    prefecture: string;
  } | null;
};

export default function TopPage() {
  const router = useRouter();
  const [items, setItems] = useState<Recruitment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecruitments = async () => {
      try {
        // 最新の募集を取得（公開されているもの）
        const { data, error } = await supabase
          .from("recruitments")
          .select(`
            id, title, event_date, fee_yen,
            facility:facility_accounts(name, prefecture)
          `)
          .eq("status", "open") // 募集中のみ
          .order("created_at", { ascending: false })
          .limit(6); // トップページなので最新6件だけ表示

        if (error) {
          console.error("Error fetching:", error);
        } else {
          setItems(data as any || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchRecruitments();
  }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" });
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      
      {/* ■ Header / Hero Section */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-cyan-500 text-white p-1.5 rounded-lg">
              <Music className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-slate-800 text-lg tracking-tight">Otonova</span>
          </div>
          <div className="flex gap-2">
            <Link href="/login">
              <Button variant="ghost" className="font-bold text-slate-600">ログイン</Button>
            </Link>
            <Link href="/login">
              <Button className="font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-full">
                会員登録
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ■ Title Banner */}
      <div className="bg-gradient-to-b from-cyan-50 to-slate-50 py-12 px-4 text-center">
        <Badge variant="secondary" className="mb-4 bg-white text-cyan-600 border-cyan-100 px-3 py-1 text-xs font-bold shadow-sm">
          完全無料・手数料なし
        </Badge>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 leading-tight">
          福祉施設演奏ボランティア<br className="md:hidden" />募集・マッチング掲示板
        </h1>
        <p className="text-slate-500 text-sm md:text-base max-w-lg mx-auto mb-8 font-medium">
          「演奏に来てほしい施設」と「演奏したい音楽家」をつなぐ掲示板です。<br/>
          面倒な手続き不要で、誰でも簡単に利用できます。
        </p>
        
        <div className="flex justify-center gap-4">
           <Link href="/login">
             <Button className="h-12 px-8 rounded-full bg-slate-900 text-white font-bold shadow-lg hover:bg-slate-800 transition-transform active:scale-95">
               <UserPlus className="w-4 h-4 mr-2" />
               今すぐ始める
             </Button>
           </Link>
        </div>
      </div>

      {/* ■ Recruitment Board */}
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-cyan-500 rounded-full"></span>
            新着の募集案件
          </h2>
          <Link href="/login" className="text-sm font-bold text-cyan-600 hover:underline flex items-center gap-1">
            すべて見る <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
            <p className="text-slate-400 font-bold mb-2">現在、公開中の募集はありません</p>
            <p className="text-xs text-slate-400">施設アカウントでログインして、最初の募集を作成しましょう！</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {items.map((item) => (
              <Link href={`/login`} key={item.id} className="block group">
                <Card className="rounded-2xl overflow-hidden border-slate-100 shadow-sm hover:shadow-md transition-all group-hover:border-cyan-200">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start mb-2">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-100 font-bold">
                        募集中
                      </Badge>
                      <span className="text-xs font-bold text-slate-400">
                        {item.facility?.prefecture || "エリア未設定"}
                      </span>
                    </div>
                    <CardTitle className="text-lg font-bold text-slate-800 leading-snug line-clamp-2 group-hover:text-cyan-700 transition-colors">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-cyan-500" />
                        {formatDate(item.event_date)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-cyan-500" />
                        {item.facility?.name}
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-2 pb-4 border-t border-slate-50 bg-slate-50/50 flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">
                      謝礼: <span className="text-slate-900 text-base">¥{item.fee_yen.toLocaleString()}</span>
                    </span>
                    <Button size="sm" variant="ghost" className="text-cyan-600 font-bold hover:text-cyan-700 hover:bg-cyan-50">
                      詳細を見る
                    </Button>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        )}
        
        <div className="mt-12 text-center">
           <p className="text-slate-500 text-sm font-bold mb-4">施設の方はこちら</p>
           <Link href="/login">
             <Button variant="outline" className="rounded-full border-2 border-slate-200 font-bold text-slate-600 hover:bg-white hover:border-orange-300 hover:text-orange-600">
               演奏家を募集する（施設用）
             </Button>
           </Link>
        </div>

      </main>

      <footer className="bg-white border-t border-gray-100 py-8 text-center text-xs text-slate-400 font-bold">
        © 2026 Otonova - 福祉施設演奏ボランティア募集掲示板
      </footer>
    </div>
  );
}