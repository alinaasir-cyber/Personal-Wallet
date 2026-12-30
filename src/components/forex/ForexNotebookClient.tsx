"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CalendarDays,
  Eraser,
  Italic,
  List,
  ListOrdered,
  NotebookPen,
  Pin,
  Plus,
  Quote,
  Save,
  Strikethrough,
  Trash2,
  Underline,
} from "lucide-react";
import {
  deleteForexNoteAction,
  toggleForexNotePinAction,
  upsertForexNoteAction,
} from "@/actions/forex/notebook";
import { FOREX_NOTE_COLORS } from "@/lib/forex-defaults";
import { formatDateShort } from "@/lib/format";

export interface SerializedForexNote {
  id: string;
  title: string;
  contentHtml: string;
  color: "green" | "teal" | "blue" | "red" | "purple" | "yellow";
  pinned: boolean;
  updatedAt: string;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function ForexNotebookClient({
  notes,
  sessionDateLabel,
}: {
  notes: SerializedForexNote[];
  sessionDateLabel: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    notes[0]?.id ?? null
  );
  const activeNote = notes.find((n) => n.id === selectedId) ?? notes[0] ?? null;

  const [title, setTitle] = useState(activeNote?.title ?? "New Note");
  const [color, setColor] = useState<SerializedForexNote["color"]>(
    activeNote?.color ?? "teal"
  );
  const editorRef = useRef<HTMLDivElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!activeNote) return;
    if (editorRef.current) {
      editorRef.current.innerHTML = activeNote.contentHtml || "";
    }
  }, [activeNote]);

  const selectNote = (note: SerializedForexNote) => {
    setSelectedId(note.id);
    setTitle(note.title);
    setColor(note.color);
  };

  const handleNewNote = () => {
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await upsertForexNoteAction({
        title: "New Note",
        contentHtml: "",
        color: "teal",
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSelectedId(res.data.id);
      setTitle("New Note");
      setColor("teal");
      setStatusMsg("New note created.");
    });
  };

  const handleSave = () => {
    if (!activeNote) return;
    setError(null);
    setStatusMsg(null);
    const html = editorRef.current?.innerHTML ?? "";
    startTransition(async () => {
      const res = await upsertForexNoteAction({
        id: activeNote.id,
        title: title.trim() || "Untitled Note",
        contentHtml: html,
        color,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setStatusMsg("Note saved.");
    });
  };

  const handlePin = () => {
    if (!activeNote) return;
    startTransition(async () => {
      await toggleForexNotePinAction(activeNote.id);
    });
  };

  const handleDelete = () => {
    if (!activeNote) return;
    startTransition(async () => {
      const res = await deleteForexNoteAction(activeNote.id);
      if (res.ok) {
        const remaining = notes.filter((n) => n.id !== activeNote.id);
        const nextNote = remaining[0] ?? null;
        setSelectedId(nextNote?.id ?? null);
        setTitle(nextNote?.title ?? "New Note");
        setColor(nextNote?.color ?? "teal");
        setStatusMsg("Note deleted.");
      }
    });
  };

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
  };

  const colorHex = (c: string) =>
    FOREX_NOTE_COLORS.find((x) => x.id === c)?.hex ?? "#14b8a6";

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-gradient-to-r from-emerald-50/70 via-white to-emerald-50/70 px-4 py-3.5 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 sm:px-5">
        <div>
          <h1 className="pf-text-page font-bold tracking-tight !font-sans !text-[16px] !font-extrabold !leading-[26px] text-[var(--foreground)]">
            Trader Notebook
          </h1>
          <p className="!font-sans !text-[13px] !font-normal !leading-[21px] text-[var(--muted)]">
            Keep market notes, model ideas, and setup snapshots organized.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <CalendarDays className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <div>
            <p className="!font-sans !text-[11px] !font-extrabold !leading-[17px] tracking-[0.87px] text-slate-600 dark:text-slate-300/85">
              Session date
            </p>
            <p className="!font-sans !text-[13px] !font-bold !leading-[22px] text-[var(--foreground)]">
              {sessionDateLabel}
            </p>
          </div>
        </div>
      </header>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={isPending}
          onClick={handleNewNote}
          className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>New Note</span>
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      ) : null}

      {notes.length === 0 ? (
        <div className="pf-card pf-card-hover rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <NotebookPen className="mx-auto h-10 w-10 text-[var(--muted)]" />
          <p className="text-sm font-bold">No notes yet</p>
          <p className="text-xs text-[var(--muted)]">
            Create your first distraction-free trading note.
          </p>
          <button
            type="button"
            onClick={handleNewNote}
            className="pf-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
          >
            + New Note
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Pane: NOTES List */}
          <aside className="pf-card lg:col-span-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              NOTES
            </p>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {notes.map((n) => {
                const selected = n.id === activeNote?.id;
                const snippet = stripTags(n.contentHtml);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => selectNote(n)}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? "border-emerald-500/50 bg-emerald-500/8 shadow-xs"
                        : "border-[var(--border)] bg-[var(--surface-muted)]/35 hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: colorHex(n.color) }}
                        />
                        <span className="truncate text-sm font-semibold">
                          {n.title}
                        </span>
                      </span>
                      {n.pinned ? (
                        <Pin className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      ) : null}
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--muted)]">
                      {snippet || "Empty note…"}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      {formatDateShort(n.updatedAt)}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Rich-Text Editor */}
          {activeNote ? (
            <section className="pf-card lg:col-span-8 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  aria-label="Note title"
                  placeholder="Note title…"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-1 min-w-44 bg-transparent text-xl font-bold focus:outline-none border-b border-transparent focus:border-[var(--border)] pb-1"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePin}
                    aria-pressed={activeNote.pinned}
                    aria-label={activeNote.pinned ? "Unpin note" : "Pin note"}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                      activeNote.pinned
                        ? "border-amber-500/40 bg-amber-500/12 text-amber-600"
                        : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete note"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleSave}
                    className="pf-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </div>

              {/* 6 Color Label Dots + Date */}
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Note color label">
                  {FOREX_NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={color === c.id}
                      aria-label={c.label}
                      onClick={() => setColor(c.id)}
                      className={`h-5 w-5 rounded-full transition-transform ${
                        color === c.id
                          ? "ring-2 ring-offset-2 ring-[var(--foreground)] scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <span>· {formatDateShort(activeNote.updatedAt)}</span>
              </div>

              {/* Rich-Text Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-1.5">
                <button
                  type="button"
                  onClick={() => exec("formatBlock", "H1")}
                  title="Heading 1"
                  className="rounded-lg px-2 py-1.5 text-xs font-bold hover:bg-[var(--surface)]"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() => exec("formatBlock", "H2")}
                  title="Heading 2"
                  className="rounded-lg px-2 py-1.5 text-xs font-bold hover:bg-[var(--surface)]"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => exec("formatBlock", "P")}
                  title="Normal text"
                  className="rounded-lg px-2 py-1.5 text-xs font-semibold hover:bg-[var(--surface)]"
                >
                  T
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border)]" />
                <button
                  type="button"
                  onClick={() => exec("bold")}
                  aria-label="Bold"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("italic")}
                  aria-label="Italic"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("underline")}
                  aria-label="Underline"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("strikeThrough")}
                  aria-label="Strikethrough"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Strikethrough className="h-3.5 w-3.5" />
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border)]" />
                <button
                  type="button"
                  onClick={() => exec("insertUnorderedList")}
                  aria-label="Bullet list"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("insertOrderedList")}
                  aria-label="Numbered list"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("formatBlock", "BLOCKQUOTE")}
                  aria-label="Quote"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border)]" />
                <button
                  type="button"
                  onClick={() => exec("justifyLeft")}
                  aria-label="Align left"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <AlignLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("justifyCenter")}
                  aria-label="Align center"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <AlignCenter className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("justifyRight")}
                  aria-label="Align right"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <AlignRight className="h-3.5 w-3.5" />
                </button>
                <span className="mx-1 h-4 w-px bg-[var(--border)]" />
                <button
                  type="button"
                  onClick={() => exec("foreColor", "#ef4444")}
                  aria-label="Red text color"
                  title="Text colour"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
                >
                  <span className="h-3.5 w-3.5 rounded-full bg-rose-500" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("hiliteColor", "#fef08a")}
                  aria-label="Highlight yellow"
                  title="Highlight"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
                >
                  <span className="h-3.5 w-3.5 rounded bg-yellow-300 border border-yellow-500/40" />
                </button>
                <button
                  type="button"
                  onClick={() => exec("removeFormat")}
                  aria-label="Clear formatting"
                  title="Clear formatting"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                >
                  <Eraser className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Editor Surface */}
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                aria-label="Note content"
                data-placeholder="Start writing your note…"
                className="min-h-80 flex-1 rounded-xl border border-[var(--border)] bg-[var(--background)]/40 p-4 text-sm leading-relaxed focus:outline-none [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
              />
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
