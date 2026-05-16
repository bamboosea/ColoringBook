import type { PropsWithChildren, ReactNode } from "react";
import { PaperCard } from "../common/PaperCard";

export function CopyFieldCard(props: {
  label: string;
  control: ReactNode;
  children?: PropsWithChildren["children"];
}) {
  return (
    <PaperCard as="section" className="copy-field-card">
      <label className="field-stack">
        <span>{props.label}</span>
        {props.control}
      </label>
      {props.children ? <p className="helper-text">{props.children}</p> : null}
    </PaperCard>
  );
}
