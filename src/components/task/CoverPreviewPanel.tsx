import { PaperCard } from "../common/PaperCard";
import { SectionTitle } from "../common/SectionTitle";

export function CoverPreviewPanel() {
  return (
    <PaperCard as="section" className="task-panel">
      <SectionTitle>主封面候选</SectionTitle>
      <p>这里用于挑选最适合做首图和详情页拼图的封面方向，后续可以继续补真实预览编排。</p>
    </PaperCard>
  );
}
