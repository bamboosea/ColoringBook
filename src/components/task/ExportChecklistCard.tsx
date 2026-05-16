import { PaperCard } from "../common/PaperCard";

export function ExportChecklistCard(props: { items: string[] }) {
  return (
    <PaperCard as="section" className="export-checklist-card">
      <ul className="checklist">
        {props.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </PaperCard>
  );
}
