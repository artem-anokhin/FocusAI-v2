"use client";
import { useEffect, useRef, useState } from "react";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> ; resultIndex: number }) => void) | null; onend: (() => void) | null };

/** Web Speech API: voice → text on the fly; nothing is recorded or stored. */
export function useSpeech(onText: (finalText: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<Rec | null>(null);
  const cb = useRef(onText);
  useEffect(() => {
    cb.current = onText;
  });

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) return;
    const r = new C();
    r.lang = "ru-RU";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i]!.isFinal) cb.current(e.results[i]![0]!.transcript);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection on mount
    setSupported(true);
  }, []);

  useEffect(() => {
    if (!listening) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [listening]);

  const toggle = () => {
    if (!rec.current) return;
    if (listening) rec.current.stop();
    else {
      setSeconds(0);
      rec.current.start();
      setListening(true);
    }
  };
  return { supported, listening, seconds, toggle };
}
