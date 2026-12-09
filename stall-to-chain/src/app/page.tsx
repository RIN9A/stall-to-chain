"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("проверка...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("API недоступен"));
  }, []);

  return (
    <main className="min-h-screen grid place-items-center bg-amber-50">
      <p className="text-xl">
        Статус API: <b>{status}</b>
      </p>
    </main>
  );
}
