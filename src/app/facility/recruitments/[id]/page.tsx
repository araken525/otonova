"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureFacilityAccount } from "@/lib/facility";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

// Icons
// ★ここに Star を追加しました！
import { 
  ChevronLeft, Calendar, Clock, Wallet, User, CheckCircle2, XCircle, 
  AlertCircle, Youtube, MessageCircle, Music, Car, FileText, Star 
} from "lucide-react";

type Recruitment = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  genre: string | null;
  has_piano: boolean;
  has_parking: boolean;
  notes: string | null;
  status: "open" | "closed" | "matched";
};

type ApplicationRow = {
  id: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  message: string | null;
  created_at: string;
  profile: {
    id: string;
    display_name: string;
    video_url: string;
    bio: string | null;
  } | null;
};

export default function FacilityRecruitmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<Recruitment | null>(null);
  const [apps, setApps] = useState<ApplicationRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // データ読み込み
  const load = async (rid: string) => {
    try {
      setErrorMsg(null);
      
      const role = await getMyRole();
      if (role !== "facility") {
        router.replace("/");
        return;
      }

      await ensureFacilityAccount();

      // 募集情報取得
      const { data, error } = await supabase
        .from("recruitments")
        .select(
          "id,title,event_date,fee_yen,genre,has_piano,has_parking,notes,status"
        )
        .eq("id", rid)
        .single();

      if (error) throw new Error(error.message);
      setItem(data as Recruitment);

      // 応募一覧取得
      const { data: appData, error: appErr } = await supabase
        .from("applications")
        .select(
          "id,status,message,created_at,profile:musician_profiles(id,display_name,video_url,bio)"
        )
        .eq("recruitment_id", rid)
        .order("created_at", { ascending: false });

      if (appErr) throw new Error(appErr.message);
      setApps((appData ?? []) as unknown as ApplicationRow[]);

    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message ?? "読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    load(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // フォーマット関数
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return {
      date: d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" }),
      time: d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    };
  };

  /**
   * 承認アクション:
   * 1. この人を承認
   * 2. 募集を matched (締切) に変更
   * 3. 他の候補者を自動的に却下 (rejected)
   */
  const approveAndMatch = async (applicationId: string) => {
    if (!id || !item) return;

    if (item.status !== "open") {
      setErrorMsg(`この募集は既に ${item.status} です`);
      return;
    }

    if (!confirm("この応募を承認して、募集を締め切りますか？\n（他の応募者は自動的に見送りとなります）")) return;

    try {
      setErrorMsg(null);
      setBusy(true);

      // 1) 対象を承認
      const { data: approvedRow, error: upErr } = await supabase
        .from("applications")
        .update({ status: "approved" })
        .eq("id", applicationId)
        .eq("status", "pending")
        .select("id,status")
        .maybeSingle();

      if (upErr) throw new Error(upErr.message);
      if (!approvedRow) throw new Error("この応募は既に処理済みです");

      // 2) 募集を matched に更新
      const { data: matchedRow, error: recErr } = await supabase
        .from("recruitments")
        .update({ status: "matched" })
        .eq("id", id)
        .eq("status", "open")
        .select("id,status")
        .maybeSingle();

      if (recErr) throw new Error(recErr.message);
      if (!matchedRow) throw new Error("募集のステータス更新に失敗しました（競合の可能性があります）");

      // 3) 他の pending を rejected に
      const { error: othersErr } = await supabase
        .from("applications")
        .update({ status: "rejected" })
        .eq("recruitment_id", id)
        .neq("id", applicationId)
        .eq("status", "pending");

      if (othersErr) throw new Error(othersErr.message);

      // 再読み込み
      await load(id);

    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message ?? "更新に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  // 却下のみアクション
  const rejectOnly = async (applicationId: string) => {
    if (!confirm("この応募を見送りにしますか？")) return;
    
    try {
      setErrorMsg(null);
      setBusy(true);

      const { error } = await supabase
        .from("applications")
        .update({ status: "rejected" })
        .eq("id", applicationId)
        .eq("status", "pending");

      if (error) throw new Error(error.message);

      if (id) await load(id);
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message ?? "更新に失敗しました");
    } finally {
      setBusy(false);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6">
         <Skeleton className="h-64 w-full rounded-[40px]" />
         <Skeleton className="h-32 w-full rounded-[32px]" />
      </div>
    );
  }

  if (!item) return <div className="p-8 text-center font-bold text-slate-500">募集が見つかりません 😢</div>;

  const dateInfo = formatDate(item.event_date);
  const isMatched = item.status === "matched";
  const isClosedLike = item.status !== "open";

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header */}
      <header className="fixed top-0 left-0 z-50 p-4">
        <Button 
          variant="secondary" 
          size="icon" 
          className="rounded-full w-10 h-10 bg-white/80 backdrop-blur shadow-sm hover:bg-white"
          onClick={() => router.push("/facility")}
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </Button>
      </header>

      {/* ■ Hero Section (募集情報) */}
      <div className="bg-white pb-8 rounded-b-[40px] shadow-sm relative overflow-hidden">
        {/* 背景装飾 */}
        <div className={`absolute top-0 left-0 w-full h-40 bg-gradient-to-br z-0 ${isMatched ? "from-green-100 to-emerald-50" : "from-cyan-100 to-blue-50"}`}></div>
        
        <div className="relative z-10 pt-20 px-6">
          <Badge variant="secondary" className={`mb-3 border-0 px-3 py-1 text-xs font-bold ${isMatched ? "bg-green-100 text-green-700" : "bg-cyan-100 text-cyan-700"}`}>
            {isMatched ? "🎉 マッチング成立" : "📣 募集中"}
          </Badge>
          
          <h1 className="text-2xl font-extrabold text-slate-900 leading-tight mb-4">
            {item.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-6">
             <div className="bg-gray-50 px-3 py-2 rounded-xl flex items-center gap-2 text-sm font-bold text-slate-600">
               <Calendar className="w-4 h-4 text-cyan-500" />
               {dateInfo.date}
             </div>
             <div className="bg-gray-50 px-3 py-2 rounded-xl flex items-center gap-2 text-sm font-bold text-slate-600">
               <Clock className="w-4 h-4 text-cyan-500" />
               {dateInfo.time}〜
             </div>
             <div className="bg-gray-50 px-3 py-2 rounded-xl flex items-center gap-2 text-sm font-bold text-slate-600">
               <Wallet className="w-4 h-4 text-cyan-500" />
               ¥{item.fee_yen.toLocaleString()}
             </div>
          </div>

          <Separator className="my-4" />

          {/* 詳細情報 */}
          <div className="space-y-3 text-sm text-slate-600">
             <div className="flex gap-4">
               <div className="flex items-center gap-2 font-bold text-slate-400 text-xs uppercase w-20">
                 <Music className="w-3 h-3" /> ピアノ
               </div>
               <span className="font-bold">{item.has_piano ? "あり 🎹" : "なし"}</span>
             </div>
             <div className="flex gap-4">
               <div className="flex items-center gap-2 font-bold text-slate-400 text-xs uppercase w-20">
                 <Car className="w-3 h-3" /> 駐車場
               </div>
               <span className="font-bold">{item.has_parking ? "あり 🚗" : "なし"}</span>
             </div>
             {item.notes && (
               <div className="flex gap-4 items-start">
                 <div className="flex items-center gap-2 font-bold text-slate-400 text-xs uppercase w-20 mt-1">
                   <FileText className="w-3 h-3" /> 備考
                 </div>
                 <p className="flex-1 bg-gray-50 p-3 rounded-xl leading-relaxed whitespace-pre-wrap">
                   {item.notes}
                 </p>
               </div>
             )}
          </div>

        </div>
      </div>

      {/* ■ Applicants List */}
      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        
        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-between px-2">
           <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
             <User className="w-5 h-5 text-slate-400" />
             応募者リスト
           </h2>
           <span className="bg-cyan-100 text-cyan-700 font-bold px-2 py-0.5 rounded-full text-xs">
             {apps.length}名
           </span>
        </div>

        {apps.length === 0 ? (
          <div className="text-center py-16 opacity-60">
             <div className="text-5xl mb-4">📫</div>
             <p className="font-bold text-slate-600">まだ応募はありません</p>
             <p className="text-sm text-slate-400">気長に待ちましょう</p>
          </div>
        ) : (
          <div className="space-y-6">
            {apps.map((a) => {
              const p = a.profile;
              const isApproved = a.status === "approved";
              const isRejected = a.status === "rejected";

              // 既にマッチング成立済みで、かつこの人が承認者でないなら、薄く表示（あるいは非表示）
              if (isMatched && !isApproved) return null; 

              return (
                <div 
                  key={a.id}
                  className={`bg-white rounded-[32px] overflow-hidden transition-all duration-300 ${isApproved ? "shadow-xl shadow-green-200/50 ring-2 ring-green-400" : isRejected ? "opacity-50 grayscale" : "shadow-sm border border-gray-100"}`}
                >
                  <div className="p-6 pb-4">
                    {/* Profile Header */}
                    <div className="flex items-start gap-4">
                      <Avatar className="w-14 h-14 border-2 border-white shadow-sm">
                         <AvatarImage src="" /> 
                         <AvatarFallback className="bg-gradient-to-br from-yellow-200 to-orange-200 text-xl">🎸</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h3 className="text-lg font-extrabold text-slate-800 flex items-center gap-1">
                           {p?.display_name ?? "匿名ユーザー"}
                           {isApproved && <CheckCircle2 className="w-5 h-5 text-green-500 fill-green-100" />}
                        </h3>
                        <p className="text-xs text-slate-400 font-bold mt-1">
                           {new Date(a.created_at).toLocaleDateString()} に応募
                        </p>
                      </div>
                    </div>

                    {/* Message Bubble */}
                    {a.message && (
                      <div className="mt-4 bg-gray-50 rounded-2xl p-4 relative">
                         <div className="absolute top-[-8px] left-8 w-4 h-4 bg-gray-50 rotate-45"></div>
                         <p className="text-sm text-slate-600 leading-relaxed">
                           {a.message}
                         </p>
                      </div>
                    )}

                    {/* Video Link */}
                    {p?.video_url && (
                       <a href={p.video_url} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-xs font-bold text-red-600 hover:underline bg-red-50 w-fit px-3 py-1.5 rounded-full">
                          <Youtube className="w-4 h-4" />
                          演奏動画を確認する
                       </a>
                    )}
                  </div>

                  {/* Actions Area */}
                  {/* 未決定(Open)かつ、この応募がPendingの場合のみ操作可能 */}
                  {!isClosedLike && a.status === "pending" && (
                    <div className="bg-gray-50 p-4 flex gap-3">
                       <Button 
                         variant="outline"
                         className="flex-1 rounded-full border-gray-200 hover:bg-white hover:text-slate-600 h-12 font-bold text-slate-500"
                         onClick={() => rejectOnly(a.id)}
                         disabled={busy}
                       >
                         見送る
                       </Button>
                       <Button 
                         className="flex-1 rounded-full bg-cyan-600 hover:bg-cyan-500 text-white h-12 font-bold shadow-lg shadow-cyan-200/50"
                         onClick={() => approveAndMatch(a.id)}
                         disabled={busy}
                       >
                         {busy ? "処理中..." : "この人に依頼する ✨"}
                       </Button>
                    </div>
                  )}

                  {/* 承認済みの場合 */}
                  {isApproved && (
                    <div className="bg-green-50 p-4 text-center">
                       <p className="text-green-700 font-bold text-sm mb-2">マッチングが成立しました！</p>
                       <div className="flex gap-2">
                         <Button className="flex-1 rounded-full bg-green-600 text-white font-bold h-12 shadow-md">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            チャットへ
                         </Button>
                         <Button 
                           variant="outline" 
                           className="rounded-full border-green-200 text-green-700 font-bold h-12 bg-white"
                           onClick={() => router.push(`/facility/reviews/${a.id}`)}
                         >
                            <Star className="w-4 h-4 mr-1" /> レビュー
                         </Button>
                       </div>
                    </div>
                  )}

                   {/* 却下済みの場合 */}
                   {isRejected && (
                     <div className="bg-gray-100 p-2 text-center">
                        <span className="text-xs font-bold text-slate-400">見送りました</span>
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