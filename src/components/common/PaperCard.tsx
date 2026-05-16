import type { HTMLAttributes, PropsWithChildren } from "react";

type PaperCardProps = PropsWithChildren<HTMLAttributes<HTMLElement>> & {
  as?: "article" | "section" | "div";
};

export function PaperCard({
  as: Component = "section",
  children,
  className,
  ...props
}: PaperCardProps) {
  return (
    <Component
      className={["paper-card", className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </Component>
  );
}
