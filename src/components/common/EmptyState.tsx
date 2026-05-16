import type { PropsWithChildren } from "react";
import { PaperCard } from "./PaperCard";

export function EmptyState(props: PropsWithChildren<{
  title: string;
  description: string;
}>) {
  return (
    <PaperCard as="section" className="empty-state">
      <h2>{props.title}</h2>
      <p>{props.description}</p>
      {props.children}
    </PaperCard>
  );
}
