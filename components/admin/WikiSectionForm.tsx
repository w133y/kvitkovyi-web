"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { getWikiUploadTarget, resetWikiSection, updateWikiSection } from "@/lib/actions/wiki";
import type { WikiSectionData } from "@/lib/wiki-sections";
import "@/components/wiki/sections/sections.css";

// What the page's script fills or handles; typing there would be lost.
const LOCKED = "[id], input";

function Tool({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    // Without preventDefault the button would take the selection from the text.
    <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

// Edits a built-in section in place, looking the way visitors see it.
export default function WikiSectionForm({
  section,
  onDone,
  onCancel,
}: {
  section: WikiSectionData;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(section.title);
  const [heading, setHeading] = useState(section.heading);
  const [hint, setHint] = useState(section.hint);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const body = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  // The picture that was clicked, or the caret to insert a new one at.
  const target = useRef<HTMLImageElement | Range | null>(null);

  // By hand, not through React: from here on the browser owns this HTML.
  useEffect(() => {
    const el = body.current!;
    el.innerHTML = section.html;
    el.querySelectorAll<HTMLElement>(LOCKED).forEach((x) => (x.contentEditable = "false"));
    el.querySelectorAll("details").forEach((d) => (d.open = true));
    document.execCommand("defaultParagraphSeparator", false, "p");
  }, [section]);

  function currentHtml(): string {
    const copy = body.current!.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[contenteditable]").forEach((x) => x.removeAttribute("contenteditable"));
    copy.querySelectorAll("details").forEach((d) => d.removeAttribute("open"));
    return copy.innerHTML;
  }

  function run(change: () => Promise<{ ok: true } | { error: string }>, then?: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await change();
        if ("error" in result) return setError(result.error);
        then?.();
      } catch (err) {
        console.error("wiki section edit failed", err);
        setError("Не вдалося зберегти — спробуйте ще раз. Ваші зміни лишилися тут.");
      }
    });
  }

  // execCommand is old but is the one way to edit with working undo and no editor library.
  const format = (command: string, value?: string) => document.execCommand(command, false, value);

  function insertLink() {
    const url = prompt("Адреса посилання", "https://");
    if (url && url !== "https://") format("createLink", url);
  }

  function pickImage(at: HTMLImageElement | null) {
    const selection = getSelection();
    const inside = selection?.rangeCount && body.current!.contains(selection.anchorNode);
    target.current = at ?? (inside ? selection.getRangeAt(0).cloneRange() : null);
    if (!target.current) return setError("Спочатку клацніть у тексті, куди вставити фото");
    file.current?.click();
  }

  function upload(photo: File) {
    run(async () => {
      const slot = await getWikiUploadTarget(photo.type);
      if ("error" in slot) return slot;
      const res = await fetch(slot.uploadUrl, { method: "PUT", headers: { "Content-Type": photo.type }, body: photo });
      if (!res.ok) return { error: "Не вдалося завантажити фото" };
      const at = target.current;
      if (at instanceof HTMLImageElement) {
        at.src = slot.publicUrl;
        // The old picture's size would squash the new one.
        at.removeAttribute("width");
        at.removeAttribute("height");
      } else if (at) {
        body.current!.focus();
        getSelection()!.removeAllRanges();
        getSelection()!.addRange(at);
        format("insertImage", slot.publicUrl);
      }
      return { ok: true };
    });
  }

  return (
    <div className="wiki-editor">
      <div className="admin-radio-row">
        <label className="admin-field" style={{ flex: 1 }}>
          Назва на пелюстці й у меню
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={24} />
        </label>
        <label className="admin-field" style={{ flex: 1 }}>
          Заголовок сторінки
          <input type="text" value={heading} onChange={(e) => setHeading(e.target.value)} maxLength={80} />
        </label>
        <label className="admin-field" style={{ flex: 1 }}>
          Підказка над квіткою
          <input type="text" value={hint} onChange={(e) => setHint(e.target.value)} maxLength={60} />
        </label>
      </div>
      <p className="admin-privileges-summary">
        Клацніть будь-де в тексті й пишіть. Клацніть на фото, щоб замінити його. Блоки з пунктиром сайт заповнює сам.
      </p>

      <div className="wiki-section-editor">
        <div className="wiki-editor-toolbar">
          <Tool label="Жирний" onClick={() => format("bold")}>
            <b>Ж</b>
          </Tool>
          <Tool label="Курсив" onClick={() => format("italic")}>
            <i>К</i>
          </Tool>
          <Tool label="Підзаголовок" onClick={() => format("formatBlock", "h3")}>
            H3
          </Tool>
          <Tool label="Звичайний текст" onClick={() => format("formatBlock", "p")}>
            ¶
          </Tool>
          <Tool label="Список" onClick={() => format("insertUnorderedList")}>
            <i className="fa-solid fa-list-ul"></i>
          </Tool>
          <Tool label="Нумерований список" onClick={() => format("insertOrderedList")}>
            <i className="fa-solid fa-list-ol"></i>
          </Tool>
          <Tool label="Посилання" onClick={insertLink}>
            <i className="fa-solid fa-link"></i>
          </Tool>
          <Tool label="Прибрати посилання" onClick={() => format("unlink")}>
            <s>URL</s>
          </Tool>
          <Tool label="Фото" onClick={() => pickImage(null)}>
            <i className="fa-solid fa-image"></i>
          </Tool>
          <span className="wiki-editor-toolbar-divider" />
          <Tool label="Скасувати дію" onClick={() => format("undo")}>
            <i className="fa-solid fa-rotate-left"></i>
          </Tool>
          <Tool label="Повернути дію" onClick={() => format("redo")}>
            <i className="fa-solid fa-rotate-left" style={{ transform: "scaleX(-1)" }}></i>
          </Tool>
        </div>
        <div className="box2 wiki-article">
          <div
            ref={body}
            className="wiki-section wiki-section-edit"
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="Текст розділу"
            onClick={(e) => {
              const el = e.target as HTMLElement;
              if (el.closest("a, summary")) e.preventDefault();
              if (el instanceof HTMLImageElement) pickImage(el);
            }}
            onPaste={(e) => {
              // Plain text: copied pages bring their own fonts and colours.
              e.preventDefault();
              format("insertText", e.clipboardData.getData("text/plain"));
            }}
            onDrop={(e) => e.preventDefault()}
          />
        </div>
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const photo = e.target.files?.[0];
          e.target.value = "";
          if (photo) upload(photo);
        }}
      />

      {error && <p className="profile-bio-error">{error}</p>}
      <div className="admin-form-actions">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => updateWikiSection(section.slug, { title, heading, hint, html: currentHtml() }), onDone)}
        >
          {pending ? "Зачекайте..." : "Зберегти"}
        </button>
        <button type="button" onClick={onCancel} disabled={pending}>
          Скасувати
        </button>
        {section.edited && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              confirm("Повернути початковий текст розділу? Усі ваші зміни в ньому зникнуть.") &&
              run(() => resetWikiSection(section.slug), onDone)
            }
          >
            Повернути початковий
          </button>
        )}
      </div>
    </div>
  );
}
