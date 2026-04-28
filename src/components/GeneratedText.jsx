/* eslint-disable react/prop-types */
import { IoDocumentText } from "react-icons/io5";
import {exportToPDF} from "../utils/exportToPDF"
import { toast } from "react-toastify";
import { useState } from "react";
export default function GeneratedText({ textRecorded }) {
    const [title,setTitle] = useState('')
    const handleSaveToLib = async () => {
        if (title) {
            let obj = {
                title,
                text: textRecorded[0],
                date: new Date().toLocaleString()
            }
            console.log(obj);
            
            await localStorage.setItem(title, JSON.stringify(obj))
            toast.success("SAVED TO LIBRARY")
        } else {
            toast.warn("Can't Be Saved, Please Enter Title")
        }
    }

    return (
        <div className="result bg-(--bg-secondary) shadow rounded !p-20 max-w-">
            <div className="flex w-full justify-between items-center flex-wrap gap-3">
                <h1 className="text-3xl flex gap-2 text-(--text-primary)"> <IoDocumentText className="text-(--active-link)" />Live Transcription</h1>
                <div className="flex gap-5 items-center">
                    <button className="cursor-pointer !px-5 !py-2 text-lg rounded-lg bg-(--btn-primary-bg) text-(--btn-primary-text)" onClick={() => document.getElementById('my_modal_1').showModal()}>SAVE TO LIBRARY</button>
                    <button className="cursor-pointer !px-5 !py-2 text-lg rounded-lg bg-(--btn-secondary-bg) text-(--btn-secondary-text)" onClick={()=>{exportToPDF(textRecorded,title ? title : Date.now().toLocaleString())}} >EXPORT TO PDF</button>
                </div>
            </div>
            <div className="w-full h-0.25 bg-(--text-muted) !mt-10"></div>
            {textRecorded.map((word, index) => <p key={index} className="text-end !mt-10 text-xl">{word}</p>)}

            
            <dialog id="my_modal_1" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg text-(--text-primary)">PLEASE ENTER TITLE TO SAVE</h3>
                    <div className="modal-action w-full">
                        <form method="dialog" className=" w-full flex flex-col gap-4">
                            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Type Title" className="input outline-none text-lg h-10 w-full" />
                            <div className="flex gap-3 justify-end">
                                <button className="btn bg-(--btn-primary-bg) text-(--btn-primary-text)" onClick={handleSaveToLib}>Save</button>
                                <button className="btn bg-(--text-secondary) text-(--btn-primary-text)" >Cancle</button>
                            </div>
                        </form>
                    </div>
                </div>
            </dialog>

        </div>
    )
}