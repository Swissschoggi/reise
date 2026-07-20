import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-lg border border-neutral-800 bg-neutral-900 p-4 ${className}`}
    >
      {title && (
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}
