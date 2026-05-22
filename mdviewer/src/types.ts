export type MarkdownFile = {
  type: "file";
  name: string;
  path: string;
  relativePath: string;
  size: number;
  modifiedAt: string;
};

export type MarkdownDirectory = {
  type: "directory";
  name: string;
  path: string;
  relativePath: string;
  children: MarkdownNode[];
  fileCount: number;
};

export type MarkdownNode = MarkdownDirectory | MarkdownFile;

export type ScanResponse = {
  root: MarkdownDirectory;
  files: MarkdownFile[];
  warnings: string[];
};

export type FileResponse = {
  path: string;
  name: string;
  content: string;
  size: number;
  modifiedAt: string;
};
