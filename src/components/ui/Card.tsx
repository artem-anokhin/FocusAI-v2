import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export type Tint = 1 | 2 | 3 | 4 | 5;
type Props = {
  children: ReactNode;
  href?: string;
  dark?: boolean;
  tint?: Tint;
  selected?: boolean;
  className?: string;
  style?: CSSProperties;
  as?: "div" | "section" | "li" | "article";
  label?: string;
};

export function Card({ children, href, dark, tint, selected, className = "", style, as = "div", label }: Props) {
  const cls = `card ${dark ? "dark" : ""} ${tint ? `t${tint}` : ""} ${selected ? "selected" : ""} ${className}`;
  if (href)
    return (
      <Link href={href} className={cls} style={style} aria-label={label}>
        {children}
      </Link>
    );
  const Tag = as;
  return (
    <Tag className={cls} style={style} aria-label={label}>
      {children}
    </Tag>
  );
}
