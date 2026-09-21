import { useEffect, useState } from "react";
import { CiFolderOn, CiMicrophoneOn } from "react-icons/ci";
import { GoGear } from "react-icons/go";
import { FiSun, FiMoon, FiMic } from "react-icons/fi";
import { NavLink } from "react-router-dom";
import { getTheme, setTheme } from "../Settings";

export default function Sidebar() {
  const [theme, setThemeState] = useState(getTheme());
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => {
      let n = 0;
      for (let i = 0; i < localStorage.length; i++) {
        try {
          const v = JSON.parse(localStorage.getItem(localStorage.key(i)));
          if (v && v.title && v.text) n++;
        } catch { /* ignore */ }
      }
      setCount(n);
    };
    update();
    window.addEventListener("storage", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("focus", update);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  };

  const closeDrawer = () => {
    const el = document.getElementById("my-drawer-3");
    if (el) el.checked = false;
  };

  const link = ({ isActive }) => `nav-link ${isActive ? "active" : ""}`;

  return (
    <div className="drawer-side shadow-xl no-print z-40">
      <label htmlFor="my-drawer-3" aria-label="close sidebar" className="drawer-overlay"></label>
      <ul className="menu flex flex-col gap-2 min-h-full w-80 p-5">
        <div className="flex items-center gap-3 px-2">
          <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-xl font-black" style={{ background: "linear-gradient(135deg,#4338ca,#7c3aed 55%,#f94361)" }}>
            <FiMic />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-wide leading-none">TRANS<span className="gradient-text">RECIO</span></h1>
            <p className="faint text-xs font-semibold mt-1">EchoScribe engine</p>
          </div>
        </div>

        <div className="card !shadow-none p-3 mt-2 flex items-center justify-between">
          <div>
            <p className="text-2xl font-black leading-none">{count}</p>
            <p className="faint text-xs font-bold">saved transcripts</p>
          </div>
          <button onClick={toggleTheme} className="icon-btn" title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
            {theme === "dark" ? <FiSun /> : <FiMoon />}
          </button>
        </div>

        <div className="flex flex-col w-full gap-1.5 items-start mt-2">
          <NavLink end to="/" className={link} onClick={closeDrawer}>
            <CiMicrophoneOn className="text-2xl" />
            Live Transcription
          </NavLink>
          <NavLink end to="/lib" className={link} onClick={closeDrawer}>
            <CiFolderOn className="text-2xl" />
            Library
            {count > 0 && <span className="stat-chip !py-0.5 !px-2 !text-[11px] ml-auto">{count}</span>}
          </NavLink>
          <NavLink end to="/settings" className={link} onClick={closeDrawer}>
            <GoGear className="text-2xl" />
            Settings
          </NavLink>
        </div>

        <div className="mt-auto pt-4">
          <div className="rounded-2xl p-4 text-white" style={{ background: "linear-gradient(135deg,#1e1b4b,#4338ca 60%,#7c3aed)" }}>
            <p className="font-extrabold text-sm">Arabic-safe PDF 🎉</p>
            <p className="text-xs opacity-80 mt-1 leading-5">Exports now render RTL perfectly. Try Print → Save as PDF for selectable text.</p>
          </div>
          <p className="faint text-[11px] text-center mt-3 font-semibold">EchoScribe v2 · local-first · no uploads</p>
        </div>
      </ul>
    </div>
  );
}
