/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { FiActivity, FiCheckCircle, FiAlertTriangle, FiMic, FiChevronDown, FiGlobe } from "react-icons/fi";

/**
 * Direct microphone tap (independent of the speech-recognition engine).
 * If these bars move, your mic + permission are fine and the problem is the
 * recognition engine (browser / internet / language). If they're flat, it's
 * a mic permission / device problem.
 */
function useAudioLevel(active) {
  const [bins, setBins] = useState(new Array(24).fill(0));
  const [heard, setHeard] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let ctx = null;
    let stream = null;
    let alive = true;
    let lastPaint = 0;
    setErr(null);
    setHeard(false);

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("unsupported");
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        if (ctx.state === "suspended") await ctx.resume();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.6;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const loop = (t) => {
          if (!alive) return;
          analyser.getByteFrequencyData(data);
          if (t - lastPaint > 80) {
            lastPaint = t;
            const next = [];
            let energy = 0;
            for (let i = 0; i < 24; i++) {
              const v = data[2 + Math.floor((i * data.length) / 56)] / 255;
              next.push(v);
              energy += v;
            }
            setBins(next);
            if (energy > 0.6) setHeard(true);
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        if (alive) setErr(e);
      }
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close?.().catch(() => {});
    };
  }, [active]);

  return { bins, heard, err };
}

export function micErrorMessage(e) {
  if (!e) return "";
  if (e.message === "unsupported" || e.name === "TypeError")
    return "Microphone API unavailable — open the app via localhost or HTTPS (Chrome blocks the mic on plain http://IP addresses).";
  if (e.name === "NotAllowedError" || e.name === "SecurityError")
    return "Mic permission denied — click the 🔒/🎤 icon in the browser address bar, allow the microphone, then reload.";
  if (e.name === "NotFoundError" || e.name === "OverconstrainedError")
    return "No microphone found — plug one in and check Windows Settings → System → Sound → Input.";
  if (e.name === "NotReadableError" || e.name === "AbortError")
    return "Microphone is busy in another app/tab (Zoom, Meet, etc.) — close it and try again.";
  return `Microphone error (${e.name || "unknown"}) — reload the page and try again.`;
}

export function LiveMicMeter({ listening }) {
  const { bins, heard, err } = useAudioLevel(listening);
  if (!listening) return null;
  const max = Math.max(...bins, 0);

  return (
    <div className="w-full max-w-md">
      {err ? (
        <p className="text-sm font-bold text-[var(--danger-text)] bg-[var(--danger-bg)] border border-current rounded-xl px-4 py-2.5 flex gap-2 items-start">
          <FiAlertTriangle className="mt-0.5 shrink-0" /> {micErrorMessage(err)}
        </p>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-end gap-1 h-12" aria-hidden>
            {bins.map((v, i) => (
              <span
                key={i}
                className="w-2 rounded-full transition-[height] duration-100"
                style={{
                  height: `${Math.max(8, v * 100)}%`,
                  background: heard ? "linear-gradient(180deg,#22c55e,#15803d)" : "linear-gradient(180deg,#cbd5e1,#94a3b8)",
                }}
              />
            ))}
          </div>
          <p className={`text-xs font-bold flex items-center gap-1.5 ${heard ? "text-[var(--success-text)]" : "faint"}`}>
            {heard ? (<><FiCheckCircle /> Mic is hearing you — waiting for words…</>) : (<><FiMic /> Speak now — mic level {Math.round(max * 100)}%</>)}
          </p>
        </div>
      )}
    </div>
  );
}

export default function MicDiagnostics({ listening, interimTranscript, finalTranscript, language, onTryEnglish, forceOpen }) {
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState("unknown");
  const [online, setOnline] = useState(navigator.onLine);
  const secure = window.isSecureContext;
  const shown = open || forceOpen;

  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    navigator.permissions?.query?.({ name: "microphone" })
      .then((s) => {
        if (alive) setPerm(s.state);
        s.onchange = () => alive && setPerm(s.state);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const Row = ({ ok, warn, label, value }) => (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className="muted font-semibold">{label}</span>
      <span className={`font-bold flex items-center gap-1.5 ${ok ? "text-[var(--success-text)]" : warn ? "text-[var(--warn-text)]" : "text-[var(--danger-text)]"}`}>
        {ok ? <FiCheckCircle /> : <FiAlertTriangle />} {value}
      </span>
    </div>
  );

  return (
    <div className="card w-full max-w-4xl p-5 no-print">
      <button onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 cursor-pointer">
        <span className="font-extrabold flex items-center gap-2 text-[15px]"><FiActivity className="text-[var(--active-link)]" /> No words? Check mic & engine</span>
        <FiChevronDown className={`transition-transform ${shown ? "rotate-180" : ""}`} />
      </button>

      {shown && (
        <div className="mt-3 fade-up">
          <div className="divider mb-2"></div>
          <Row ok={secure} label="Page security" value={secure ? "Secure (mic allowed)" : "NOT secure — mic blocked"} />
          <Row ok={online} label="Internet" value={online ? "Online" : "OFFLINE — engine needs internet"} />
          <Row ok={perm !== "denied"} warn={perm === "prompt" || perm === "unknown"} label="Mic permission" value={perm === "granted" ? "Granted" : perm === "denied" ? "DENIED — fix in address bar" : "Not granted yet — click the mic"} />
          <Row ok={listening} warn={!listening} label="Engine" value={listening ? "Listening…" : "Stopped"} />
          <Row ok={(interimTranscript + finalTranscript).length > 0} warn label="Heard so far" value={`${interimTranscript.length + finalTranscript.length} chars (${language})`} />

          <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--border)] p-4 mt-3 text-sm leading-7">
            <p className="font-extrabold mb-1 flex items-center gap-2"><FiGlobe /> Most common fixes:</p>
            <ol className="list-decimal pl-5 muted font-semibold space-y-1">
              <li>Use <b>Chrome or Edge</b> on desktop (Firefox/Safari have no speech engine).</li>
              <li>Open via <b>localhost</b> or <b>HTTPS</b> — Chrome blocks the mic on <span className="kbd">http://192.168…</span>.</li>
              <li>Allow the mic when asked; if you dismissed it, click 🔒 in the address bar → allow → reload.</li>
              <li>Windows: Settings → Sound → <b>Input</b> — pick the right mic, unmute, raise volume.</li>
              <li>Close apps holding the mic (Zoom/Meet/Teams).</li>
              <li>Keep <b>internet</b> on — recognition runs on Google's servers.</li>
              <li>Speak the <b>selected language</b> — Arabic with ar-EG, English with en-US.</li>
            </ol>
            <button onClick={onTryEnglish} className="btn-ghost px-4 py-2 mt-3 text-sm cursor-pointer">
              Test with English (en-US)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
