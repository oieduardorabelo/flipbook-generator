import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FileText,
  Folder,
  FolderOpen,
  Loader2,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Type,
  X
} from "lucide-react";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import ini from "highlight.js/lib/languages/ini";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CSSProperties,
  Dispatch,
  FormEvent,
  ReactNode,
  SetStateAction
} from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type {
  FileResponse,
  MarkdownDirectory,
  MarkdownFile,
  MarkdownNode,
  ScanResponse
} from "./types";

const defaultPath =
  "/Users/oieduardorabelo/Desktop/flipbook/databricks-certified-generative-ai-engineer-associate";
const defaultFontSize = 18;
const completedStorageKey = "mdviewer:completedFiles";
const highlightsStorageKey = "mdviewer:highlights";
const lastPathStorageKey = "mdviewer:lastPath";
const fontSizeStorageKey = "mdviewer:fontSize";

registerLanguages();

const markdownComponents: Components = {
  code({ className, children }) {
    return (
      <CodeRenderer className={className}>
        {children}
      </CodeRenderer>
    );
  },
  pre({ children }) {
    return <>{children}</>;
  }
};

type HighlightScope = "document" | "folder";

type SavedHighlight = {
  id: string;
  text: string;
  scope: HighlightScope;
  filePath: string;
  fileName: string;
  folderPath: string;
  createdAt: string;
};

type AppState = {
  lastPath: string;
  fontSize: number;
  completedFiles: string[];
  highlights: SavedHighlight[];
};

type HighlightDraft = {
  text: string;
  x: number;
  y: number;
};

