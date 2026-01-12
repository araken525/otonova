"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { ChevronLeft, Calendar, Clock, MapPin, Music, CheckCircle2, XCircle, Timer, AlertCircle } from "lucide-react";

type MyApplicationRow = {
  id: string;
  status: "pending" | "approved" | "rejected";
  message: string;
  created_at: string;
  recruitment: {
    id: string;
    title: string;
    event_date: string;
    facility: {
      name: string;
    };
  };
};

export default function MusicianApplicationsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MyApplicationRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        const role = await getMyRole();
        if (role !== "musician") {
          router.replace("/");
          return;
        }

        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return;

        // まず自分のプロフィールIDを取得
        const { data: prof } = await supabase
          .from("musician_profiles")
          .select("id")
          .eq("user_id", userData.user.id)
          .single();

        if (!prof) return;

        // 応募履歴を取得
        const { data, error } = await supabase
          .from("applications")
          .select(`
            id, status, message, created_at,
            recruitment:recruitments (
              id, title, event_date,
              facility:facility_accounts(name)
            )
          `)
          .eq("profile_id", prof.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setItems(data as any);

      } catch (e: any) {
        console.error(e);
        setErrorMsg("読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [router]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-4">
        <Skeleton className="h-32 w-full rounded-[32px]" />
        <Skeleton className="h-32 w-full rounded-[32px]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 h-16 flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="icon" 
          className="rounded-full w-10 h-10 hover:bg-gray-100"
          onClick={() => router.push("/musician")}
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </Button>
        <span className="font-bold text-slate-800">応募履歴</span>
        <div className="w-10"></div>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        
        {items.length === 0 ? (
          <div className="text-center py-20 opacity-60">
            <div className="text-4xl mb-4">🎫</div>
            <p className="font-bold text-slate-600">まだ応募履歴がありません</p>
            <Button 
              variant="link" 
              className="text-cyan-600 font-bold"
              onClick={() => router.push("/musician/recruitments")}
            >
              募集を探しに行く
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((app) => {
              const r = app.recruitment;
              // ステータスごとのスタイル定義
              const isApproved = app.status === "approved";
              const isRejected = app.status === "rejected";
              
              let statusColor = "bg-orange-100 text-orange-700";
              let StatusIcon = Timer;
              let statusText = "審査中";

              if (isApproved) {
                statusColor = "bg-green-100 text-green-700";
                StatusIcon = CheckCircle2;
                statusText = "マッチング成立";
              } else if (isRejected) {
                statusColor = "bg-gray-100 text-gray-500";
                StatusIcon = XCircle;
                statusText = "見送り";
              }

              return (
                <div 
                  key={app.id}
                  onClick={() => router.push(`/musician/recruitments/${r.id}`)}
                  className={`bg-white rounded-[32px] p-5 shadow-sm transition-all active:scale-[0.98] cursor-pointer border-2 ${isApproved ? "border-green-100" : "border-transparent"}`}
                >
                  {/* Header: Status */}
                  <div className="flex justify-between items-start mb-3">
                    <Badge variant="secondary" className={`${statusColor} border-0 px-2 py-1 flex items-center gap-1`}>
                      <StatusIcon className="w-3 h-3" />
                      {statusText}
                    </Badge>
                    <span className="text-[10px] text-slate-400 font-bold">
                      {new Date(app.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Body: Event Info */}
                  <h3 className="font-extrabold text-slate-800 text-lg leading-tight mb-1">
                    {r.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-bold mb-3 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {r.facility?.name ?? "施設名未設定"}
                  </p>

                  <div className="flex items-center gap-2">
                     <div className="bg-gray-50 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2">
                        <Calendar className="w-3 h-3 text-cyan-500" />
                        {formatDate(r.event_date)}
                     </div>
                  </div>

                  {/* Approved Action */}
                  {isApproved && (
                    <div className="mt-4 pt-3 border-t border-green-50">
                       <p className="text-xs font-bold text-green-600 flex items-center gap-1">
                         <CheckCircle2 className="w-4 h-4" />
                         おめでとうございます！詳細を確認しましょう
                       </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}