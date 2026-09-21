/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaMicrophone, FaMicrophoneSlash, FaLanguage } from "react-icons/fa";
import { PiRecordFill } from "react-icons/pi";
import { FiCopy, FiVolume2, FiVolumeX, FiEdit3, FiDownload, FiTrash2, FiClock, FiZap } from "react-icons/fi";
import { RiResetLeftFill } from "react-icons/ri";
import GeneratedText from "./components/GeneratedText";
import MicDiagnostics, { LiveMicMeter, micErrorMessage } from "./components/MicDiagnostics";
import { containsArabic, copyText, countChars, countWords, exportToTXT } from "./utils/exportToPDF";
import { toast } from "react-toastify";

const LANGUAGES = [
  { code: "ar-EG", label: "العربية (مصر)", dir: "rtl" },
  { code: "ar-SA", label: "العربية (السعودية)", dir: "rtl" },
  { code: "ar-AE", label: "العربية (الإمارات)", dir: "rtl" },
  { code: "en-US", label: "English (US)", dir: "ltr" },
  { code: "en-GB", label: "English (UK)", dir: "ltr" },
  { code: "fr-FR", label: "Français", dir: "ltr" },
  { code: "es-ES", label: "Español", dir: "ltr" },
  { code: "de-DE", label: "Deutsch", dir: "ltr" },
  { code: "tr-TR", label: "Türkçe", dir: "ltr" },
  { code: "ur-PK", label: "اردو", dir: "rtl" },
];

const loadPrefs = () => {
  try {
    return JSON.parse(localStorage.getItem("es-prefs") || "{}");
  } catch {
    return {};
  }
};

