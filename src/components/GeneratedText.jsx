/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import { IoDocumentText } from "react-icons/io5";
import { FiCopy, FiVolume2, FiVolumeX, FiEdit3, FiPrinter, FiShare2, FiSave, FiFileText } from "react-icons/fi";
import { AiOutlineExport } from "react-icons/ai";
import { exportToPDF, exportToTXT, exportToDOC, printTranscript, copyText, containsArabic, countWords, countChars, readingTimeMinutes } from "../utils/exportToPDF";
import { toast } from "react-toastify";

export const DOC_PREFIX = "transrecio:";

export function saveDoc({ title, text, lang }) {
  const clean = String(title || "").trim();
  if (!clean) return null;
  const doc = {
    id: `${DOC_PREFIX}${Date.now()}`,
    title: clean.slice(0, 80),
    text,
    lang: lang || (containsArabic(text) ? "ar" : "en"),
    date: new Date().toLocaleString(),
    ts: Date.now(),
    words: countWords(text),
  };
  localStorage.setItem(doc.id, JSON.stringify(doc));
  return doc;
}

export default function GeneratedText({ textRecorded, lang, onEdit }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState("");

  const text = useMemo(() => (Array.isArray(textRecorded) ? textRecorded.join("\n") : String(textRecorded || "")), [textRecorded]);
  const isArabic = containsArabic(text);
  const dir = isArabic ? "rtl" : "ltr";

  const handleSaveToLib = () => {
    if (!title.trim()) return toast.warn("Please enter a title first");
    if (!text.trim()) return toast.warn("Nothing to save");
    saveDoc({ title, text, lang });
    toast.success("Saved to library");
    setTitle("");
  };

  const guard = (fn, name) => async () => {
    if (!text.trim()) return toast.warn("Nothing to export yet");
    setBusy(name);
    try {
      const r = await fn();
      if (r === false) toast.warn("Nothing to export yet");
      else if (name === "pdf") toast.success("PDF downloaded (Arabic-safe)");
      else if (name === "txt" || name === "doc") toast.success(`${name.toUpperCase()} downloaded`);
    } catch (e) {
      console.error(e);
      toast.error("Export failed — try Print instead");
    } finally {
      setBusy(null);
    }
  };

  const doCopy = async () => {
    const ok = await copyText(text);
    ok ? toast.success("Copied") : toast.error("Copy failed");
  };

  const speak = () => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang || (isArabic ? "ar-EG" : "en-US");
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };
  const stopSpeak = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const share = async () => {
    const data = { title: title || "EchoScribe transcript", text };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch { /* dismissed */ }
    } else {
      await doCopy();
      toast.info("Share not supported — copied instead");
    }
  };

  const beginEdit = () => {
    setEditVal(text);
    setEditing(true);
  };
  const commitEdit = () => {
    onEdit?.(editVal);
    setEditing(false);
    toast.success("Transcript updated");
  };

  return (
    <div className="result card w-full max-w-4xl p-6 md:p-8 mt-6 fade-up">
      <div className="flex w-full justify-between items-center flex-wrap gap-3">
        <h2 className="text-2xl font-extrabold flex gap-2 items-center">
          <IoDocumentText className="text-[var(--active-link)]" /> Live Transcription
        </h2>
        <div className="flex gap-2 flex-wrap items-center">
          <span className="stat-chip">{countWords(text)} words</span>
          <span className="stat-chip">{countChars(text)} chars</span>
          <span className="stat-chip">~{readingTimeMinutes(text)} min read</span>
          <span className="stat-chip">{isArabic ? "العربية RTL" : "LTR"}</span>
        </div>
      </div>

      <div className="divider my-4"></div>

      {editing ? (
        <div className="flex flex-col gap-3">
          <textarea className="field min-h-40 leading-8" rows={6} dir={dir} value={editVal} onChange={(e) => setEditVal(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <button className="btn-ghost px-4 py-2 cursor-pointer" onClick={() => setEditing(false)}>Cancel</button>
            <button className="btn-primary px-4 py-2 cursor-pointer" onClick={commitEdit}>Apply changes</button>
          </div>
        </div>
      ) : (
        <p className="transcript-body" dir={dir}>{text}</p>
      )}

      {/* title + save */}
      <div className="flex gap-2 mt-6 flex-wrap">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title for library / عنوان الحفظ…"
          className="field flex-1 min-w-52"
          dir="auto"
          maxLength={80}
        />
        <button className="btn-primary px-5 py-2.5 flex items-center gap-2 cursor-pointer" onClick={handleSaveToLib}>
          <FiSave /> Save to library
        </button>
      </div>

      {/* export grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4">
        <button className="btn-primary px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60" disabled={busy === "pdf"} onClick={guard(() => exportToPDF(text, title || "EchoScribe"), "pdf")}>
          <AiOutlineExport /> {busy === "pdf" ? "Rendering…" : "PDF"}
        </button>
        <button className="btn-ghost px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer" onClick={guard(async () => { printTranscript(text, title || "EchoScribe"); return true; }, "print")}>
          <FiPrinter /> Print
        </button>
        <button className="btn-ghost px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer" onClick={guard(async () => exportToTXT(text, title || "EchoScribe"), "txt")}>
          <FiFileText /> TXT
        </button>
        <button className="btn-ghost px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer" onClick={guard(async () => exportToDOC(text, title || "EchoScribe"), "doc")}>
          <FiFileText /> Word
        </button>
        <button className="btn-ghost px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer" onClick={doCopy}>
          <FiCopy /> Copy
        </button>
        <button className="btn-ghost px-3 py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer" onClick={speaking ? stopSpeak : speak}>
          {speaking ? <FiVolumeX /> : <FiVolume2 />} {speaking ? "Stop" : "Listen"}
        </button>
      </div>
      <div className="flex gap-2 mt-2">
        <button className="btn-ghost px-3 py-2 text-sm flex items-center gap-2 cursor-pointer" onClick={share}><FiShare2 /> Share</button>
        {!editing && (
          <button className="btn-ghost px-3 py-2 text-sm flex items-center gap-2 cursor-pointer" onClick={beginEdit}><FiEdit3 /> Edit text</button>
        )}
      </div>
      <p className="faint text-xs mt-3">PDF export renders the on-screen layout, so Arabic shaping & RTL stay perfect. For selectable text, use Print → Save as PDF.</p>
    </div>
  );
}
