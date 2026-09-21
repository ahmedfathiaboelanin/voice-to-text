import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AiOutlineExport } from "react-icons/ai";
import { RiDeleteBin6Line } from "react-icons/ri";
import { FiSearch, FiCopy, FiVolume2, FiVolumeX, FiPrinter, FiFileText, FiEye, FiEdit3, FiDownload, FiTrash2, FiFolder } from "react-icons/fi";
import { toast } from "react-toastify";
import { exportToPDF, exportToTXT, exportToDOC, printTranscript, copyText, containsArabic, countWords } from "./utils/exportToPDF";
import { DOC_PREFIX } from "./components/GeneratedText";

const SKIP_KEYS = new Set(["es-prefs", "es-theme", "es-lang"]);

export default function Library() {
  const [transcripts, setTranscripts] = useState([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [viewId, setViewId] = useState(null);
  const [rename, setRename] = useState({ id: null, title: "" });
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(null);
  const [speakingId, setSpeakingId] = useState(null);

  const getLocalData = () => {
    const data = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || SKIP_KEYS.has(key)) continue;
      try {
        const raw = localStorage.getItem(key);
        const v = JSON.parse(raw);
        if (v && typeof v.title === "string" && typeof v.text === "string") {
          data.push({ id: key, title: v.title, text: v.text, date: v.date || "", lang: v.lang || "", ts: v.ts || 0, words: v.words ?? countWords(v.text) });
        }
      } catch { /* not a doc */ }
    }
    data.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    setTranscripts(data);
  };

  useEffect(() => {
    getLocalData();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = transcripts.filter((t) => !q || t.title.toLowerCase().includes(q) || t.text.toLowerCase().includes(q));
    switch (sort) {
      case "oldest": list = [...list].sort((a, b) => (a.ts || 0) - (b.ts || 0)); break;
      case "az": list = [...list].sort((a, b) => a.title.localeCompare(b.title)); break;
      case "longest": list = [...list].sort((a, b) => (b.text?.length || 0) - (a.text?.length || 0)); break;
      default: list = [...list].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    }
    return list;
  }, [transcripts, query, sort]);

  const totalWords = useMemo(() => transcripts.reduce((n, t) => n + (t.words || countWords(t.text)), 0), [transcripts]);
  const viewing = transcripts.find((t) => t.id === viewId) || null;

  const handleDelete = (id) => {
    localStorage.removeItem(id);
    stopSpeak();
    toast.success("Deleted successfully");
    setConfirmId(null);
    if (viewId === id) setViewId(null);
    getLocalData();
  };

  const handleClearAll = () => {
    if (!transcripts.length) return;
    if (!window.confirm(`Delete all ${transcripts.length} saved transcripts? This cannot be undone.`)) return;
    transcripts.forEach((t) => localStorage.removeItem(t.id));
    setViewId(null);
    toast.success("Library cleared");
    getLocalData();
  };

  const handleRename = () => {
    const t = transcripts.find((x) => x.id === rename.id);
    if (!t) return setRename({ id: null, title: "" });
    const clean = rename.title.trim().slice(0, 80);
    if (!clean) return toast.warn("Title cannot be empty");
    try {
      const raw = JSON.parse(localStorage.getItem(t.id));
      localStorage.setItem(t.id, JSON.stringify({ ...raw, title: clean }));
      toast.success("Renamed");
      setRename({ id: null, title: "" });
      getLocalData();
    } catch {
      toast.error("Rename failed");
    }
  };

  const stopSpeak = () => {
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
  };
  const speakDoc = (t) => {
    if (speakingId === t.id) return stopSpeak();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.text);
    u.lang = t.lang?.length === 5 ? t.lang : containsArabic(t.text) ? "ar-EG" : "en-US";
    u.onend = () => setSpeakingId(null);
    u.onerror = () => setSpeakingId(null);
    setSpeakingId(t.id);
    window.speechSynthesis.speak(u);
  };

  const runExport = async (kind, t) => {
    setBusy(`${kind}:${t.id}`);
    try {
      if (kind === "pdf") {
        await exportToPDF(t.text, t.title);
        toast.success("PDF downloaded (Arabic-safe)");
      } else if (kind === "txt") {
        exportToTXT(t.text, t.title);
        toast.success("TXT downloaded");
      } else if (kind === "doc") {
        exportToDOC(t.text, t.title);
        toast.success("Word file downloaded");
      } else if (kind === "print") {
        printTranscript(t.text, t.title);
      } else if (kind === "copy") {
        const ok = await copyText(t.text);
        ok ? toast.success("Copied") : toast.error("Copy failed");
      }
    } catch (e) {
      console.error(e);
      toast.error("Export failed");
    } finally {
      setBusy(null);
    }
  };

  const exportAll = async (kind) => {
    if (!filtered.length) return toast.warn("Library is empty");
    const combined = filtered.map((t) => `${t.title}\n${t.date}\n\n${t.text}`).join("\n\n———————\n\n");
    setBusy(`all:${kind}`);
    try {
      if (kind === "pdf") {
        await exportToPDF(combined, "EchoScribe-library");
        toast.success("Combined PDF downloaded");
      } else {
        exportToTXT(combined, "EchoScribe-library");
        toast.success("Combined TXT downloaded");
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="w-full flex flex-col min-h-screen overflow-y-auto p-5 pb-16 max-w-6xl mx-auto">
      <div className="flex items-end justify-between flex-wrap gap-3 fade-up">
        <div>
          <h1 className="text-4xl font-black">Library <span className="gradient-text">.</span></h1>
          <p className="muted mt-1">{transcripts.length} documents · {totalWords.toLocaleString()} words · stored privately in your browser</p>
        </div>
        <div className="flex gap-2 flex-wrap no-print">
          <button className="btn-ghost px-4 py-2 text-sm flex items-center gap-2 cursor-pointer" onClick={() => exportAll("txt")} disabled={busy === "all:txt"}>
            <FiDownload /> {busy === "all:txt" ? "Working…" : "Export all TXT"}
          </button>
          <button className="btn-primary px-4 py-2 text-sm flex items-center gap-2 cursor-pointer" onClick={() => exportAll("pdf")} disabled={busy === "all:pdf"}>
            <AiOutlineExport /> {busy === "all:pdf" ? "Rendering…" : "Export all PDF"}
          </button>
          {transcripts.length > 0 && (
            <button className="btn-danger px-4 py-2 text-sm flex items-center gap-2 cursor-pointer" onClick={handleClearAll}>
              <FiTrash2 /> Clear all
            </button>
          )}
        </div>
      </div>

      {/* toolbar */}
      <div className="card p-4 mt-5 flex gap-3 flex-wrap items-center fade-up-1 no-print">
        <div className="relative flex-1 min-w-52">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 faint" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or text… / ابحث…" dir="auto" className="field !pl-9" />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="field !w-auto cursor-pointer">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="az">Title A–Z</option>
          <option value="longest">Longest first</option>
        </select>
        {(query || sort !== "newest") && (
          <button className="btn-ghost px-3 py-2 text-sm cursor-pointer" onClick={() => { setQuery(""); setSort("newest"); }}>Reset</button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 mt-6 text-center fade-up-2">
          <div className="empty-illus"><FiFolder /></div>
          <h2 className="text-2xl font-extrabold mt-3">{transcripts.length === 0 ? "Your library is empty" : "No matches"}</h2>
          <p className="muted mt-2">{transcripts.length === 0 ? "Dictate something on the home page, then save it here." : "Try a different search term."}</p>
          <Link to="/" className="btn-primary px-6 py-2.5 inline-block mt-5">Start recording</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
          {filtered.map((t, index) => {
            const rtl = containsArabic(t.text) || (t.lang || "").startsWith("ar");
            const isBusy = busy && busy.endsWith(t.id);
            return (
              <div key={t.id || index} className="card card-hover p-5 relative fade-up" style={{ animationDelay: `${Math.min(index, 6) * 0.04}s` }}>
                <div className="flex items-start gap-2 pr-20">
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold truncate" dir="auto">{t.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs faint">{t.date}</span>
                      <span className="stat-chip !py-0.5 !px-2.5 !text-[11px]">{t.words ?? countWords(t.text)} words</span>
                      {t.id.startsWith(DOC_PREFIX) ? null : <span className="stat-chip !py-0.5 !px-2.5 !text-[11px]">legacy</span>}
                      {rtl && <span className="stat-chip !py-0.5 !px-2.5 !text-[11px]">AR</span>}
                    </div>
                  </div>
                </div>
                <p className="text-sm muted mt-4 line-clamp-3 leading-7" dir={rtl ? "rtl" : "ltr"}>{t.text}</p>
                <div className="flex items-center gap-1.5 mt-4 absolute top-3 right-4 no-print">
                  <button title="View" className="icon-btn !w-9 !h-9" onClick={() => setViewId(t.id)}><FiEye /></button>
                  <button title="PDF (Arabic-safe)" className="icon-btn !w-9 !h-9" onClick={() => runExport("pdf", t)}><AiOutlineExport /></button>
                  <button title="Delete" className="icon-btn danger !w-9 !h-9" onClick={() => setConfirmId(t.id)}><RiDeleteBin6Line /></button>
                </div>
                {confirmId === t.id ? (
                  <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-[var(--danger-bg)] border border-current text-sm font-bold text-[var(--danger-text)] no-print">
                    <span className="flex-1">Delete “{t.title}”?</span>
                    <button className="btn-danger px-3 py-1.5 cursor-pointer" onClick={() => handleDelete(t.id)}>Yes</button>
                    <button className="btn-ghost px-3 py-1.5 cursor-pointer" onClick={() => setConfirmId(null)}>Keep</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 mt-4 flex-wrap no-print">
                    <button title="Copy" className="icon-btn !w-9 !h-9" onClick={() => runExport("copy", t)}><FiCopy /></button>
                    <button title="Listen" className="icon-btn !w-9 !h-9" onClick={() => speakDoc(t)}>{speakingId === t.id ? <FiVolumeX /> : <FiVolume2 />}</button>
                    <button title="TXT" className="icon-btn !w-9 !h-9" onClick={() => runExport("txt", t)}><FiFileText /></button>
                    <button title="Word" className="icon-btn !w-9 !h-9" onClick={() => runExport("doc", t)}><FiDownload /></button>
                    <button title="Print" className="icon-btn !w-9 !h-9" onClick={() => runExport("print", t)}><FiPrinter /></button>
                    <button title="Rename" className="icon-btn !w-9 !h-9" onClick={() => setRename({ id: t.id, title: t.title })}><FiEdit3 /></button>
                    {isBusy && <span className="faint text-xs ml-1">working…</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* view modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(15,10,40,0.55)", backdropFilter: "blur(3px)" }} onClick={() => setViewId(null)}>
          <div className="card max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 md:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl font-extrabold" dir="auto">{viewing.title}</h2>
                <p className="faint text-sm mt-1">{viewing.date} · {countWords(viewing.text)} words</p>
              </div>
              <button className="icon-btn" onClick={() => setViewId(null)}>✕</button>
            </div>
            <div className="divider my-4"></div>
            <p className="transcript-body text-base" dir={containsArabic(viewing.text) ? "rtl" : "ltr"}>{viewing.text}</p>
            <div className="flex gap-2 mt-6 flex-wrap">
              <button className="btn-primary px-4 py-2 text-sm cursor-pointer" onClick={() => runExport("pdf", viewing)}>Export PDF</button>
              <button className="btn-ghost px-4 py-2 text-sm cursor-pointer" onClick={() => runExport("txt", viewing)}>TXT</button>
              <button className="btn-ghost px-4 py-2 text-sm cursor-pointer" onClick={() => runExport("print", viewing)}>Print</button>
              <button className="btn-ghost px-4 py-2 text-sm cursor-pointer" onClick={() => runExport("copy", viewing)}>Copy</button>
            </div>
          </div>
        </div>
      )}

      {/* rename modal */}
      {rename.id && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(15,10,40,0.55)" }} onClick={() => setRename({ id: null, title: "" })}>
          <div className="card max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-extrabold text-lg">Rename document</h3>
            <input autoFocus className="field mt-3" dir="auto" value={rename.title} maxLength={80} onChange={(e) => setRename((r) => ({ ...r, title: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && handleRename()} />
            <div className="flex gap-2 justify-end mt-4">
              <button className="btn-ghost px-4 py-2 cursor-pointer" onClick={() => setRename({ id: null, title: "" })}>Cancel</button>
              <button className="btn-primary px-4 py-2 cursor-pointer" onClick={handleRename}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
