import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

type Props = { title: ReactNode; subtitle?: ReactNode; href?: string; onClick?: () => void; icon?: ReactNode; trailing?: ReactNode; last?: boolean };

export function ListRow({ title, subtitle, href, onClick, icon, trailing, last }: Props) {
  const body = (
    <>
      {icon}
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="text-[14px] text-head">{title}</b>
        {subtitle && <span className="text-[12px] text-muted-2">{subtitle}</span>}
      </span>
      {trailing ?? <ChevronRight size={18} className="text-muted" aria-hidden />}
    </>
  );
  const cls = `flex min-h-[48px] w-full items-center gap-3 py-[13px] text-left ${last ? "" : "border-b border-line"}`;
  if (href)
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" className={`${cls} cursor-pointer bg-transparent font-[inherit] text-ink`} style={{ border: 0, borderBottom: last ? 0 : undefined }} onClick={onClick}>
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
}

export function List({ children }: { children: ReactNode }) {
  return <div className="card" style={{ padding: "2px 16px" }}>{children}</div>;
}
