export interface Page {
  id: string;
  kind: "cover" | "chapter";
  index: number;
  prompt: string;
  status: "pending" | "running" | "done" | "error";
  imageFile?: string;
  error?: string;
  /** Live status message attached server-side from the codex event stream. */
  progress?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  systemPrompt: string;
  createdAt: number;
  updatedAt: number;
  pages: Page[];
}
