import { useEffect, useState } from "react";
import { FiSun, FiMoon, FiGlobe, FiZap, FiTrash2, FiInfo } from "react-icons/fi";
import { toast } from "react-toastify";

export function getTheme() {
  return localStorage.getItem("es-theme") || document.documentElement.dataset.theme || "light";
}
export function setTheme(t) {
  localStorage.setItem("es-theme", t);
  document.documentElement.dataset.theme = t;
}

export default function Settings() {
  const [theme, setThemeState] = useState(getTheme());
  const [prefs, setPrefs] = useState({ language: "ar-EG", continuous: true, interim: true });

  useEffect(() => {
    try {
      setPrefs({ language: "ar-EG", continuous: true, interim: true, ...JSON.parse(localStorage.getItem("es-prefs") || "{}") });
    } catch { /* keep defaults */ }
  }, []);

  const savePrefs = (next) => {
    setPrefs(next);
    localStorage.setItem("es-prefs", JSON.stringify(next));
    toast.success("Preferences saved");
  };

  const changeTheme = (t) => {
    setThemeState(t);
    setTheme(t);
  };

  const docCount = (() => {
    let n = 0;
    for (let i = 0; i < localStorage.length; i++) {
      try {
        const v = JSON.parse(localStorage.getItem(localStorage.key(i)));
        if (v && v.title && v.text) n++;
      } catch { /* ignore */ }
    }
    return n;
  })();

  const clearDocs = () => {
    if (!window.confirm(`Delete all ${docCount} saved transcripts?`)) return;
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      try {
        const v = JSON.parse(localStorage.getItem(k));
        if (v && v.title && v.text) keys.push(k);
      } catch { /* ignore */ }
    }
    keys.forEach((k) => localStorage.removeItem(k));
    toast.success("Library cleared");
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col min-h-screen overflow-y-auto p-5 pb-16">
      <h1 className="text-4xl font-black fade-up">Settings <span className="gradient-text">.</span></h1>
      <p className="muted mt-1 fade-up">Theme, language defaults, engine options, and data controls.</p>

      <div className="card p-6 mt-6 fade-up-1">
        <h2 className="font-extrabold flex items-center gap-2">{theme === "dark" ? <FiMoon /> : <FiSun />} Appearance</h2>
        <div className="flex gap-2 mt-3">
          {["light", "dark"].map((t) => (
            <button key={t} onClick={() => changeTheme(t)} className={`px-5 py-2.5 rounded-xl font-bold capitalize cursor-pointer border ${theme === t ? "btn-primary" : "btn-ghost"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-6 mt-4 fade-up-2">
        <h2 className="font-extrabold flex items-center gap-2"><FiGlobe /> Defaults</h2>
        <div className="grid md:grid-cols-3 gap-4 mt-3">
          <label className="flex flex-col gap-2 text-sm font-bold">
            <span className="muted">Default language</span>
            <select className="field" value={prefs.language} onChange={(e) => savePrefs({ ...prefs, language: e.target.value })}>
              <option value="ar-EG">العربية (مصر) — ar-EG</option>
              <option value="ar-SA">العربية (السعودية) — ar-SA</option>
              <option value="en-US">English (US) — en-US</option>
              <option value="en-GB">English (UK) — en-GB</option>
              <option value="fr-FR">Français — fr-FR</option>
              <option value="es-ES">Español — es-ES</option>
              <option value="de-DE">Deutsch — de-DE</option>
              <option value="tr-TR">Türkçe — tr-TR</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold">
            <span className="muted">Engine</span>
            <div className="flex gap-2">
              <button onClick={() => savePrefs({ ...prefs, continuous: !prefs.continuous })} className={`stat-chip cursor-pointer ${prefs.continuous ? "!border-[var(--active-link)]" : "opacity-60"}`}>
                Continuous {prefs.continuous ? "ON" : "OFF"}
              </button>
              <button onClick={() => savePrefs({ ...prefs, interim: !prefs.interim })} className={`stat-chip cursor-pointer ${prefs.interim ? "!border-[var(--active-link)]" : "opacity-60"}`}>
                Live words {prefs.interim ? "ON" : "OFF"}
              </button>
            </div>
          </label>
          <div className="flex flex-col gap-2 text-sm font-bold">
            <span className="muted flex items-center gap-2"><FiZap /> Shortcuts</span>
            <p className="text-sm font-semibold faint"><span className="kbd">Ctrl</span> + <span className="kbd">Space</span> start / stop mic</p>
          </div>
        </div>
      </div>

      <div className="card p-6 mt-4 fade-up-3">
        <h2 className="font-extrabold flex items-center gap-2"><FiTrash2 /> Data</h2>
        <p className="muted text-sm mt-1">{docCount} transcripts stored locally in this browser. Nothing is uploaded anywhere.</p>
        <div className="flex gap-2 mt-3 flex-wrap">
          <button className="btn-danger px-4 py-2 text-sm cursor-pointer" onClick={clearDocs}>Delete all transcripts</button>
          <button className="btn-ghost px-4 py-2 text-sm cursor-pointer" onClick={() => { localStorage.removeItem("es-prefs"); toast.success("Preferences reset"); }}>Reset preferences</button>
        </div>
      </div>

      <div className="card p-6 mt-4">
        <h2 className="font-extrabold flex items-center gap-2"><FiInfo /> About & tips</h2>
        <ul className="muted text-sm mt-2 space-y-1.5 list-disc pl-5">
          <li>Best in Chrome / Edge on desktop with a quiet microphone.</li>
          <li>Arabic PDF export renders the on-screen layout — shaping & RTL are pixel-perfect. Use Print → Save as PDF for selectable text.</li>
          <li>Files marked “legacy” were saved by an older version — they still open, export, and print normally.</li>
          <li>Say “توقف” to pause and “امسح” to clear when voice commands are enabled.</li>
        </ul>
      </div>
    </div>
  );
}
