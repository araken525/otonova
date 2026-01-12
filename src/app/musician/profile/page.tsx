"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation"; // ページ遷移用
import { supabase } from "@/lib/supabaseClient";
import { getMyRole } from "@/lib/userProfile";

// Shadcn UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { ChevronLeft, Save, User, Youtube, MessageCircleHeart, Star, AlertCircle, CheckCircle2, Music } from "lucide-react";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
};

export default function MusicianProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [bio, setBio] = useState("");

  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  // 平均評価の計算
  const avgRating = useMemo(() => {
    if (!reviews.length) return 0;
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [reviews]);

  useEffect(() => {
    const run = async () => {
      try {
        setErrorMsg(null);
        setInfoMsg(null);

        const role = await getMyRole();
        if (role !== "musician") {
          router.replace("/");
          return;
        }

        const { data: userData, error: userErr } = await supabase.auth.getUser();
        if (userErr) throw new Error(userErr.message);
        const userId = userData.user?.id;
        if (!userId) {
          router.replace("/login");
          return;
        }

        // 既存プロフィール取得
        const { data: profData, error: profErr } = await supabase
          .from("musician_profiles")
          .select("id, display_name, video_url, bio")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .limit(1);

        if (profErr) throw new Error(profErr.message);

        if (profData && profData.length > 0) {
          setDisplayName(profData[0].display_name ?? "");
          setVideoUrl(profData[0].video_url ?? "");
          setBio(profData[0].bio ?? "");
        }

        // レビュー取得
        const { data: reviewData, error: reviewErr } = await supabase
          .from("reviews")
          .select("id, rating, comment, created_at")
          .order("created_at", { ascending: false });

        if (reviewErr) throw new Error(reviewErr.message);
        setReviews((reviewData ?? []) as ReviewRow[]);
      } catch (e: any) {
        console.error(e);
        setErrorMsg(e?.message ?? "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  const save = async () => {
    try {
      setErrorMsg(null);
      setInfoMsg(null);
      setSaving(true);

      const dn = displayName.trim();
      const vu = videoUrl.trim();
      const b = bio.trim();

      if (!dn) throw new Error("表示名を入力してください");
      if (!vu) throw new Error("動画URLを入力してください");

      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userErr) throw new Error(userErr.message);
      const userId = userData.user?.id;
      if (!userId) throw new Error("未ログインです");

      // 既存があるならupdate、なければinsert
      const { data: existing, error: exErr } = await supabase
        .from("musician_profiles")
        .select("id")
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(1);

      if (exErr) throw new Error(exErr.message);

      if (existing && existing.length > 0) {
        const { error } = await supabase
          .from("musician_profiles")
          .update({
            display_name: dn,
            video_url: vu,
            bio: b || null,
          })
          .eq("id", existing[0].id);

        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from("musician_profiles").insert({
          user_id: userId,
          type: "solo",
          display_name: dn,
          video_url: vu,
          bio: b || null,
        });
        if (error) throw new Error(error.message);
      }

      setInfoMsg("プロフィールを保存しました 🎉");
      // 少し待ってからメッセージを消すなどの処理も可能
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message ?? "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  // 星評価レンダリング用ヘルパー
  const renderStars = (rating: number) => {
    return (
      <div className="flex text-yellow-400">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`w-4 h-4 ${i <= rating ? "fill-current" : "text-gray-200 fill-gray-200"}`} />
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-6">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-32">
      {/* ■ Header: シンプルな戻るボタン付き */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 h-16 flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="icon" 
          className="rounded-full w-10 h-10 hover:bg-gray-100"
          onClick={() => router.back()}
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </Button>
        <span className="font-bold text-slate-800">プロフィール編集</span>
        <div className="w-10"></div> {/* Center alignment spacer */}
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-8">
        
        {/* ■ Hero Avatar Area */}
        <div className="flex flex-col items-center">
          <div className="relative group">
            <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-200 mb-4">
              <span className="text-5xl drop-shadow-md">🎸</span>
            </div>
            {/* 将来的に画像アップロードボタンをつける場所 */}
            <div className="absolute bottom-4 right-0 bg-white p-1.5 rounded-full shadow-md border border-gray-100">
               <Music className="w-4 h-4 text-cyan-600" />
            </div>
          </div>
          <p className="text-xs text-slate-400 font-bold">アイコンは現在固定です</p>
        </div>

        {/* ■ Feedback Messages */}
        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="bg-green-50 text-green-700 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            {infoMsg}
          </div>
        )}

        {/* ■ Form Section: 丸みのある入力フィールド */}
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-500 uppercase ml-2 flex items-center gap-1">
              <User className="w-3 h-3" /> 表示名
            </label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="例: 佐藤 奏"
              className="h-12 rounded-2xl border-gray-200 bg-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-base shadow-sm"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center ml-2">
               <label className="text-xs font-extrabold text-slate-500 uppercase flex items-center gap-1">
                 <Youtube className="w-3 h-3" /> 演奏動画URL <Badge variant="secondary" className="text-[10px] bg-red-100 text-red-600 h-4 px-1.5 rounded-md ml-1">必須</Badge>
               </label>
            </div>
            <Input
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/..."
              className="h-12 rounded-2xl border-gray-200 bg-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-base shadow-sm font-mono text-sm"
            />
            <p className="text-[10px] text-slate-400 ml-2">
              ※ YouTubeなどのURLを貼ってください。施設側が審査に使用します。
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-500 uppercase ml-2 flex items-center gap-1">
              <MessageCircleHeart className="w-3 h-3" /> 自己紹介
            </label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={5}
              placeholder="得意なジャンルや、演奏に対する想いを書いてください。"
              className="rounded-2xl border-gray-200 bg-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-base shadow-sm resize-none p-4"
            />
          </div>
        </div>

        {/* ■ Reviews Section: お店評価風 */}
        <section className="pt-4">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-lg font-extrabold text-slate-800">
              施設からの評価
            </h3>
            {reviews.length > 0 && (
              <div className="flex items-center gap-1.5 bg-yellow-50 px-3 py-1 rounded-full border border-yellow-100">
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                <span className="font-bold text-slate-800">{avgRating}</span>
                <span className="text-xs text-slate-400">({reviews.length})</span>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
             <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-8 text-center">
               <span className="text-4xl block mb-2">🌱</span>
               <p className="font-bold text-slate-600">まだ評価はありません</p>
               <p className="text-xs text-slate-400 mt-1">最初の演奏を完了させましょう！</p>
             </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <Card key={r.id} className="border-0 shadow-sm bg-white rounded-2xl overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      {renderStars(r.rating)}
                      <span className="text-[10px] text-slate-400 font-bold bg-slate-50 px-2 py-1 rounded-md">
                        {new Date(r.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed">
                      {r.comment}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

      </main>

      {/* ■ Bottom Action Bar: 固定フッター */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 p-4 pb-8 z-50">
        <div className="max-w-md mx-auto">
          <Button 
            onClick={save} 
            disabled={saving}
            className="w-full h-14 rounded-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-lg shadow-lg shadow-cyan-200/50 transition-all active:scale-[0.98]"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                保存中...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-5 h-5" />
                変更を保存
              </span>
            )}
          </Button>
        </div>
      </div>

    </div>
  );
}