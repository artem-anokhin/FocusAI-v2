"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { hasConsent } from "@/lib/db";
import { isGuest } from "@/lib/session";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    void hasConsent().then((ok) => router.replace(ok || isGuest() ? "/today/" : "/onboarding/welcome/"));
  }, [router]);
  return <main className="screen no-tabs" aria-busy="true" />;
}
