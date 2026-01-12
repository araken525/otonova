"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function DebugAuthPage() {
  const [uid, setUid] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [err, setErr] = useState<string>("");

  useEffect(() => {
    const run = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        setErr(error.message);
        return;
      }
      setUid(data.user?.id ?? "");
      setEmail(data.user?.email ?? "");
    };
    run();
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>debug auth</h1>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <p><b>uid</b>: {uid || "(empty)"}</p>
      <p><b>email</b>: {email || "(empty)"}</p>
    </main>
  );
}