export default function Home() {
  const prefs = useMemo(loadPrefs, []);
  const [language, setLanguage] = useState(prefs.language || "ar-EG");
  const [continuous, setContinuous] = useState(prefs.continuous ?? true);
  const [interim, setInterim] = useState(prefs.interim ?? true);
  const [voiceCommands, setVoiceCommands] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [noSpeechWarn, setNoSpeechWarn] = useState(false);
  const timerRef = useRef(null);
  const transcriptRef = useRef("");

  const commands = useMemo(
    () =>
      voiceCommands
        ? [
            { command: ["clear", "امسح", "مسح", "احذف"], callback: () => handleReset(true) },
            { command: ["stop", "قف", "توقف", "إيقاف"], callback: () => SpeechRecognition.stopListening() },
          ]
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voiceCommands]
  );

  const {
    transcript,
    interimTranscript,
    finalTranscript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
  } = useSpeechRecognition({ commands, clearTranscriptOnListen: false });

  // Keep an editable copy in sync while not editing
  useEffect(() => {
    if (!editing) setDraft(transcript);
  }, [transcript, editing]);

  // Mirror latest speech into a ref (read by the watchdog timer)
  useEffect(() => {
    transcriptRef.current = `${transcript || ""}${interimTranscript || ""}`;
  });

  // Persist prefs
  useEffect(() => {
    localStorage.setItem("es-prefs", JSON.stringify({ language, continuous, interim }));
  }, [language, continuous, interim]);

  // Timer
  useEffect(() => {
    if (listening) {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [listening]);

  const startListening = useCallback(() => {
    try {
      const p = SpeechRecognition.startListening({ continuous, language });
      if (p?.catch) p.catch(() => toast.error("Could not start microphone"));
    } catch (e) {
      toast.error("Could not start microphone");
    }
  }, [continuous, language]);

  // Ask the OS/browser for the mic FIRST so the permission prompt reliably
  // appears and we can report exactly why the mic is unavailable.
  const ensureMicAccess = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Mic API unavailable — use localhost or HTTPS", { autoClose: 5000 });
      return false;
    }
    if (!window.isSecureContext) {
      toast.warn("Insecure page (http://IP) — Chrome blocks the mic here. Use localhost or HTTPS.", { autoClose: 6000 });
    }
    if (!navigator.onLine) {
      toast.warn("You look offline — speech recognition needs internet.", { autoClose: 5000 });
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      return true;
    } catch (e) {
      toast.error(micErrorMessage(e), { autoClose: 7000 });
      return false;
    }
  };

  const handleListening = async () => {
    if (listening) {
      SpeechRecognition.stopListening();
      return;
    }
    await ensureMicAccess(); // warns with the exact fix, but still tries the engine
    setNoSpeechWarn(false);
    startListening();
  };

  // Watchdog: listening but zero new characters for 12s => tell the user why
  useEffect(() => {
    if (!listening) return;
    const base = transcriptRef.current.length;
    const t = setTimeout(() => {
      if (transcriptRef.current.length <= base) {
        setNoSpeechWarn(true);
        setDiagOpen(true);
      }
    }, 12000);
    return () => clearTimeout(t);
  }, [listening]);

  useEffect(() => {
    if (transcriptRef.current.length > 0) setNoSpeechWarn(false);
  }, [transcript, interimTranscript]);

  // Restart engine when language/options change mid-session
  useEffect(() => {
    if (listening) {
      SpeechRecognition.stopListening();
      const t = setTimeout(startListening, 350);
      return () => clearTimeout(t);
    }
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReset = (silent = false) => {
    resetTranscript();
    setDraft("");
    setSeconds(0);
    setEditing(false);
    stopSpeak();
    if (!silent) toast.info("Transcript cleared");
  };

  const handleCopy = async () => {
    const ok = await copyText(draft);
    ok ? toast.success("Copied to clipboard") : toast.error("Copy failed");
  };

  const handleDownloadTxt = () => {
    const ok = exportToTXT(draft, `EchoScribe-${new Date().toISOString().slice(0, 10)}`);
    ok ? toast.success("TXT downloaded") : toast.warn("Nothing to download");
  };

  const speak = () => {
    if (!draft.trim()) return toast.warn("Nothing to speak");
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(draft);
    u.lang = language;
    u.rate = 1;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };
  const stopSpeak = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  // Ctrl/Cmd + Space toggles mic
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.code === "Space") {
        e.preventDefault();
        handleListening();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, continuous, interim, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const words = countWords(draft);
  const chars = countChars(draft);
  const wpm = seconds > 3 && words > 0 ? Math.round(words / (seconds / 60)) : 0;
  const isArabic = containsArabic(draft);
  const langDir = LANGUAGES.find((l) => l.code === language)?.dir || (isArabic ? "rtl" : "ltr");

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  if (!browserSupportsSpeechRecognition) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-6 text-center gap-4">
        <div className="card p-10 max-w-lg fade-up">
          <FaMicrophoneSlash className="text-5xl mx-auto text-[var(--danger-text)]" />
          <h1 className="text-2xl font-bold mt-4">Speech recognition not supported</h1>
          <p className="muted mt-2">Please open EchoScribe in Google Chrome or Microsoft Edge on desktop for the best experience.</p>
          <p className="mt-3"><span className="kbd">Chrome</span> <span className="kbd">Edge</span></p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full min-h-screen overflow-y-auto p-5 pb-16">
      <div className="flex flex-col items-center pt-8 pb-2 gap-4 max-w-3xl text-center fade-up">
        <p className="hero-badge px-4 py-2 rounded-full flex gap-2 items-center text-sm font-bold">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${listening ? "bg-red-500" : "bg-green-600"}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${listening ? "bg-red-500" : "bg-green-600"}`}></span>
          </span>
          {listening ? "Recording…" : "Live Engine Ready"}
        </p>
        <h1 className="text-4xl md:text-6xl font-black leading-tight">
          Capture Every <span className="gradient-text">Thought</span>
        </h1>
        <p className="muted text-base md:text-lg max-w-xl">
          Neural acoustics turn your speech into perfectly punctuated text in real time — Arabic & English supported.
        </p>
        {!isMicrophoneAvailable && (
          <p className="text-sm font-semibold text-[var(--warn-text)] bg-[var(--warn-bg)] border border-current rounded-xl px-4 py-2">
            Microphone is blocked — allow mic access in the browser address bar, then reload.
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="card w-full max-w-4xl p-5 mt-6 fade-up-1">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-2 text-sm font-bold">
            <span className="flex items-center gap-2 muted"><FaLanguage /> Language / اللغة</span>
            <select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label} — {l.code}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-2 text-sm font-bold">
            <span className="muted flex items-center gap-2"><FiZap /> Engine</span>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setContinuous((v) => !v)} className={`stat-chip cursor-pointer ${continuous ? "!border-[var(--active-link)]" : "opacity-60"}`} title="Keep listening without auto-stop">
                Continuous {continuous ? "ON" : "OFF"}
              </button>
              <button onClick={() => setInterim((v) => !v)} className={`stat-chip cursor-pointer ${interim ? "!border-[var(--active-link)]" : "opacity-60"}`} title="Show or hide the live in-progress words on screen">
                Live words {interim ? "ON" : "OFF"}
              </button>
              <button onClick={() => setVoiceCommands((v) => !v)} className={`stat-chip cursor-pointer ${voiceCommands ? "!border-[var(--text-secondary)]" : "opacity-60"}`} title='Say "stop" / "توقف" to pause, "clear" / "امسح" to reset'>
                Commands {voiceCommands ? "ON" : "OFF"}
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-sm font-bold">
            <span className="muted flex items-center gap-2"><FiClock /> Session</span>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="stat-chip font-mono text-base">{fmt(seconds)}</span>
              <span className="stat-chip">{words} words</span>
              <span className="stat-chip">{chars} chars</span>
              {wpm > 0 && <span className="stat-chip">{wpm} WPM</span>}
              <div className={`eq ${listening ? "" : "paused"}`} aria-hidden>
                <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mic */}
      <div className="my-8 flex flex-col items-center gap-4 fade-up-2">
        <div className="mic-wrap">
          <button onClick={handleListening} className={`mic-btn ${listening ? "listening" : "idle"}`} aria-label={listening ? "Stop recording" : "Start recording"} title="Ctrl + Space">
            {!listening ? <FaMicrophone /> : <PiRecordFill className="animate-pulse" />}
          </button>
        </div>
        <h2 className={`text-xl font-bold ${listening ? "text-[var(--text-secondary)]" : ""}`}>
          {listening ? "Listening… click to pause" : "Click the mic to start"}
        </h2>
        <LiveMicMeter listening={listening} />
        {noSpeechWarn && listening && (
          <p className="text-sm font-bold text-[var(--warn-text)] bg-[var(--warn-bg)] border border-current rounded-xl px-4 py-2.5 max-w-md text-center fade-up">
            Still nothing after 12s — your mic may be muted, the wrong input may be selected, or the page may be insecure (http://IP). Fixes are listed below ↓
          </p>
        )}
        <p className="faint text-sm -mt-2">Shortcut: <span className="kbd">Ctrl</span> + <span className="kbd">Space</span>{voiceCommands && <> · say “توقف” to pause, “امسح” to clear</>}</p>
        {(transcript || draft) && (
          <button onClick={() => handleReset()} className="btn-ghost px-4 py-2 text-sm flex items-center gap-2 cursor-pointer">
            <RiResetLeftFill /> Reset session
          </button>
        )}
      </div>

      {/* Live preview */}
      {(draft || interimTranscript || listening) && (
        <div className="card w-full max-w-4xl p-6 fade-up-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${listening ? "bg-red-500 animate-pulse" : "bg-green-600"}`}></span>
              Live preview
              <span className="faint text-xs font-semibold">({LANGUAGES.find((l) => l.code === language)?.label})</span>
            </h3>
            <div className="flex items-center gap-2">
              <button className="icon-btn" title="Edit text" onClick={() => setEditing((v) => !v)}><FiEdit3 /></button>
              <button className="icon-btn" title="Copy" onClick={handleCopy}><FiCopy /></button>
              <button className="icon-btn" title={speaking ? "Stop playback" : "Listen (TTS)"} onClick={speaking ? stopSpeak : speak}>
                {speaking ? <FiVolumeX /> : <FiVolume2 />}
              </button>
              <button className="icon-btn" title="Download .txt" onClick={handleDownloadTxt}><FiDownload /></button>
              <button className="icon-btn danger" title="Clear" onClick={() => handleReset()}><FiTrash2 /></button>
            </div>
          </div>
          <div className="divider my-4"></div>
          {editing ? (
            <textarea
              className="field min-h-40 leading-8"
              rows={6}
              dir={langDir}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type or dictate… / اكتب أو تحدث…"
            />
          ) : (
            <div className={`transcript-body ${listening ? "live-caret" : ""}`} dir={langDir === "rtl" || isArabic ? "rtl" : "ltr"}>
              {draft}
              {interim && interimTranscript && <span className="faint"> {interimTranscript}</span>}
              {!draft && !interimTranscript && <span className="faint">Speak now… / تحدث الآن…</span>}
            </div>
          )}
          {finalTranscript && <p className="faint text-xs mt-3">Last finalized phrase saved automatically ✓</p>}
        </div>
      )}

      {/* Save / export panel */}
      {draft.trim().length > 0 && (
        <GeneratedText textRecorded={[draft]} lang={language} onEdit={(t) => setDraft(t)} />
      )}

      {/* Diagnostics */}
      <div className="w-full max-w-4xl mt-6 flex justify-center">
        <MicDiagnostics
          listening={listening}
          interimTranscript={interimTranscript}
          finalTranscript={finalTranscript}
          language={language}
          forceOpen={diagOpen || noSpeechWarn}
          onTryEnglish={() => {
            setLanguage("en-US");
            toast.info("Switched to English (en-US) — click the mic and say something");
          }}
        />
      </div>
    </div>
  );
}
