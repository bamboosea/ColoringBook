import type { PropsWithChildren } from "react";

type StatusTone = "sun" | "mint" | "sky" | "peach";

const toneClassName: Record<StatusTone, string> = {
  sun: "status-sticker--sun",
  mint: "status-sticker--mint",
  sky: "status-sticker--sky",
  peach: "status-sticker--peach"
};

type StatusStickerProps = PropsWithChildren<{
  tone?: StatusTone;
  text?: string;
  className?: string;
}>;

export function StatusSticker({
  children,
  tone = "sun",
  text,
  className
}: StatusStickerProps) {
  return (
    <span
      className={["status-sticker", toneClassName[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      {text ?? children}
    </span>
  );
}
