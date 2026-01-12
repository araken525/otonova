"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

// Icons
import { ChevronLeft, Calendar, Clock, Wallet, Music, Car, Send, CheckCircle2, AlertCircle } from "lucide-react";

type RecruitmentDetail = {
  id: string;
  title: string;
  event_date: string;
  fee_yen: number;
  genre: string | null;
  has_piano: boolean;
  has_parking: boolean;
  notes: string | null;
  status: "open" | "closed" | "matched";
  facility: {
    name: string; // 施設名
  };
};

type MyApplication = {
  id: string;
  status: "pending" | "approved" | "rejected";
  message: string;
};

export default function MusicianRecruitmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  // params.id が undefined の可能性を考慮して型安全に取得
  const id = Array.isArray(params?.id) ? params?.id[0] : params?.id;

  const [loading, setLoading] = useState(true);
  const [recruitment, setRecruitment] = useState<RecruitmentDetail | null>(null);
  const [myApp, setMyApp] = useState<MyApplication | null>(null);
  
  // 応募フォーム用
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const role = await getMyRole();
        if (role !== "musician") {
          router.replace("/");
          return;
        }

        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        if (!userId) throw new Error("ログインしてください");

        // 1. 募集詳細を取得
        const { data: rec, error: recErr } = await supabase
          .from("recruitments")
          .select(`
            id, title, event_date, fee_yen, genre, has_piano, has_parking, notes, status,
            facility:facility_accounts(name)
          `)
          .eq("id", id)
          .single();

        if (recErr) throw recErr;
        // Supabaseの型定義によっては配列で返ることもあるためキャスト
        setRecruitment(rec as unknown as RecruitmentDetail);

        // 2. 自分のプロフィールIDを取得
        const { data: prof } = await supabase
          .from("musician_profiles")
          .select("id")
          .eq("user_id", userId)
          .single();
        
        if (prof) {
          // 3. 既に応募済みかチェック
          const { data: app } = await supabase
            .from("applications")
            .select("id, status, message")
            .eq("recruitment_id", id)
            .eq("profile_id", prof.id)
            .maybeSingle();
          
          if (app) setMyApp(app as MyApplication);
        }

      } catch (e: any) {
        console.error(e);
        setErrorMsg("データの読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, router]);

  const submitApplication = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      setErrorMsg(null);

      if (!message.trim()) throw new Error("施設へのメッセージを入力してください ✍️");

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      
      // プロフィールID再取得
      const { data: prof } = await supabase
        .from("musician_profiles")
        .select("id")
        .eq("user_id", userId)
        .single();
      
      if (!prof) throw new Error("先にプロフィールを作成してください 🙇‍♂️");

      const { error } = await supabase.from("applications").insert({
        recruitment_id: id,
        profile_id: prof.id,
        message: message.trim(),
        status: "pending"
      });

      if (error) throw error;

      // リロードして反映
      window.location.reload();

    } catch (e: any) {
      setErrorMsg(e.message ?? "応募に失敗しました");
      setSubmitting(false);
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

  if (!recruitment) return <div className="p-8 text-center">募集が見つかりません</div>;

  const r = recruitment;
  const dateObj = new Date(r.event_date);
  const dateStr = dateObj.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" });
  const timeStr = dateObj.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });

  const isClosed = r.status !== "open";
  // ピアノの有無でテーマカラー変更
  const bgGradient = r.has_piano ? "from-pink-100 to-rose-50" : "from-cyan-100 to-blue-50";
  const accentColor = r.has_piano ? "text-pink-600" : "text-cyan-600";
  const buttonColor = r.has_piano ? "bg-pink-600 hover:bg-pink-700 shadow-pink-200/50" : "bg-cyan-600 hover:bg-cyan-700 shadow-cyan-200/50";

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header: 戻るボタン */}
      <header className="fixed top-0 left-0 z-50 p-4">
        <Button 
          variant="secondary" 
          size="icon" 
          className="rounded-full w-10 h-10 bg-white/80 backdrop-blur shadow-sm hover:bg-white"
          onClick={() => router.back()}
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </Button>
      </header>

      {/* ■ Hero Card: 募集情報 */}
      <div className="bg-white rounded-b-[40px] shadow-sm relative overflow-hidden pb-8">
        {/* 背景グラデーション */}
        <div className={`absolute top-0 left-0 w-full h-48 bg-gradient-to-br ${bgGradient} z-0`}></div>
        
        <div className="relative z-10 pt-24 px-6">
          <Badge className="bg-white/90 text-slate-800 font-bold mb-3 shadow-sm border-0 backdrop-blur hover:bg-white">
            {r.facility?.name ?? "施設名非公開"}
          </Badge>

          <h1 className="text-2xl font-extrabold text-slate-900 leading-tight mb-4">
            {r.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-6">
            <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-sm py-1.5 px-3 rounded-xl border-0">
               <Calendar className="w-4 h-4 mr-2" /> {dateStr}
            </Badge>
            <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-sm py-1.5 px-3 rounded-xl border-0">
               <Clock className="w-4 h-4 mr-2" /> {timeStr}〜
            </Badge>
            <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-sm py-1.5 px-3 rounded-xl border-0">
               <Wallet className="w-4 h-4 mr-2" /> ¥{r.fee_yen.toLocaleString()}
            </Badge>
          </div>

          <Separator className="my-6" />

          {/* Details */}
          <div className="space-y-4 text-slate-600">
             <div className="flex items-start gap-4">
               <div className="min-w-[4rem] text-xs font-bold text-slate-400 uppercase mt-1">GENRE</div>
               <div className="font-bold">{r.genre || "指定なし"}</div>
             </div>
             <div className="flex items-start gap-4">
               <div className="min-w-[4rem] text-xs font-bold text-slate-400 uppercase mt-1">PIANO</div>
               <div className="font-bold flex items-center gap-2">
                 {r.has_piano ? <span className="text-pink-500 flex items-center gap-1"><Music className="w-4 h-4"/> あり</span> : "なし"}
               </div>
             </div>
             <div className="flex items-start gap-4">
               <div className="min-w-[4rem] text-xs font-bold text-slate-400 uppercase mt-1">PARKING</div>
               <div className="font-bold flex items-center gap-2">
                 {r.has_parking ? <span className="text-blue-500 flex items-center gap-1"><Car className="w-4 h-4"/> あり</span> : "なし"}
               </div>
             </div>
             {r.notes && (
               <div className="flex items-start gap-4">
                 <div className="min-w-[4rem] text-xs font-bold text-slate-400 uppercase mt-1">NOTE</div>
                 <div className="text-sm leading-relaxed whitespace-pre-wrap">{r.notes}</div>
               </div>
             )}
          </div>

        </div>
      </div>

      {/* ■ Application Section: 応募フォーム */}
      <main className="max-w-md mx-auto px-4 py-8">
        
        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 mb-6 animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* 状態による出し分け */}
        {myApp ? (
          // A. すでに応募済みの場合
          <div className="bg-white rounded-[32px] p-8 text-center shadow-sm border border-slate-100">
             <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
               <CheckCircle2 className="w-10 h-10 text-green-600" />
             </div>
             <h2 className="text-xl font-extrabold text-slate-800 mb-2">応募完了！</h2>
             <p className="text-slate-500 text-sm font-medium mb-6">
               施設からの返信をお待ちください。<br/>
               ステータス: <span className="font-bold text-slate-800 uppercase">{myApp.status}</span>
             </p>
             <div className="bg-gray-50 rounded-2xl p-4 text-left text-sm text-slate-600">
               <span className="text-xs font-bold text-slate-400 block mb-1">あなたのメッセージ:</span>
               {myApp.message}
             </div>
          </div>

        ) : isClosed ? (
          // B. 募集終了の場合
          <div className="bg-gray-200 rounded-[32px] p-8 text-center">
             <span className="text-4xl block mb-2">🔒</span>
             <h2 className="text-lg font-bold text-slate-600">この募集は終了しました</h2>
          </div>

        ) : (
          // C. 未応募（応募フォーム）
          <div className="space-y-6">
            <div className="flex items-center gap-2 px-2">
               <div className={`p-1.5 rounded-full bg-white shadow-sm ${accentColor}`}>
                 <Send className="w-4 h-4" />
               </div>
               <h2 className="text-lg font-bold text-slate-800">応募メッセージを送る</h2>
            </div>

            <div className="bg-white rounded-[32px] p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-4">
                 <Avatar>
                   <AvatarFallback>Me</AvatarFallback>
                 </Avatar>
                 <div className="flex-1 space-y-2">
                   <p className="text-xs font-bold text-slate-400 uppercase">Message to Facility</p>
                   <Textarea 
                     value={message}
                     onChange={(e) => setMessage(e.target.value)}
                     placeholder="はじめまして！ぜひ演奏させてください。昭和歌謡が得意です。"
                     className="min-h-[120px] rounded-2xl bg-gray-50 border-0 focus:ring-2 focus:ring-cyan-500 resize-none text-base p-4"
                   />
                 </div>
              </div>
              <p className="text-[10px] text-slate-400 text-right">
                ※ プロフィール動画も自動で送信されます
              </p>
            </div>

            {/* Floating Action Button for Apply */}
            <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 p-4 pb-8 z-50">
              <div className="max-w-md mx-auto">
                <Button 
                  onClick={submitApplication}
                  disabled={submitting}
                  className={`w-full h-14 rounded-full text-white font-bold text-lg shadow-lg transition-all active:scale-[0.98] ${buttonColor}`}
                >
                  {submitting ? "送信中..." : "この内容で応募する 🚀"}
                </Button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}