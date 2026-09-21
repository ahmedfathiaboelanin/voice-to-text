/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import "regenerator-runtime/runtime";
import './App.css';
import Sidebar from "./components/Sidebar";
import Home from "./Home";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Library from "./Library";
import Settings from "./Settings";
import { ToastContainer } from "react-toastify";
import { TiThMenu } from "react-icons/ti";
import { useEffect } from "react";

function initTheme() {
  const saved = localStorage.getItem("es-theme");
  if (saved) document.documentElement.dataset.theme = saved;
  else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    document.documentElement.dataset.theme = "dark";
    localStorage.setItem("es-theme", "dark");
  }
}
initTheme();

function App() {
  useEffect(() => {
    initTheme();
  }, []);

  return (
    <BrowserRouter>
      <main className="app-shell flex flex-col justify-center">
        <div className="flex w-full h-full gap-2">
          <div className="drawer lg:drawer-open">
            <input id="my-drawer-3" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content flex flex-col items-center">
              <div className="flex w-full justify-between items-center p-4 lg:hidden no-print sticky top-0 z-30 glass">
                <span className="font-black text-lg tracking-wide">TRANS<span className="gradient-text">RECIO</span></span>
                <label htmlFor="my-drawer-3" className="btn drawer-button lg:hidden icon-btn" aria-label="Open menu">
                  <TiThMenu />
                </label>
              </div>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/lib" element={<Library />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </div>
            <Sidebar />
          </div>
        </div>
        <ToastContainer position="bottom-right" autoClose={2600} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover draggable />
      </main>
    </BrowserRouter>
  );
}

export default App;
