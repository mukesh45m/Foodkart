import {
    useState,
    useEffect,
    useCallback
} from "react";

import {
    Outlet,
    useLocation
} from "react-router-dom";

import AdminSidebar from "./AdminSidebar";

import AdminNavbar from "./AdminNavbar";

export default function AdminLayout() {

    const location = useLocation();

    // Desktop sidebar state
    const [collapsed, setCollapsed] =
        useState(false);

    // Mobile sidebar state
    const [mobileOpen, setMobileOpen] =
        useState(false);

    // Toggle desktop sidebar
    function toggleSidebar() {

        setCollapsed(
            (previous) => !previous
        );
    }

    // Open mobile sidebar
    function openMobileSidebar() {

        setMobileOpen(true);
    }

    // Close mobile sidebar
    const closeMobileSidebar = useCallback(() => {

        setMobileOpen(false);

    }, []);

    // Close mobile sidebar on route change
    useEffect(() => {

        closeMobileSidebar();

    }, [
        location.pathname,
        closeMobileSidebar
    ]);

    // Handle mobile sidebar behavior
    useEffect(() => {

        if (!mobileOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow =
            "hidden";

        function handleEscape(event) {

            if (event.key === "Escape") {

                closeMobileSidebar();
            }
        }

        function handleResize() {

            if (window.innerWidth >= 1024) {

                closeMobileSidebar();
            }
        }

        document.addEventListener(
            "keydown",
            handleEscape
        );

        window.addEventListener(
            "resize",
            handleResize
        );

        // Cleanup
        return () => {

            document.body.style.overflow =
                previousOverflow;

            document.removeEventListener(
                "keydown",
                handleEscape
            );

            window.removeEventListener(
                "resize",
                handleResize
            );
        };

    }, [
        mobileOpen,
        closeMobileSidebar
    ]);

    return (

        <div className="min-h-screen
                        bg-[#F8FAFC]">

            {/* Admin Sidebar */}

            <AdminSidebar
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                onClose={closeMobileSidebar}
            />

            {/* Main Workspace */}

            <div className={`
                flex min-h-screen flex-col
                transition-all duration-300

                ${collapsed
                    ? "lg:ml-20"
                    : "lg:ml-64"}
            `}>

                {/* Admin Navbar */}

                <AdminNavbar
                    collapsed={collapsed}
                    mobileOpen={mobileOpen}
                    onToggleSidebar={toggleSidebar}
                    onOpenMobile={openMobileSidebar}
                />

                {/* Dynamic Page Content */}

                <main className="min-w-0 flex-1
                                 p-4 sm:p-6 lg:p-8">

                    <div className="mx-auto
                                    w-full max-w-[1600px]">

                        <Outlet />

                    </div>

                </main>

                {/* Admin Footer */}

                <footer className="border-t
                                   border-slate-200
                                   bg-white px-6 py-4">

                    <div className="flex flex-col
                                    items-center
                                    justify-between gap-2
                                    text-xs text-slate-500
                                    sm:flex-row">

                        <p>

                            © {new Date().getFullYear()}
                            {" "}FoodKart Administration.

                        </p>

                        <p>

                            Admin Management System

                        </p>

                    </div>

                </footer>

            </div>

        </div>
    );
}