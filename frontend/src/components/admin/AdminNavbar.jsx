import {
    useState,
    useEffect,
    useRef
} from "react";

import {
    Link,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    ChevronDown,
    UserRound,
    Settings,
    LogOut,
    LoaderCircle,
    ShieldCheck,
    AlertCircle
} from "lucide-react";

import { useAdmin } from "../../context/AdminContext";

// Page titles
const pageTitles = {
    "/admin/dashboard": "Dashboard Overview",
    "/admin/users": "Customer Management",
    "/admin/partners": "Food Partner Management",
    "/admin/foods": "Food Management",
    "/admin/orders": "Order Management",
    "/admin/payments": "Payment Management",
    "/admin/analytics": "Business Analytics",
    "/admin/settings": "Admin Settings"
};

export default function AdminNavbar({
    collapsed,
    mobileOpen,
    onToggleSidebar,
    onOpenMobile
}) {

    const location = useLocation();

    const navigate = useNavigate();

    const {
        admin,
        logoutAdmin
    } = useAdmin();

    // Navbar states
    const [dropdownOpen, setDropdownOpen] =
        useState(false);

    const [loggingOut, setLoggingOut] =
        useState(false);

    const [error, setError] =
        useState("");

    // Dropdown reference
    const dropdownRef = useRef(null);

    const profileButtonRef = useRef(null);

    // Dynamic page title
    const currentTitle =
        pageTitles[location.pathname] ||
        "Admin Portal";

    // Admin avatar initials
    const initials =
        admin?.fullName
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => word[0])
            .join("")
            .toUpperCase() || "A";

    // Close dropdown when clicking outside
    useEffect(() => {

        function handleOutsideClick(event) {

            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(
                    event.target
                )
            ) {
                setDropdownOpen(false);
            }
        }

        function handleEscape(event) {

            if (event.key === "Escape") {

                setDropdownOpen(false);

                profileButtonRef.current?.focus();
            }
        }

        if (dropdownOpen) {

            document.addEventListener(
                "mousedown",
                handleOutsideClick
            );

            document.addEventListener(
                "keydown",
                handleEscape
            );
        }

        return () => {

            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };

    }, [dropdownOpen]);

    // Logout functionality
    async function handleLogout() {

        if (loggingOut) return;

        try {

            setLoggingOut(true);

            setError("");

            await logoutAdmin();

            setDropdownOpen(false);

            navigate(
                "/admin/login",
                { replace: true }
            );

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Logout failed. Please try again."
            );

        } finally {

            setLoggingOut(false);
        }
    }

    return (

        <header className="sticky top-0 z-30
                           border-b border-slate-200
                           bg-white/95 backdrop-blur-md">

            <div className="flex h-20 items-center
                            justify-between gap-3
                            px-4 sm:px-6">

                {/* Left Navbar Section */}

                <div className="flex min-w-0
                                items-center gap-3">

                    {/* Mobile Menu Button */}

                    <button
                        type="button"
                        onClick={onOpenMobile}
                        aria-label="Open mobile navigation"
                        aria-expanded={mobileOpen}
                        aria-controls="admin-sidebar"
                        className="rounded-xl border
                                   border-slate-200 p-2.5
                                   text-slate-600
                                   transition
                                   hover:bg-red-50
                                   hover:text-red-600
                                   lg:hidden"
                    >

                        <Menu className="h-5 w-5" />

                    </button>

                    {/* Desktop Collapse Button */}

                    <button
                        type="button"
                        onClick={onToggleSidebar}
                        aria-label={
                            collapsed
                                ? "Expand sidebar"
                                : "Collapse sidebar"
                        }
                        aria-expanded={!collapsed}
                        aria-controls="admin-sidebar"
                        className="hidden rounded-xl
                                   border border-slate-200
                                   p-2.5 text-slate-600
                                   transition
                                   hover:bg-red-50
                                   hover:text-red-600
                                   lg:flex"
                    >

                        {collapsed ? (

                            <PanelLeftOpen
                                className="h-5 w-5"
                            />

                        ) : (

                            <PanelLeftClose
                                className="h-5 w-5"
                            />

                        )}

                    </button>

                    {/* Page Title */}

                    <div className="min-w-0">

                        <h1 className="truncate text-base
                                       font-bold text-slate-900
                                       sm:text-xl">

                            {currentTitle}

                        </h1>

                        <p className="hidden text-xs
                                      text-slate-500 sm:block">

                            FoodKart Administration

                        </p>

                    </div>

                </div>

                {/* Right Navbar Section */}

                <div className="flex shrink-0
                                items-center gap-3">

                    {/* Admin Role Indicator */}

                    <div className="hidden items-center
                                    gap-2 rounded-full
                                    bg-green-50 px-3 py-2
                                    text-xs font-medium
                                    text-green-700 xl:flex">

                        <ShieldCheck
                            className="h-4 w-4"
                        />

                        Administrator

                    </div>

                    {/* Profile Dropdown */}

                    <div
                        ref={dropdownRef}
                        className="relative"
                    >

                        {/* Profile Button */}

                        <button
                            ref={profileButtonRef}
                            type="button"
                            onClick={() =>
                                setDropdownOpen(
                                    (previous) => !previous
                                )
                            }
                            aria-expanded={dropdownOpen}
                            aria-controls="admin-profile-panel"
                            aria-label="Admin profile options"
                            className="flex items-center
                                       gap-3 rounded-xl
                                       border border-slate-200
                                       p-1.5 transition
                                       hover:border-red-200
                                       hover:bg-red-50
                                       sm:px-3 sm:py-2"
                        >

                            {/* Admin Avatar */}

                            <div className="flex h-10 w-10
                                            shrink-0 items-center
                                            justify-center
                                            rounded-xl bg-red-100
                                            font-bold text-red-600">

                                {initials}

                            </div>

                            {/* Admin Information */}

                            <div className="hidden max-w-36
                                            text-left md:block">

                                <p className="truncate text-sm
                                              font-semibold
                                              text-slate-900">

                                    {admin?.fullName || "Admin"}

                                </p>

                                <p className="text-xs
                                              text-slate-500">

                                    Administrator

                                </p>

                            </div>

                            <ChevronDown
                                className={`
                                    h-4 w-4 text-slate-500
                                    transition-transform

                                    ${dropdownOpen
                                        ? "rotate-180"
                                        : ""}
                                `}
                            />

                        </button>

                        {/* Dropdown Panel */}

                        {dropdownOpen && (

                            <div
                                id="admin-profile-panel"
                                className="absolute right-0
                                           top-full mt-3 w-64
                                           max-w-[calc(100vw-2rem)]
                                           overflow-hidden
                                           rounded-2xl border
                                           border-slate-200
                                           bg-white shadow-xl"
                            >

                                {/* Profile Details */}

                                <div className="border-b
                                                border-slate-100
                                                bg-slate-50 p-4">

                                    <div className="flex
                                                    items-center
                                                    gap-3">

                                        <div className="flex h-11
                                                        w-11 shrink-0
                                                        items-center
                                                        justify-center
                                                        rounded-xl
                                                        bg-red-100
                                                        text-red-600">

                                            <UserRound
                                                className="h-6 w-6"
                                            />

                                        </div>

                                        <div className="min-w-0">

                                            <p className="truncate
                                                          text-sm
                                                          font-semibold
                                                          text-slate-900">

                                                {admin?.fullName ||
                                                    "Administrator"}

                                            </p>

                                            <p className="truncate
                                                          text-xs
                                                          text-slate-500">

                                                {admin?.email}

                                            </p>

                                        </div>

                                    </div>

                                </div>

                                {/* Dropdown Links */}

                                <div className="space-y-1 p-2">

                                    <Link
                                        to="/admin/settings"
                                        onClick={() =>
                                            setDropdownOpen(false)
                                        }
                                        className="flex items-center
                                                   gap-3 rounded-xl
                                                   px-3 py-3 text-sm
                                                   text-slate-600
                                                   transition
                                                   hover:bg-slate-50
                                                   hover:text-red-600"
                                    >

                                        <Settings
                                            className="h-4 w-4"
                                        />

                                        Account Settings

                                    </Link>

                                </div>

                                {/* Logout Error */}

                                {error && (

                                    <div
                                        role="alert"
                                        className="mx-3 mb-3
                                                   flex items-start
                                                   gap-2 rounded-lg
                                                   bg-red-50 p-3
                                                   text-xs text-red-600"
                                    >

                                        <AlertCircle
                                            className="h-4 w-4
                                                       shrink-0"
                                        />

                                        {error}

                                    </div>

                                )}

                                {/* Logout Button */}

                                <div className="border-t
                                                border-slate-100 p-2">

                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        disabled={loggingOut}
                                        className="flex w-full
                                                   items-center
                                                   gap-3 rounded-xl
                                                   px-3 py-3 text-sm
                                                   font-medium
                                                   text-red-600
                                                   transition
                                                   hover:bg-red-50
                                                   disabled:opacity-60
                                                   disabled:cursor-not-allowed"
                                    >

                                        {loggingOut ? (

                                            <LoaderCircle
                                                className="h-4 w-4
                                                           animate-spin"
                                            />

                                        ) : (

                                            <LogOut
                                                className="h-4 w-4"
                                            />

                                        )}

                                        {loggingOut
                                            ? "Logging out..."
                                            : "Sign Out"}

                                    </button>

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            </div>

        </header>
    );
}