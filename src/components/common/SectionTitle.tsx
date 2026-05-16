import type { HTMLAttributes, PropsWithChildren } from "react";

type SectionTitleProps = PropsWithChildren<HTMLAttributes<HTMLHeadingElement>>;

export function SectionTitle({
  children,
  className,
  ...props
}: SectionTitleProps) {
  return (
    <h2 className={["section-title", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </h2>
  );
}
