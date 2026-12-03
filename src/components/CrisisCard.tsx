import Link from "next/link";
import { Phone } from "lucide-react";
import { HELP_LINES } from "@/lib/crisis";

/** Always available help card: 111 · 150 · university psychologist. */
export function CrisisCard({ compact, line }: { compact?: boolean; line?: boolean }) {
  if (line)
    return (
      <p className="note text-left" style={{ color: "var(--low-title)" }}>
        Если станет тяжело: <a href="tel:111" className="underline">111</a> · <a href="tel:150" className="underline">150</a> · <Link href="/me/help/" className="underline">психолог вуза</Link> — всегда в меню.
      </p>
    );
  if (compact)
    return (
      <div className="card t4" role="note">
        <h3>Если станет тяжело</h3>
        <p style={{ color: "var(--low-title)" }}>
          <a href="tel:111" className="underline">111</a> · <a href="tel:150" className="underline">150</a> · <Link href="/me/help/" className="underline">психолог вуза</Link> — всегда в меню.
        </p>
      </div>
    );
  return (
    <section className="card t4" role="alert" aria-label="Помощь рядом">
      <h3>Похоже, сейчас очень тяжело. Ты не один</h3>
      <p>Поговори с живым человеком — это бесплатно и анонимно.</p>
      <div className="mt-3 flex flex-col gap-2">
        {HELP_LINES.map((l) => (
          <a key={l.phone} href={`tel:${l.phone}`} className="btn ghost small" style={{ justifyContent: "flex-start" }}>
            <Phone size={18} aria-hidden /> {l.phone} · <span className="font-semibold">{l.label}</span>
          </a>
        ))}
        <Link href="/me/help/" className="btn ghost small">
          Психолог вуза
        </Link>
      </div>
    </section>
  );
}
