"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function MePage() {
  const [text, setText] = useState("loading...");

  useEffect(() => {
    const run = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        setText("ERROR: " + error.message);
        return;
      }
      setText(data.user?.id ?? "no user");
    };
    run();
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>me</h1>
      <p>user id:</p>
      <pre style={{ padding: 12, border: "1px solid #333", borderRadius: 8 }}>
        {text}
      </pre>
      <p style={{ opacity: 0.7 }}>このUUIDをコピーしてSQLに貼ってください</p>
    </main>
  );
}