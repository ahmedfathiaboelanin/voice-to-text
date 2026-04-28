import { useEffect, useState } from "react";
import { AiOutlineExport } from "react-icons/ai";
import { RiDeleteBin6Line } from "react-icons/ri";
import { toast } from "react-toastify";
import { exportToPDF } from "./utils/exportToPDF";

export default function Library() {
    const [transcripts, setTranscripts] = useState([])
    const getLocalData = () => {
        let data = []
        for (let i = 0; i < localStorage.length; i++){
            let value = localStorage.getItem(localStorage.key(i))
            data.push(JSON.parse(value))
        }
        console.log(data);
        
        setTranscripts(data)
    }

    const handleDelete = (key) => {
        localStorage.removeItem(key)
        toast.success('DELETED SUCCESSFULLY')
        getLocalData()
    }


    useEffect(() => {
        getLocalData()
    },[])


    return (
        <div className="w-full flex flex-col !h-screen overflow-y-auto !p-5">
            <h1 className="text-4xl text-(--text-primary) w-full text-start ">LIBRARY</h1>
            <div className="grid gird-cols-1 md:grid-cols-2 gap-5 !mt-5">
                {
                    transcripts.map((transcript, index) => 
                        <div key={index} className="bg-(--bg-secondary) !p-5 rounded border-(--text-muted) relative">
                            <h3 className="text-xl text-(--text-primary) font-bold">{transcript.title}</h3>
                            <span className="text-xs text-(--text-muted)">{transcript.date}</span>
                            <p className="text-md !mt-5 text-(--text-muted) truncate">{transcript.text}</p>
                            <div className="actions flex items-center gap-4 !mt-5 absolute top-0 right-5">
                                <button onClick={()=>handleDelete(transcript.title)} className="text-xl cursor-pointer rounded text-(--text-secondary)"><RiDeleteBin6Line/></button>
                                <button className="text-xl cursor-pointer rounded text-(--text-primary)" onClick={()=>exportToPDF(transcript.text,transcript.title)}><AiOutlineExport /></button>
                            </div>
                        </div>
                    )
                }
            </div>
        </div>
    )
}
