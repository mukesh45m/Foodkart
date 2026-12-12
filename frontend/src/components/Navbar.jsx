
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { useCart } from "../context/cart-context";
import api from "../services/api";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();

    const [menuOpen, setMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const { isAuthenticated, role, clearAuthentication } = useAuth();
    const { count } = useCart();

    const closeMenu = () => setMenuOpen(false);

    const logout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await api.get("/auth/logout");
            clearAuthentication();
            closeMenu();
            navigate("/login");
        } catch (error) {
            console.error(
                "Logout failed:",
                error.response?.data?.message || error.message
            );
        } finally {
            setLoggingOut(false);
        }
    };

    const navLinkClass = (path) =>
        `rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            location.pathname === path
                ? "bg-rose-50 text-rose-600"
                : "text-gray-600 hover:bg-rose-50 hover:text-rose-600"
        }`;

    return (
        <header className="relative z-50 w-full border-b border-gray-100 bg-white">
            <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">

                {/* LOGO */}
                <Link
                    to="/"
                    onClick={closeMenu}
                    className="flex shrink-0 items-center gap-3"
                >
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-600 text-2xl text-white shadow-md shadow-rose-200">
                        🍽️
                    </span>

                    <div className="flex flex-col">
                        <span className="text-2xl font-extrabold tracking-tight text-gray-900">
                            FoodKart
                            <span className="text-rose-600">.</span>
                        </span>

                        <span className="text-[10px] font-medium tracking-wide text-gray-500">
                            Eat Happy, Live Happy
                        </span>
                    </div>
                </Link>

                {/* DESKTOP NAVIGATION */}
                <nav className="hidden items-center gap-2 md:flex">
                    {role === "partner" &&
                    location.pathname === "/" ? (
                        <Link
                            to="/partner/dashboard"
                            className={navLinkClass("/partner/dashboard")}
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <Link to="/" className={navLinkClass("/")}>
                            Home
                        </Link>
                    )}

                    {isAuthenticated && role === "user" && (
                        <>
                            <Link
                                to="/my-orders"
                                className={navLinkClass("/my-orders")}
                            >
                                My Orders
                            </Link>

                            <Link
                                to="/cart"
                                className={`${navLinkClass("/cart")} flex items-center gap-2`}
                            >
                                <span>🛒 Cart</span>
                                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white">
                                    {count}
                                </span>
                            </Link>
                        </>
                    )}

                    {isAuthenticated && role === "partner" && (
                        <Link
                            to="/partner/orders"
                            className={navLinkClass("/partner/orders")}
                        >
                            Received Orders
                        </Link>
                    )}
                </nav>

                {/* DESKTOP AUTH BUTTONS */}
                <div className="hidden items-center gap-3 md:flex">
                    {isAuthenticated ? (
                        <button
                            type="button"
                            onClick={logout}
                            disabled={loggingOut}
                            className="rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loggingOut ? "Logging out..." : "Logout"}
                        </button>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="rounded-xl px-5 py-3 text-sm font-semibold text-gray-700 transition hover:text-rose-600"
                            >
                                Login
                            </Link>

                            <Link
                                to="/register"
                                className="rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-rose-700"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>

                {/* MOBILE MENU BUTTON */}
                <button
                    type="button"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-navigation"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 text-2xl text-gray-800 md:hidden"
                >
                    {menuOpen ? "✕" : "☰"}
                </button>
            </div>

            {/* MOBILE NAVIGATION */}
            {menuOpen && (
                <nav
                    id="mobile-navigation"
                    className="flex flex-col gap-2 border-t border-gray-100 bg-white px-5 py-5 shadow-lg md:hidden"
                >
                    {role === "partner" &&
                    location.pathname === "/" ? (
                        <Link
                            to="/partner/dashboard"
                            onClick={closeMenu}
                            className={navLinkClass("/partner/dashboard")}
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <Link
                            to="/"
                            onClick={closeMenu}
                            className={navLinkClass("/")}
                        >
                            Home
                        </Link>
                    )}

                    {isAuthenticated && role === "user" && (
                        <>
                            <Link
                                to="/my-orders"
                                onClick={closeMenu}
                                className={navLinkClass("/my-orders")}
                            >
                                My Orders
                            </Link>

                            <Link
                                to="/cart"
                                onClick={closeMenu}
                                className={navLinkClass("/cart")}
                            >
                                🛒 Cart ({count})
                            </Link>
                        </>
                    )}

                    {isAuthenticated && role === "partner" && (
                        <Link
                            to="/partner/orders"
                            onClick={closeMenu}
                            className={navLinkClass("/partner/orders")}
                        >
                            Received Orders
                        </Link>
                    )}

                    <div className="mt-3 border-t border-gray-100 pt-4">
                        {isAuthenticated ? (
                            <button
                                type="button"
                                onClick={logout}
                                disabled={loggingOut}
                                className="w-full rounded-xl bg-rose-600 px-5 py-3 font-bold text-white disabled:opacity-60"
                            >
                                {loggingOut ? "Logging out..." : "Logout"}
                            </button>
                        ) : (
                            <div className="flex flex-col gap-3">
                                <Link
                                    to="/login"
                                    onClick={closeMenu}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-center font-semibold text-gray-700"
                                >
                                    Login
                                </Link>

                                <Link
                                    to="/register"
                                    onClick={closeMenu}
                                    className="rounded-xl bg-rose-600 px-5 py-3 text-center font-bold text-white"
                                >
                                    Register
                                </Link>
                            </div>
                        )}
                    </div>
                </nav>
            )}
        </header>
    );
}

export default Navbar;
