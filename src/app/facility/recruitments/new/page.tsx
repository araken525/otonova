"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";
import { ensureFacilityAccount } from "@/lib/facility";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// Icons
import { ChevronLeft, Megaphone, Calendar, Clock, Wallet, Music, Car, FileText, Sparkles, AlertCircle } from "lucide-react";

export default function FacilityNewRecruitment() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // フォームステート
  const [title, setTitle] = useState("");
  // datetime-localの代わりに、日付と時間を分ける（スマホで入力しやすくするため）
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("");
  
  const [feeYen, setFeeYen] = useState(""); // 文字列で扱って、送信時に数値変換
  const [genre, setGenre] = useState("");
  const [hasPiano, setHasPiano] = useState(false);
  const [hasParking, setHasParking] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const checkUser = async () => {
      try {
        const role = await getMyRole();
        if (role !== "facility") {
          router.replace("/");
          return;
        }
        await ensureFacilityAccount();
        setLoading(false);
      } catch (e) {
        console.error(e);
        router.replace("/");
      }
    };
    checkUser();
  }, []);

  const submit = async () => {
    try {
      setErrorMsg(null);
      setSubmitting(true);

      if (!title.trim()) throw new Error("タイトルを入力してください ✍️");
      if (!dateStr || !timeStr) throw new Error("開催日時を入力してください 📅");
      if (!feeYen) throw new Error("謝礼金額を入力してください 💰");

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("ログインセッションが切れました。再ログインしてください。");

      // 日時結合 (ISO string)
      const combinedDate = new Date(`${dateStr}T${timeStr}`);
      if (isNaN(combinedDate.getTime())) throw new Error("日時の形式が正しくありません");

      const { error } = await supabase.from("recruitments").insert({
        facility_id: userId, // ※施設ID = UserIDという前提のロジックです
        title: title.trim(),
        event_date: combinedDate.toISOString(),
        fee_yen: parseInt(feeYen, 10),
        genre: genre.trim() || null,
        has_piano: hasPiano,
        has_parking: hasParking,
        notes: notes.trim() || null,
        status: "open",
      });

      if (error) throw new Error(error.message);

      router.push("/facility");
    } catch (e: any) {
      setErrorMsg(e?.message ?? "作成に失敗しました");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
         <div className="animate-bounce text-4xl">🎵</div>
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
          onClick={() => router.push("/facility")}
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </Button>
        <span className="font-bold text-slate-800">募集を作成</span>
        <div className="w-10"></div>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-8">

        {/* ■ Hero Message */}
        <div className="text-center space-y-2">
           <div className="inline-block bg-cyan-100 p-3 rounded-full mb-2 shadow-sm shadow-cyan-100">
             <Sparkles className="w-6 h-6 text-cyan-600" />
           </div>
           <h1 className="text-xl font-extrabold text-slate-800">
             素敵なイベントを<br/>企画しましょう！
           </h1>
           <p className="text-xs text-slate-500 font-medium">
             情報を入力して、演奏家にアプローチします
           </p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* ■ Form Card */}
        <div className="bg-white rounded-[32px] shadow-sm p-6 space-y-6">

          {/* タイトル */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
              <Megaphone className="w-3 h-3" /> タイトル <span className="text-red-400">*</span>
            </Label>
            <Input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例：春のピアノコンサート"
              className="h-12 rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 focus:ring-0 text-base shadow-sm font-bold text-slate-800"
            />
          </div>

          {/* 日時（2カラム） */}
          <div className="grid grid-cols-2 gap-3">
             <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
                  <Calendar className="w-3 h-3" /> 日付 <span className="text-red-400">*</span>
                </Label>
                <Input 
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="h-12 rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 text-sm font-bold text-slate-800"
                />
             </div>
             <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
                  <Clock className="w-3 h-3" /> 開始時間 <span className="text-red-400">*</span>
                </Label>
                <Input 
                  type="time"
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className="h-12 rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 text-sm font-bold text-slate-800"
                />
             </div>
          </div>

          {/* 謝礼 */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
              <Wallet className="w-3 h-3" /> 謝礼金額 <span className="text-red-400">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">¥</span>
              <Input 
                type="number"
                value={feeYen}
                onChange={(e) => setFeeYen(e.target.value)}
                placeholder="5000"
                className="h-14 pl-8 rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 text-xl font-extrabold text-slate-800 placeholder:text-slate-200 shadow-sm"
              />
            </div>
            <p className="text-[10px] text-slate-400 ml-2">※ 交通費込みの金額を入力してください</p>
          </div>

          {/* ジャンル */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
              <Music className="w-3 h-3" /> ジャンル・希望
            </Label>
            <Input 
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="例：クラシック, 昭和歌謡"
              className="h-12 rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 text-base shadow-sm"
            />
          </div>

          {/* トグルボタン（設備） */}
          <div className="space-y-3 pt-2">
             <Label className="text-xs font-bold text-slate-400 uppercase ml-1">設備・環境</Label>
             
             {/* Piano Toggle */}
             <div 
               onClick={() => setHasPiano(!hasPiano)}
               className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all active:scale-[0.98] border ${hasPiano ? "bg-pink-50 border-pink-200 shadow-sm" : "bg-gray-50 border-transparent"}`}
             >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${hasPiano ? "bg-pink-100 text-pink-600" : "bg-gray-200 text-slate-400"}`}>
                    <Music className="w-5 h-5" />
                  </div>
                  <span className={`font-bold ${hasPiano ? "text-pink-900" : "text-slate-500"}`}>ピアノあり</span>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${hasPiano ? "border-pink-500 bg-pink-500" : "border-slate-300"}`}>
                  {hasPiano && <span className="text-white text-xs font-bold">✓</span>}
                </div>
             </div>

             {/* Parking Toggle */}
             <div 
               onClick={() => setHasParking(!hasParking)}
               className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all active:scale-[0.98] border ${hasParking ? "bg-blue-50 border-blue-200 shadow-sm" : "bg-gray-50 border-transparent"}`}
             >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${hasParking ? "bg-blue-100 text-blue-600" : "bg-gray-200 text-slate-400"}`}>
                    <Car className="w-5 h-5" />
                  </div>
                  <span className={`font-bold ${hasParking ? "text-blue-900" : "text-slate-500"}`}>駐車場あり</span>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${hasParking ? "border-blue-500 bg-blue-500" : "border-slate-300"}`}>
                  {hasParking && <span className="text-white text-xs font-bold">✓</span>}
                </div>
             </div>
          </div>

          {/* 備考欄 */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 ml-1">
              <FileText className="w-3 h-3" /> その他・備考
            </Label>
            <Textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="例：利用者は20名程度です。MCも少しお願いします。"
              className="rounded-2xl bg-gray-50 border-transparent focus:bg-white focus:border-cyan-500 text-base shadow-sm resize-none p-4"
            />
          </div>

        </div>

      </main>

      {/* ■ Bottom Floating Action */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 p-4 pb-8 z-50">
        <div className="max-w-md mx-auto">
          <Button 
            onClick={submit}
            disabled={submitting}
            className="w-full h-14 rounded-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-lg shadow-lg shadow-cyan-200/50 transition-all active:scale-[0.98]"
          >
            {submitting ? (
               <span className="flex items-center gap-2">
                 <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                 作成中...
               </span>
            ) : (
               "募集を公開する 🎉"
            )}
          </Button>
        </div>
      </div>

    </div>
  );
}