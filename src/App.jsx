/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import "regenerator-runtime/runtime";
import './App.css'
import Sidebar from "./components/Sidebar";
import Home from "./Home";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Library from "./Library";
import { ToastContainer } from "react-toastify";
import { TiThMenu } from "react-icons/ti";

function App() {

  return (
    <BrowserRouter>
      <main className="flex flex-col justify-center bg-(--bg-primary)">
        <div className="flex w-full h-full gap-2">
          <div className="drawer lg:drawer-open">
            <input id="my-drawer-3" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content flex flex-col items-center justify-center">
              <div className="flex w-full justify-end p-5 lg:hidden">
                <label htmlFor="my-drawer-3" className="btn drawer-button lg:hidden ">
                  <TiThMenu/>
                </label>
              </div>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/lib" element={<Library />} />
              </Routes>
            </div>
            <Sidebar />
          </div>
        </div>
        <ToastContainer />
      </main>
    </BrowserRouter>
  );
}

export default App
