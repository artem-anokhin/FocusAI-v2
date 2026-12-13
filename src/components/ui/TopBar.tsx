import Link from "next/link";
import { ChevronLeft, X } from "lucide-react";
import type { ReactNode } from "react";

type Props = { back?: string; close?: boolean; title?: ReactNode; right?: ReactNode; backLabel?: string };

export function TopBar({ back, close, title, right, backLabel }: Props) {
  return (
    <header className="flex items-center justify-between gap-2">
      {back ? (
        <Link href={back} className="ib" aria-label={backLabel ?? (close ? "Закрыть" : "Назад")}>
          {close ? <X size={20} aria-hidden /> : <ChevronLeft size={22} aria-hidden />}
        </Link>
      ) : (
        <span className="w-11" />
      )}
      {typeof title === "string" ? <h1 className="m-0 text-[17px] font-bold text-head">{title}</h1> : title}
      {right ?? <span className="w-11" />}
    </header>
  );
}

export function ProgressTop({ back, value, label, close }: { back: string; value: number; label: string; close?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Link href={back} className="ib" aria-label={close ? "Закрыть" : "Назад"}>
        {close ? <X size={20} aria-hidden /> : <ChevronLeft size={22} aria-hidden />}
      </Link>
      <div className="mx-3 h-1.5 flex-1 rounded-[3px] bg-card" role="progressbar" aria-label="Прогресс" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-1.5 rounded-[3px] bg-accent" style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
      <span className="kicker">{label}</span>
    </div>
  );
}
