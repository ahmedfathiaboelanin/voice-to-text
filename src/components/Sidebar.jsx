import { CiFolderOn, CiMicrophoneOn } from "react-icons/ci";
import { GoGear } from "react-icons/go";
import { NavLink } from "react-router-dom";

export default function Sidebar() {
    return (
        <div className="drawer-side shadow-xl">
            <label htmlFor="my-drawer-3" aria-label="close sidebar" className="drawer-overlay"></label>
            <ul className="menu bg-base-200 flex flex-col gap-4 min-h-full w-80 p-4">
                <h1 className="text-2xl text-(--text-primary) !px-5 font-bold">
                    TRANSRECIO
                </h1>
                <div className="flex flex-col w-full gap-2 items-start">
                    <NavLink
                        end
                        to="/"
                        className={({ isActive }) =>
                            `flex items-center gap-2 text-xl w-full !px-3 !py-2 rounded hover:cursor-pointer hover:text-(--active-link) hover:bg-(--bg-primary) hover:border-r-3 ${isActive ? "text-(--active-link) bg-(--bg-primary) border-r-3" : "text-(--text-muted)"}`
                        }
                    >
                        <CiMicrophoneOn className="text-2xl" />
                        Live Transcription
                    </NavLink>
                    <NavLink
                        end
                        to="/lib"
                        className={({ isActive }) =>
                            `flex items-center gap-2 text-xl w-full !px-3 !py-2 rounded hover:cursor-pointer hover:text-(--active-link) hover:bg-(--bg-primary) hover:border-r-3 ${isActive ? "text-(--active-link) bg-(--bg-primary) border-r-3" : "text-(--text-muted)"}`
                        }
                    >
                        <CiFolderOn className="text-2xl" />
                        Library
                    </NavLink>

                    <NavLink
                        end
                        to="/settings"
                        className={({ isActive }) => `flex items-center gap-2 text-xl w-full !px-3 !py-2 rounded hover:cursor-pointer hover:text-(--active-link) hover:bg-(--bg-primary) hover:border-r-3 ${isActive ? "text-(--active-link) bg-(--bg-primary) border-r-3" : "text-(--text-muted)"}`
                        }
                    >
                        <GoGear className="text-2xl" />
                        Settings
                    </NavLink>
                </div>
            </ul>
        </div>
    )
}
