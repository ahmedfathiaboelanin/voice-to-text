/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import SpeechRecognition, {
    useSpeechRecognition,
} from "react-speech-recognition";
import { useEffect, useState } from "react";
import { FaMicrophone } from "react-icons/fa";
import { RiResetLeftFill } from "react-icons/ri";
import GeneratedText from "./components/GeneratedText"
import { PiRecordFill } from "react-icons/pi";

export default function Home() {
    const [textRecorded, setTextRecorded] = useState([])
    const {
        listening,
        resetTranscript,
        finalTranscript,
        browserSupportsSpeechRecognition,
    } = useSpeechRecognition();

    const handleListening = () => {
        if (listening) {
            SpeechRecognition.stopListening()
        } else {
            SpeechRecognition.startListening({ continuous: true, language: "ar-EG" })
        }
    }

    const showTranscript = () => {
        setTextRecorded([finalTranscript])
    }


    const handleReset = () => {
        resetTranscript();
        setTextRecorded([])
    }

    useEffect(() => {
        showTranscript()
    }, [finalTranscript])

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    return (
        <div className="flex flex-col items-center justify-center !h-screen bg-green- w-full overflow-y-auto !p-5">
            <div className=" flex flex-col items-center mt-20 !py-10 gap-4">
                <p className="bg-(--success-bg) !px-4 !py-2 rounded-full flex gap-2 items-center">
                    <span className="h-2 w-2 rounded-full bg-(--success-text)"></span>
                    Live Engine Ready
                </p>
                <h1 className="text-5xl text-(--text-primary) text-center">Capture Every Thought</h1>
                <p className="text-(--text-muted) text-lg max-w-lg text-center">
                    EchoScribe uses advanced neural acoustics to transform your
                    speech into perfectly punctuated text in real-time.</p>
            </div>
            <div className="!mb-5 flex flex-col items-center gap-5 justify-center !p-0 w-max">
                <button onClick={handleListening} className="!px-5 !py-2 cursor-pointer">{!listening ? <FaMicrophone className="text-9xl animate-pulse text-(--success-text)" /> : <PiRecordFill className="text-9xl animate-pulse text-(--text-secondary)" />}</button>
                {/* {!listening && finalTranscript.length != 0 &&
                    <button onClick={handleReset} className="text-red-500 !px-5 !py-2 border cursor-pointer"><RiResetLeftFill /></button>
                } */}
                {
                    !listening ?
                        <h1 className="text-2xl text-(--text-primary)">Click the Mic To Start</h1>
                        :
                        <h1 className="text-2xl text-(--text-secondary)">Click the Mic To Pause</h1>
                }
            </div>
            {
                finalTranscript.length > 0 && 
                <GeneratedText textRecorded={textRecorded} />
            }
        </div>
    )
}
