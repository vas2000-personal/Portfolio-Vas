"use client";

import { useEffect, useState } from "react";
import { useEffectiveMotion } from "./StyleProvider";

const pad = (n: number) => String(n).padStart(2, "0");

function format(sinceIso: string): string {
  const start = new Date(`${sinceIso}T00:00:00`);
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.floor((midnight.getTime() - start.getTime()) / 86_400_000));
  const secondsToday = Math.floor((now.getTime() - midnight.getTime()) / 1000);
  const h = Math.floor(secondsToday / 3600);
  const m = Math.floor((secondsToday % 3600) / 60);
  const s = secondsToday % 60;
  return `${days}d ${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * A real counter: whole days since the given date, plus the current local
 * time of day. Rendered empty on the server so the markup cannot disagree with
 * the client clock.
 */
export function Uptime({ since }: { since: string }) {
  const [value, setValue] = useState<string | null>(null);
  const motion = useEffectiveMotion();

  useEffect(() => {
    setValue(format(since));
    if (motion === "off") return;
    const id = window.setInterval(() => setValue(format(since)), 1000);
    return () => window.clearInterval(id);
  }, [since, motion]);

  return (
    <span suppressHydrationWarning>{value ?? "···"}</span>
  );
}
