export type TaskTabKey = "pages" | "cover" | "copy" | "export";

const tabs: Array<{ key: TaskTabKey; label: string }> = [
  { key: "pages", label: "页面库" },
  { key: "cover", label: "封面与预览" },
  { key: "copy", label: "商品文案" },
  { key: "export", label: "导出区" }
];

export function TaskTabs(props: {
  tab: TaskTabKey;
  onChange: (tab: TaskTabKey) => void;
}) {
  return (
    <div className="task-tabs" role="tablist" aria-label="任务工作区">
      {tabs.map((item) => (
        <button
          key={item.key}
          className="task-tabs__button"
          type="button"
          role="tab"
          aria-selected={props.tab === item.key}
          onClick={() => props.onChange(item.key)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