export default function App() {
  const [pathInput, setPathInput] = useState(defaultPath);
  const [scan, setScan] = useState<ScanResponse | null>(null);
  const [selectedFile, setSelectedFile] = useState<MarkdownFile | null>(null);
  const [file, setFile] = useState<FileResponse | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [stateHydrated, setStateHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>("Loading state...");
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [fontSize, setFontSize] = useState(defaultFontSize);
  const [completedPaths, setCompletedPaths] = useState<Set<string>>(new Set());
  const [highlights, setHighlights] = useState<SavedHighlight[]>([]);
  const [highlightDraft, setHighlightDraft] = useState<HighlightDraft | null>(null);
  const documentRef = useRef<HTMLElement | null>(null);
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const toastTimerRef = useRef<number | null>(null);

  const filteredRoot = useMemo(() => {
    if (!scan) return null;
    return filterTree(scan.root, filter);
  }, [scan, filter]);

  const selectedIndex = useMemo(() => {
    if (!scan || !selectedFile) return -1;
    return scan.files.findIndex((candidate) => candidate.path === selectedFile.path);
  }, [scan, selectedFile]);

  const completedCount = useMemo(() => {
    if (!scan) return 0;
    return scan.files.filter((candidate) => completedPaths.has(candidate.path)).length;
  }, [completedPaths, scan]);

  const selectedCompleted = selectedFile
    ? completedPaths.has(selectedFile.path)
    : false;

  const documentHighlights = useMemo(() => {
    if (!selectedFile) return [];

    return highlights.filter((highlight) => highlight.filePath === selectedFile.path);
  }, [highlights, selectedFile]);

  const highlightCountsByPath = useMemo(() => {
    const counts = new Map<string, number>();

    for (const highlight of highlights) {
      counts.set(highlight.filePath, (counts.get(highlight.filePath) ?? 0) + 1);
    }

    return counts;
  }, [highlights]);

  useEffect(() => {
    let cancelled = false;

    async function loadState() {
      try {
        const state = await syncStateFromServer(true);

        if (cancelled) return;

        applyAppState(state);
        setStateHydrated(true);
        flashToast("State loaded");
      } catch (nextError) {
        if (!cancelled) {
          setError(describeError(nextError));
          setStateHydrated(true);
          flashToast("State load failed");
        }
      }
    }

    void loadState();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handleFocus() {
      void saveQueueRef.current
        .then(() => syncStateFromServer())
        .then(applyAppState)
        .catch((nextError) => {
          setError(describeError(nextError));
        });
    }

    window.addEventListener("focus", handleFocus);

    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  useEffect(() => {
    if (!selectedFile) return;

    let cancelled = false;
    const fileToLoad = selectedFile;

    async function loadFile() {
      setIsReading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/file?path=${encodeURIComponent(fileToLoad.path)}`
        );
        const data = await readJson<FileResponse>(response);

        if (!cancelled) {
          setFile(data);
          setHighlightDraft(null);
          documentRef.current?.scrollTo({ top: 0 });
        }
      } catch (nextError) {
        if (!cancelled) {
          setError(describeError(nextError));
          setFile(null);
        }
      } finally {
        if (!cancelled) {
          setIsReading(false);
        }
      }
    }

    void loadFile();

    return () => {
      cancelled = true;
    };
  }, [selectedFile]);

  useEffect(() => {
    const element = documentRef.current;
    if (!element || isReading || !file) return;

    const frame = requestAnimationFrame(() => {
      renderDocumentHighlights(documentHighlights.map((highlight) => highlight.text));
    });

    return () => cancelAnimationFrame(frame);
  }, [documentHighlights, file, isReading]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void selectRelative(-1);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        void selectRelative(1);
      }

      if (event.key.toLowerCase() === "d" && !event.repeat) {
        event.preventDefault();
        void toggleCompleted();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scan, selectedIndex]);

  async function scanPath(event?: FormEvent) {
    event?.preventDefault();

    if (!stateHydrated) return;

    setIsScanning(true);
    setError(null);
    setFile(null);
    setSelectedFile(null);

    try {
      const state = await syncStateFromServer();
      applyAppStatePreservingPath(state);

      const response = await fetch(`/api/scan?path=${encodeURIComponent(pathInput)}`);
      const data = await readJson<ScanResponse>(response);

      setScan(data);
      setExpanded(new Set(collectDirectoryPaths(data.root)));
      await saveState({ lastPath: pathInput }, "Saving folder...");

      if (data.files[0]) {
        setSelectedFile(data.files[0]);
      }
    } catch (nextError) {
      setScan(null);
      setError(describeError(nextError));
    } finally {
      setIsScanning(false);
    }
  }

  async function selectRelative(offset: number) {
    if (!scan || selectedIndex < 0) return;

    const nextFile = scan.files[selectedIndex + offset];

    if (nextFile) {
      if (offset > 0 && selectedFile && isDocumentScrolledToEnd(documentRef.current)) {
        await setFileCompleted(selectedFile.path, true);
      }

      setSelectedFile(nextFile);
    }
  }

  async function updateFontSize(nextSize: number) {
    const clampedSize = clampFontSize(nextSize);
    setFontSize(clampedSize);
    await saveState({ fontSize: clampedSize });
  }

  async function toggleCompleted() {
    if (!selectedFile) return;

    const next = persistCompletedPath(
      completedPaths,
      selectedFile.path,
      !completedPaths.has(selectedFile.path)
    );

    setCompletedPaths(next);
    await saveState({ completedFiles: [...next] });
  }

  async function setFileCompleted(filePath: string, completed: boolean) {
    const next = persistCompletedPath(completedPaths, filePath, completed);

    setCompletedPaths(next);
    await saveState({ completedFiles: [...next] });
  }

  function handleDocumentMouseUp() {
    window.setTimeout(() => {
      const selection = window.getSelection();
      const element = documentRef.current;

      if (!selection || selection.isCollapsed || !element || !selectedFile || !scan) {
        setHighlightDraft(null);
        return;
      }

      const range = selection.getRangeAt(0);

      if (!element.contains(range.commonAncestorContainer)) {
        setHighlightDraft(null);
        return;
      }

      const text = cleanSelectedText(selection.toString());

      if (text.length < 2) {
        setHighlightDraft(null);
        return;
      }

      const rect = range.getBoundingClientRect();

      setHighlightDraft({
        text,
        x: Math.min(window.innerWidth - 260, Math.max(12, rect.left + rect.width / 2 - 130)),
        y: Math.max(12, rect.top - 56)
      });
    });
  }

  async function saveHighlight() {
    if (!highlightDraft || !selectedFile || !scan) return;

    const highlightText = highlightDraft.text;
    const nextHighlight: SavedHighlight = {
      id: createId(),
      text: highlightText,
      scope: "document",
      filePath: selectedFile.path,
      fileName: selectedFile.name,
      folderPath: scan.root.path,
      createdAt: new Date().toISOString()
    };

    const duplicate = highlights.some((highlight) => {
      return (
        highlight.filePath === selectedFile.path &&
        highlight.text === nextHighlight.text
      );
    });
    const next = duplicate ? highlights : persistHighlights([...highlights, nextHighlight]);

    setHighlights(next);
    await saveState({ highlights: next });

    setHighlightDraft(null);
    window.getSelection()?.removeAllRanges();
    requestAnimationFrame(() => {
      renderDocumentHighlights([
        ...documentHighlights.map((highlight) => highlight.text),
        highlightText
      ]);
    });
  }

  function renderDocumentHighlights(texts: string[]) {
    const element = documentRef.current;
    if (!element) return;

    clearRenderedHighlights(element);
    applyRenderedHighlights(element, texts);
  }

  async function removeHighlight(id: string) {
    const next = persistHighlights(highlights.filter((highlight) => highlight.id !== id));

    setHighlights(next);
    await saveState({ highlights: next });
  }

  async function saveState(overrides: Partial<AppState>, message = "Saving...") {
    setToast(message);

    const task = saveQueueRef.current.then(() => mergeWriteAppState(overrides));
    saveQueueRef.current = task.catch(() => undefined);

    try {
      const state = await task;
      applyAppStatePreservingPath(state);
      flashToast("Saved");
      return state;
    } catch (nextError) {
      flashToast("Save failed");
      setError(describeError(nextError));
      return buildAppState(overrides);
    }
  }

  function applyAppState(state: AppState) {
    setPathInput(state.lastPath);
    setFontSize(clampFontSize(state.fontSize));
    setCompletedPaths(new Set(state.completedFiles));
    setHighlights(state.highlights);
  }

  function applyAppStatePreservingPath(state: AppState) {
    setFontSize(clampFontSize(state.fontSize));
    setCompletedPaths(new Set(state.completedFiles));
    setHighlights(state.highlights);
  }

  function setToast(message: string) {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }

    setToastMessage(message);
  }

  function flashToast(message: string) {
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 900);
  }

  return (
    <main className={sidebarOpen ? "app-shell" : "app-shell app-shell--collapsed"}>
      {toastMessage ? <div className="toast">{toastMessage}</div> : null}
      <aside className="sidebar" aria-label="Markdown file tree">
        <form className="path-form" onSubmit={scanPath}>
          <label htmlFor="path">Folder</label>
          <div className="path-row">
            <input
              id="path"
              value={pathInput}
              spellCheck={false}
              onChange={(event) => setPathInput(event.target.value)}
              placeholder="/absolute/path/to/markdown"
            />
            <button disabled={!stateHydrated || isScanning} type="submit">
              {!stateHydrated || isScanning ? (
                <Loader2 className="spin" size={18} />
              ) : (
                "Read"
              )}
            </button>
          </div>
        </form>

        <div className="tree-tools">
          <div className="filter">
            <Search size={16} aria-hidden="true" />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter files"
            />
            {filter ? (
              <button
                aria-label="Clear filter"
                className="icon-button"
                onClick={() => setFilter("")}
                type="button"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>
          <div className="counts">
            {scan
              ? `${completedCount}/${scan.files.length} complete`
              : "No folder loaded"}
          </div>
        </div>

        <div className="tree">
          {filteredRoot ? (
            <>
              {documentHighlights.length ? (
                <details className="sidebar-highlights" open>
                  <summary>
                    <Sparkles size={15} />
                    Highlights
                    <small>{documentHighlights.length}</small>
                  </summary>
                  <ul>
                    {documentHighlights.map((highlight) => (
                      <li key={highlight.id}>
                        <div className="sidebar-highlight-copy">
                          <span>{highlight.text}</span>
                          <small>{highlight.fileName}</small>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove highlight"
                          onClick={() => removeHighlight(highlight.id)}
                        >
                          <X size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              <TreeNodeView
                node={filteredRoot}
                depth={0}
                expanded={expanded}
                selectedPath={selectedFile?.path}
                completedPaths={completedPaths}
                highlightCountsByPath={highlightCountsByPath}
                onToggle={(path) => toggleExpanded(path, setExpanded)}
                onSelect={setSelectedFile}
              />
            </>
          ) : (
            <div className="empty-tree">Paste a folder path to begin.</div>
          )}
        </div>
      </aside>

      <section className="reader">
        <header className="reader-header">
          <button
            className="icon-button panel-toggle"
            type="button"
            aria-label={sidebarOpen ? "Hide file tree" : "Show file tree"}
            onClick={() => setSidebarOpen((value) => !value)}
          >
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>

          <div className="reader-title">
            <span>{file?.name ?? "Markdown Reader"}</span>
            <small>{selectedFile?.relativePath ?? "Choose a folder and file"}</small>
          </div>

          <div className="reading-controls" aria-label="Reading controls">
            <Type size={17} aria-hidden="true" />
            <button
              className="icon-button"
              type="button"
              title="Decrease font size"
              aria-label="Decrease font size"
              onClick={() => updateFontSize(fontSize - 1)}
              disabled={fontSize <= 14}
            >
              <Minus size={16} />
            </button>
            <input
              className="font-range"
              aria-label="Font size"
              type="range"
              min="14"
              max="48"
              value={fontSize}
              onChange={(event) => updateFontSize(Number(event.target.value))}
            />
            <span>{fontSize}px</span>
            <button
              className="icon-button"
              type="button"
              title="Increase font size"
              aria-label="Increase font size"
              onClick={() => updateFontSize(fontSize + 1)}
              disabled={fontSize >= 48}
            >
              <Plus size={16} />
            </button>
            <button
              className="icon-button"
              type="button"
              title="Reset font size"
              aria-label="Reset font size"
              onClick={() => updateFontSize(18)}
            >
              <RotateCcw size={15} />
            </button>
          </div>

          <button
            className={
              selectedCompleted
                ? "completion-toggle completion-toggle--done"
                : "completion-toggle"
            }
            type="button"
            title="Mark done (D)"
            aria-pressed={selectedCompleted}
            disabled={!selectedFile}
            onClick={toggleCompleted}
          >
            {selectedCompleted ? <CheckCircle2 size={17} /> : <Circle size={17} />}
            {selectedCompleted ? "Done" : "Mark done"}
          </button>

          <nav className="reader-nav" aria-label="File navigation">
            <button
              type="button"
              disabled={selectedIndex <= 0}
              onClick={() => selectRelative(-1)}
            >
              Prev
            </button>
            <span>
              {selectedIndex >= 0 && scan
                ? `${selectedIndex + 1} / ${scan.files.length}`
                : "0 / 0"}
            </span>
            <button
              type="button"
              disabled={!scan || selectedIndex < 0 || selectedIndex >= scan.files.length - 1}
              onClick={() => selectRelative(1)}
            >
              Next
            </button>
          </nav>
        </header>

        {highlightDraft ? (
          <div
            className="highlight-popover"
            style={{ left: highlightDraft.x, top: highlightDraft.y }}
            onMouseDown={(event) => event.preventDefault()}
          >
            <span>Save highlight</span>
            <button type="button" onClick={saveHighlight}>
              Doc
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Dismiss highlight"
              onClick={() => setHighlightDraft(null)}
            >
              <X size={15} />
            </button>
          </div>
        ) : null}

        {error ? <div className="notice notice--error">{error}</div> : null}

        {scan?.warnings.length ? (
          <details className="notice">
            <summary>{scan.warnings.length} skipped paths</summary>
            <ul>
              {scan.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </details>
        ) : null}

        <article
          ref={documentRef}
          className="document"
          onMouseUp={handleDocumentMouseUp}
          style={{ "--reader-font-size": `${fontSize}px` } as CSSProperties}
        >
          {isReading ? (
            <div className="loading">
              <Loader2 className="spin" size={22} />
              Loading file
            </div>
          ) : file ? (
            <ReactMarkdown components={markdownComponents} remarkPlugins={[remarkGfm]}>
              {file.content}
            </ReactMarkdown>
          ) : scan ? (
            <div className="empty-document">No markdown selected.</div>
          ) : (
            <div className="empty-document">Your markdown will render here.</div>
          )}
        </article>
      </section>
    </main>
  );
}

function CodeRenderer({
  className,
  children
}: {
  className?: string;
  children?: ReactNode;
}) {
  const rawCode = String(children ?? "").replace(/\n$/, "");
  const language = getLanguage(className);
  const isBlock = Boolean(language) || rawCode.includes("\n");

  if (!isBlock) {
    return <code>{children}</code>;
  }

  const highlighted = highlightCode(rawCode, language);

  return (
    <figure className="code-block">
      <figcaption>
        <span>{language ?? "text"}</span>
      </figcaption>
      <pre>
        <code
          className={language ? `language-${language} hljs` : "hljs"}
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </pre>
    </figure>
  );
}

function TreeNodeView({
  node,
  depth,
  expanded,
  selectedPath,
  completedPaths,
  highlightCountsByPath,
  onToggle,
  onSelect
}: {
  node: MarkdownNode;
  depth: number;
  expanded: Set<string>;
  selectedPath?: string;
  completedPaths: Set<string>;
  highlightCountsByPath: Map<string, number>;
  onToggle: (path: string) => void;
  onSelect: (file: MarkdownFile) => void;
}) {
  const isDirectory = node.type === "directory";
  const isOpen = isDirectory && expanded.has(node.path);
  const isSelected = node.type === "file" && node.path === selectedPath;
  const isCompleted = node.type === "file" && completedPaths.has(node.path);
  const highlightCount = node.type === "file" ? highlightCountsByPath.get(node.path) ?? 0 : 0;

  if (!isDirectory) {
    return (
      <button
        className={isSelected ? "tree-item tree-item--selected" : "tree-item"}
        style={{ "--depth": depth } as CSSProperties}
        type="button"
        onClick={() => onSelect(node)}
      >
        <FileText size={16} aria-hidden="true" />
        <span>{node.name}</span>
        <span className="tree-badges">
          {highlightCount ? (
            <span className="tree-highlight-count" aria-label={`${highlightCount} highlights`}>
              <Sparkles size={13} />
              <small>{highlightCount}</small>
            </span>
          ) : null}
          {isCompleted ? (
            <CheckCircle2 className="tree-status" size={15} aria-label="Complete" />
          ) : null}
        </span>
      </button>
    );
  }

  return (
    <div>
      <button
        className="tree-item tree-item--directory"
        style={{ "--depth": depth } as CSSProperties}
        type="button"
        onClick={() => onToggle(node.path)}
      >
        {isOpen ? (
          <ChevronDown size={16} aria-hidden="true" />
        ) : (
          <ChevronRight size={16} aria-hidden="true" />
        )}
        {isOpen ? (
          <FolderOpen size={16} aria-hidden="true" />
        ) : (
          <Folder size={16} aria-hidden="true" />
        )}
        <span>{node.name || "Root"}</span>
        <small>{node.fileCount}</small>
      </button>
      {isOpen
        ? node.children.map((child) => (
            <TreeNodeView
              key={child.path}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              selectedPath={selectedPath}
              completedPaths={completedPaths}
              highlightCountsByPath={highlightCountsByPath}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))
        : null}
    </div>
  );
}

function toggleExpanded(
  path: string,
  setExpanded: Dispatch<SetStateAction<Set<string>>>
) {
  setExpanded((current) => {
    const next = new Set(current);

    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
    }

    return next;
  });
}

function collectDirectoryPaths(directory: MarkdownDirectory): string[] {
  return [
    directory.path,
    ...directory.children.flatMap((child) =>
      child.type === "directory" ? collectDirectoryPaths(child) : []
    )
  ];
}

function filterTree(
  directory: MarkdownDirectory,
  rawFilter: string
): MarkdownDirectory | null {
  const query = rawFilter.trim().toLowerCase();

  if (!query) {
    return directory;
  }

  const children: MarkdownNode[] = directory.children
    .map<MarkdownNode | null>((child) => {
      if (child.type === "file") {
        return child.relativePath.toLowerCase().includes(query) ? child : null;
      }

      return filterTree(child, query);
    })
    .filter((child): child is MarkdownNode => Boolean(child));

  const directMatch = directory.relativePath.toLowerCase().includes(query);

  if (!directMatch && children.length === 0) {
    return null;
  }

  return {
    ...directory,
    children,
    fileCount: children.reduce(
      (total: number, child: MarkdownNode) =>
        total + (child.type === "file" ? 1 : child.fileCount),
      0
    )
  };
}

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.statusMessage ?? data.message ?? `Request failed: ${response.status}`
    );
  }

  return data as T;
}

function describeError(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

function clampFontSize(value: number) {
  return Math.min(48, Math.max(14, Math.round(value)));
}

async function fetchAppState(): Promise<AppState> {
  const response = await fetch("/api/state");
  return buildAppState(await readJson<AppState>(response));
}

async function writeAppState(state: AppState) {
  const response = await fetch("/api/state", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildAppState(state))
  });

  return buildAppState(await readJson<AppState>(response));
}

async function mergeWriteAppState(overrides: Partial<AppState>) {
  const serverState = await fetchAppState();
  return writeAppState(buildAppState({ ...serverState, ...overrides }));
}

async function syncStateFromServer(migrateLocal = false) {
  const serverState = await fetchAppState();

  if (!migrateLocal) {
    return serverState;
  }

  const migrated = mergeLocalState(serverState);

  if (migrated.changed) {
    await writeAppState(migrated.state);
    clearLocalState();
  }

  return migrated.state;
}

function buildAppState(state: Partial<AppState>): AppState {
  return {
    lastPath:
      typeof state.lastPath === "string" && state.lastPath.trim()
        ? state.lastPath
        : defaultPath,
    fontSize: clampFontSize(Number(state.fontSize) || defaultFontSize),
    completedFiles: uniqueStrings(state.completedFiles),
    highlights: normalizeHighlights(state.highlights)
  };
}

function mergeLocalState(serverState: AppState) {
  const localState = readLocalState();
  const state = buildAppState({
    ...serverState,
    ...localState,
    completedFiles: [
      ...serverState.completedFiles,
      ...(localState.completedFiles ?? [])
    ],
    highlights: [...serverState.highlights, ...(localState.highlights ?? [])]
  });

  return {
    changed: localState.changed,
    state
  };
}

function readLocalState(): Partial<AppState> & { changed: boolean } {
  const lastPath = localStorage.getItem(lastPathStorageKey) ?? undefined;
  const rawFontSize = localStorage.getItem(fontSizeStorageKey);
  const fontSize = rawFontSize ? clampFontSize(Number(rawFontSize)) : undefined;
  const completedFiles = readLocalCompletedPaths();
  const highlights = readLocalHighlights();

  return {
    changed:
      Boolean(lastPath) ||
      Boolean(rawFontSize) ||
      completedFiles.length > 0 ||
      highlights.length > 0,
    lastPath,
    fontSize,
    completedFiles,
    highlights
  };
}

function readLocalCompletedPaths() {
  try {
    const parsed = JSON.parse(localStorage.getItem(completedStorageKey) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

function readLocalHighlights(): SavedHighlight[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(highlightsStorageKey) ?? "[]");
    return normalizeHighlights(parsed);
  } catch {
    return [];
  }
}

function normalizeHighlights(value: unknown): SavedHighlight[] {
  if (!Array.isArray(value)) return [];

  const byPathAndText = new Map<string, SavedHighlight>();

  for (const highlight of value) {
    if (!isRecord(highlight)) continue;

    const text = typeof highlight.text === "string" ? highlight.text.trim() : "";
    const filePath = typeof highlight.filePath === "string" ? highlight.filePath : "";

    if (!text || !filePath) continue;

    const migrated: SavedHighlight = {
      id: typeof highlight.id === "string" ? highlight.id : createId(),
      text,
      scope: "document",
      filePath,
      fileName:
        typeof highlight.fileName === "string"
          ? highlight.fileName
          : filePath.split("/").at(-1) ?? "markdown",
      folderPath: typeof highlight.folderPath === "string" ? highlight.folderPath : "",
      createdAt:
        typeof highlight.createdAt === "string"
          ? highlight.createdAt
          : new Date().toISOString()
    };

    byPathAndText.set(`${migrated.filePath}\n${migrated.text}`, migrated);
  }

  return [...byPathAndText.values()];
}

function clearLocalState() {
  localStorage.removeItem(lastPathStorageKey);
  localStorage.removeItem(fontSizeStorageKey);
  localStorage.removeItem(completedStorageKey);
  localStorage.removeItem(highlightsStorageKey);
}

function uniqueStrings(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === "string"))]
    : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function persistHighlights(highlights: SavedHighlight[]) {
  return normalizeHighlights(highlights);
}

function persistCompletedPath(
  current: Set<string>,
  filePath: string,
  completed: boolean
) {
  const next = new Set(current);

  if (completed) {
    next.add(filePath);
  } else {
    next.delete(filePath);
  }

  return next;
}

function isDocumentScrolledToEnd(element: HTMLElement | null) {
  if (!element) return false;
  return element.scrollTop + element.clientHeight >= element.scrollHeight - 8;
}

function cleanSelectedText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function createId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clearRenderedHighlights(root: HTMLElement) {
  root.querySelectorAll("mark.reader-highlight").forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;

    mark.replaceWith(document.createTextNode(mark.textContent ?? ""));
    parent.normalize();
  });
}

function applyRenderedHighlights(root: HTMLElement, texts: string[]) {
  const uniqueTexts = [...new Set(texts.map(cleanSelectedText))]
    .filter((text) => text.length > 1)
    .sort((left, right) => right.length - left.length);

  for (const text of uniqueTexts) {
    markText(root, text);
  }
}

function markText(root: HTMLElement, text: string) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.textContent?.trim()) return NodeFilter.FILTER_REJECT;

      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;

      if (parent.closest("mark.reader-highlight, pre, code, button")) {
        return NodeFilter.FILTER_REJECT;
      }

      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes: Array<{ node: Text; start: number; end: number; order: number }> = [];
  let fullText = "";

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const start = fullText.length;

    fullText += node.data;
    nodes.push({ node, start, end: fullText.length, order: nodes.length });
  }

  const ranges = findNormalizedRanges(fullText, text);
  const segments: Array<{ node: Text; start: number; end: number; order: number }> = [];

  for (const range of ranges) {
    for (const entry of nodes) {
      const start = Math.max(range.start, entry.start);
      const end = Math.min(range.end, entry.end);

      if (start < end) {
        segments.push({
          node: entry.node,
          start: start - entry.start,
          end: end - entry.start,
          order: entry.order
        });
      }
    }
  }

  segments
    .sort((left, right) => right.order - left.order || right.start - left.start)
    .forEach((segment) => wrapTextSegment(segment.node, segment.start, segment.end));
}

function findNormalizedRanges(fullText: string, text: string) {
  const needle = cleanSelectedText(text).toLowerCase();
  const normalized = normalizeWithMap(fullText);
  const ranges: Array<{ start: number; end: number }> = [];
  let index = normalized.text.toLowerCase().indexOf(needle);

  while (index !== -1) {
    const endIndex = index + needle.length - 1;
    ranges.push({
      start: normalized.map[index],
      end: normalized.map[endIndex] + 1
    });

    index = normalized.text.toLowerCase().indexOf(needle, index + needle.length);
  }

  return ranges;
}

function normalizeWithMap(text: string) {
  let normalized = "";
  const map: number[] = [];
  let lastWasSpace = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const isSpace = /\s/.test(character);

    if (isSpace) {
      if (!lastWasSpace) {
        normalized += " ";
        map.push(index);
        lastWasSpace = true;
      }

      continue;
    }

    normalized += character;
    map.push(index);
    lastWasSpace = false;
  }

  return { text: normalized, map };
}

function wrapTextSegment(node: Text, start: number, end: number) {
  if (start >= end || !node.parentNode) return;

  const match = start > 0 ? node.splitText(start) : node;
  match.splitText(end - start);

  const mark = document.createElement("mark");

  mark.className = "reader-highlight";
  match.replaceWith(mark);
  mark.append(match);
}

function registerLanguages() {
  hljs.registerLanguage("bash", bash);
  hljs.registerLanguage("css", css);
  hljs.registerLanguage("ini", ini);
  hljs.registerLanguage("javascript", javascript);
  hljs.registerLanguage("json", json);
  hljs.registerLanguage("markdown", markdown);
  hljs.registerLanguage("python", python);
  hljs.registerLanguage("shell", shell);
  hljs.registerLanguage("sql", sql);
  hljs.registerLanguage("typescript", typescript);
  hljs.registerLanguage("xml", xml);
  hljs.registerLanguage("yaml", yaml);
  hljs.registerAliases(["js", "jsx"], { languageName: "javascript" });
  hljs.registerAliases(["ts", "tsx"], { languageName: "typescript" });
  hljs.registerAliases(["sh", "zsh"], { languageName: "bash" });
  hljs.registerAliases(["html", "svg"], { languageName: "xml" });
  hljs.registerAliases(["yml"], { languageName: "yaml" });
  hljs.registerAliases(["toml"], { languageName: "ini" });
}

function getLanguage(className?: string) {
  const match = /language-([\w-]+)/.exec(className ?? "");
  const language = match?.[1]?.toLowerCase();

  if (!language) return undefined;
  return hljs.getLanguage(language) ? language : undefined;
}

function highlightCode(code: string, language?: string) {
  if (language) {
    return hljs.highlight(code, { language, ignoreIllegals: true }).value;
  }

  return hljs.highlightAuto(code).value;
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}
