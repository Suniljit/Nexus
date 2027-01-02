import { toDay } from "@/core/dates";
import { toMarkdown } from "@/core/markdown";
import type { Data } from "@/core/model";

function download(text: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportBackup(json: string) {
  download(json, "application/json", `nexus-backup-${toDay(new Date())}.json`);
}

export function exportMarkdown(data: Data) {
  const name = `nexus-${toDay(new Date())}.md`;
  download(toMarkdown(data), "text/markdown", name);
}
