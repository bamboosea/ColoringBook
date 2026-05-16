import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  exportTaskPdfRecord,
  exportTaskZipRecord,
  generateTaskRecord,
  rerunTaskPageRecord,
  updateTaskCopy,
  updateTaskPageStatus,
  useTask
} from "../../lib/taskStore";
import type { PageStatus, Task } from "../../types/task";
import { EmptyState } from "../common/EmptyState";
import { CoverPreviewPanel } from "./CoverPreviewPanel";
import { ExportBundlePanel } from "./ExportBundlePanel";
import { PageLibraryPanel } from "./PageLibraryPanel";
import { ProductCopyPanel } from "./ProductCopyPanel";
import { TaskSummaryCard } from "./TaskSummaryCard";
import { TaskTabs, type TaskTabKey } from "./TaskTabs";

export function TaskDetailPage() {
  const { taskId } = useParams();
  const task = useTask(taskId);
  const [tab, setTab] = useState<TaskTabKey>("pages");
  const [busyAction, setBusyAction] = useState<"generate" | "export-pdf" | "export-zip" | null>(
    null
  );

  async function handleUpdatePageStatus(pageId: string, status: PageStatus) {
    if (!taskId) {
      return;
    }

    await updateTaskPageStatus(taskId, pageId, status);
  }

  async function handleUpdateCopy(patch: Partial<Task["copy"]>) {
    if (!taskId) {
      return;
    }

    await updateTaskCopy(taskId, patch);
  }

  async function handleRerunPage(pageId: string) {
    if (!taskId) {
      return;
    }

    await rerunTaskPageRecord(taskId, pageId);
  }

  async function handleGenerate() {
    if (!taskId) {
      return;
    }

    setBusyAction("generate");

    try {
      await generateTaskRecord(taskId);
      setTab("pages");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleExportPdf() {
    if (!taskId) {
      return;
    }

    setBusyAction("export-pdf");

    try {
      await exportTaskPdfRecord(taskId);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleExportZip() {
    if (!taskId) {
      return;
    }

    setBusyAction("export-zip");

    try {
      await exportTaskZipRecord(taskId);
    } finally {
      setBusyAction(null);
    }
  }

  if (!task) {
    return (
      <main className="page-shell page-shell--detail">
        <EmptyState
          title="没有找到这个任务"
          description="请回到首页重新选择任务，或确认任务链接是否正确。"
        />
      </main>
    );
  }

  return (
    <main className="page-shell page-shell--detail">
      <TaskSummaryCard
        task={task}
        onGenerate={handleGenerate}
        generating={busyAction === "generate"}
      />
      <TaskTabs tab={tab} onChange={setTab} />
      {tab === "pages" ? (
        <PageLibraryPanel
          task={task}
          onUpdateStatus={handleUpdatePageStatus}
          onRerunPage={handleRerunPage}
          onGenerate={handleGenerate}
          generating={busyAction === "generate"}
        />
      ) : null}
      {tab === "cover" ? <CoverPreviewPanel /> : null}
      {tab === "copy" ? <ProductCopyPanel task={task} onUpdateCopy={handleUpdateCopy} /> : null}
      {tab === "export" ? (
        <ExportBundlePanel
          task={task}
          onExportPdf={handleExportPdf}
          onExportZip={handleExportZip}
        />
      ) : null}
    </main>
  );
}
