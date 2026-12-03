import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = { children: ReactNode; href?: string; ghost?: boolean; small?: boolean; className?: string } & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ children, href, ghost, small, className = "", type = "button", ...rest }: Props) {
  const cls = `btn ${ghost ? "ghost" : ""} ${small ? "small" : ""} ${className}`;
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}
