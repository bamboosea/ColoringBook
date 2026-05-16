import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type StickerButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement>
>;

export function StickerButton({
  children,
  className,
  type = "button",
  ...props
}: StickerButtonProps) {
  return (
    <button
      type={type}
      className={["sticker-button", className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
