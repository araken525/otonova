"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea"; // ※要追加
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

// Icons
import { ChevronLeft, Star, MessageCircleHeart, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";

type ReviewRow = {
  id: string;
  application_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

export default function FacilityReviewPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = Array.isArray(params?.applicationId) ? params?.applicationId[0] : params?.applicationId;

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [existing, setExisting] = useState<ReviewRow | null>(null);

  // データ読み込み
  useEffect(() => {
    const run = async () => {
      try {
        setMsg(null);
        setLoading(true);

        const role = await getMyRole();
        if (role !== "facility") {
          router.replace("/");
          return;
        }

        if (!applicationId) return;

        // 既存レビュー確認
        const { data, error } = await supabase
          .from("reviews")
          .select("id,application_id,rating,comment,created_at")
          .eq("application_id", applicationId)
          .maybeSingle();

        if (error) throw new Error(error.message);

        if (data) {
          const row = data as ReviewRow;
          setExisting(row);
          setRating(row.rating ?? 5);
          setComment(row.comment ?? "");
        } else {
          setExisting(null);
        }
      } catch (e: any) {
        console.error(e);
        setMsg(e?.message ?? "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [applicationId, router]);

  // 送信ロジック（UPSERT）
  const submit = async () => {
    try {
      setMsg(null);
      setSaving(true);

      const role = await getMyRole();
      if (role !== "facility") {
        router.replace("/");
        return;
      }

      if (!applicationId) throw new Error("不正なアクセスです");

      const payload = {
        rating,
        comment: (comment ?? "").trim(),
      };

      // 1. UPDATE試行
      const { error: upErr } = await supabase
        .from("reviews")
        .update(payload)
        .eq("application_id", applicationId);

      if (upErr) throw new Error(upErr.message);

      // 2. INSERT試行 (UPDATEが空振り、かつまだ無い場合)
      // ※ Supabaseのupsertメソッドを使っても良いが、元のロジックを尊重して踏襲
      if (!existing) {
         const { error: insErr } = await supabase.from("reviews").insert({
           application_id: applicationId,
           ...payload,
         });

         // 重複エラーなら無視（競合時はUPDATE扱いにするため）
         if (insErr) {
            const m = insErr.message ?? "";
            const isUnique = m.includes("duplicate key") || m.includes("23505");
            if (!isUnique) throw new Error(insErr.message);
            
            // 重複していた場合は念のため再UPDATE
            await supabase.from("reviews").update(payload).eq("application_id", applicationId);
         }
      }

      setMsg("レビューを保存しました！ 🎉");

      // 最新状態を取得
      const { data: after } = await supabase
        .from("reviews")
        .select("*")
        .eq("application_id", applicationId)
        .maybeSingle();
      
      if (after) setExisting(after as ReviewRow);

      // 少し待ってから戻る（余韻を残す）
      setTimeout(() => {
         router.back();
      }, 1500);

    } catch (e: any) {
      console.error(e);
      setMsg(e?.message ?? "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6">
         <Skeleton className="h-64 w-full rounded-[40px]" />
         <Skeleton className="h-40 w-full rounded-[32px]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      
      {/* ■ Header */}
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

      {/* ■ Hero Section */}
      <div className="bg-white rounded-b-[40px] shadow-sm pt-24 pb-10 px-6 text-center relative overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-yellow-50 to-white z-0"></div>
         
         <div className="relative z-10">
           <div className="inline-block bg-yellow-100 p-3 rounded-full mb-4 shadow-sm">
             <Sparkles className="w-8 h-8 text-yellow-500 fill-yellow-500" />
           </div>
           <h1 className="text-2xl font-extrabold text-slate-800 mb-2">
             演奏はいかがでしたか？
           </h1>
           <p className="text-sm text-slate-500">
             演奏家へのフィードバックを送りましょう。<br/>
             この評価はプロフィールに表示されます。
           </p>
         </div>
      </div>

      {/* ■ Form Section */}
      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        
        {/* Status Message */}
        {msg && (
          <div className={`px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2 ${msg.includes("保存") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
             {msg.includes("保存") ? <CheckCircle2 className="w-5 h-5"/> : <AlertCircle className="w-5 h-5"/>}
             {msg}
          </div>
        )}

        {/* Rating Card */}
        <div className="bg-white rounded-[32px] p-6 shadow-sm text-center space-y-4">
           <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
             Rating
           </label>
           
           <div className="flex justify-center gap-2">
             {[1, 2, 3, 4, 5].map((star) => (
               <button
                 key={star}
                 onClick={() => setRating(star)}
                 className="transition-transform active:scale-90 focus:outline-none"
               >
                 <Star 
                   className={`w-10 h-10 transition-colors duration-300 ${rating >= star ? "text-yellow-400 fill-yellow-400 drop-shadow-sm" : "text-gray-200 fill-gray-100"}`} 
                 />
               </button>
             ))}
           </div>
           <div className="text-slate-500 font-bold text-sm">
             {rating === 5 ? "最高！ 😆" : rating === 4 ? "良かった 😊" : rating === 3 ? "普通 🙂" : "もっと頑張ろう 🤔"}
           </div>
        </div>

        {/* Comment Card */}
        <div className="bg-white rounded-[32px] p-6 shadow-sm space-y-3">
           <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest ml-1">
             <MessageCircleHeart className="w-4 h-4" /> Comment
           </div>
           <Textarea
             value={comment}
             onChange={(e) => setComment(e.target.value)}
             placeholder="利用者の皆さんも喜んでいました！またお願いします。"
             rows={5}
             className="rounded-2xl bg-gray-50 border-0 focus:ring-2 focus:ring-yellow-400 resize-none text-base p-4"
           />
        </div>

        {existing && (
          <p className="text-center text-xs text-slate-400">
             以前の評価を編集しています
          </p>
        )}

      </main>

      {/* ■ Floating Submit Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 p-4 pb-8 z-50">
        <div className="max-w-md mx-auto">
          <Button 
            onClick={submit}
            disabled={saving}
            className="w-full h-14 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-lg shadow-lg transition-all active:scale-[0.98]"
          >
            {saving ? "送信中..." : existing ? "評価を更新する" : "レビューを投稿する 💌"}
          </Button>
        </div>
      </div>

    </div>
  );
}