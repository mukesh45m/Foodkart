
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import api from "../services/api";

function Register() {
    const [role, setRole] = useState("user");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const navigate = useNavigate();
    const { setAuthenticatedRole } = useAuth();

    const handleRegister = async (e) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        try {
            const endpoint =
                role === "user"
                    ? "/auth/register"
                    : "/auth/foodpartner/register";

            const body =
                role === "user"
                    ? {
                          fullName: name,
                          email,
                          password,
                      }
                    : {
                          name,
                          email,
                          password,
                      };

            await api.post(endpoint, body);

            setAuthenticatedRole(role);

            navigate("/");
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-white">

            {/* LEFT SIDE IMAGE */}
            <div className="relative hidden w-1/2 overflow-hidden lg:block">
                <img
                    src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85"
                    alt="Fresh and delicious food"
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />

                <div className="absolute bottom-16 left-12 right-12 text-white">
                    <span className="mb-5 inline-block rounded-full bg-white/20 px-5 py-2 text-sm font-semibold backdrop-blur-md">
                        🍽️ Join FoodKart
                    </span>

                    <h1 className="max-w-lg text-5xl font-extrabold leading-tight">
                        Your Food
                        <br />
                        Journey
                        <br />
                        <span className="text-orange-300">
                            Starts Here.
                        </span>
                    </h1>

                    <p className="mt-5 max-w-md text-lg leading-8 text-gray-200">
                        Discover amazing meals, explore new
                        flavors and enjoy easy food ordering.
                    </p>
                </div>
            </div>

            {/* RIGHT SIDE FORM */}
            <div className="flex w-full items-center justify-center bg-gradient-to-br from-rose-50 via-white to-orange-50 px-5 py-12 sm:px-8 lg:w-1/2">

                <div className="w-full max-w-md">

                    {/* LOGO */}
                    <Link
                        to="/"
                        className="mb-8 flex items-center justify-center gap-3"
                    >
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-600 text-2xl text-white shadow-lg shadow-rose-200">
                            🍽️
                        </span>

                        <span className="text-3xl font-extrabold tracking-tight text-gray-900">
                            FoodKart
                            <span className="text-rose-600">.</span>
                        </span>
                    </Link>

                    {/* REGISTER CARD */}
                    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-gray-200/60 sm:p-9">

                        <div className="mb-7 text-center">
                            <h2 className="text-3xl font-extrabold text-gray-900">
                                Create Account
                            </h2>

                            <p className="mt-2 text-sm text-gray-500">
                                Join FoodKart and start your journey.
                            </p>
                        </div>

                        {/* ROLE SELECTION */}
                        <div className="mb-7 grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setRole("user");
                                    setMessage("");
                                }}
                                className={`rounded-xl px-3 py-3 text-sm font-bold transition ${
                                    role === "user"
                                        ? "bg-white text-rose-600 shadow-sm"
                                        : "text-gray-500 hover:text-gray-800"
                                }`}
                            >
                                👤 User
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setRole("partner");
                                    setMessage("");
                                }}
                                className={`rounded-xl px-3 py-3 text-sm font-bold transition ${
                                    role === "partner"
                                        ? "bg-white text-rose-600 shadow-sm"
                                        : "text-gray-500 hover:text-gray-800"
                                }`}
                            >
                                🏪 Food Partner
                            </button>
                        </div>

                        <form
                            onSubmit={handleRegister}
                            className="space-y-5"
                        >
                            {/* NAME */}
                            <div>
                                <label
                                    htmlFor="register-name"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    {role === "user"
                                        ? "Full Name"
                                        : "Restaurant Name"}
                                </label>

                                <input
                                    id="register-name"
                                    type="text"
                                    placeholder={
                                        role === "user"
                                            ? "Enter your full name"
                                            : "Enter restaurant name"
                                    }
                                    value={name}
                                    onChange={(e) =>
                                        setName(e.target.value)
                                    }
                                    autoComplete={
                                        role === "user"
                                            ? "name"
                                            : "organization"
                                    }
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100"
                                />
                            </div>

                            {/* EMAIL */}
                            <div>
                                <label
                                    htmlFor="register-email"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Email Address
                                </label>

                                <input
                                    id="register-email"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    autoComplete="email"
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100"
                                />
                            </div>

                            {/* PASSWORD */}
                            <div>
                                <label
                                    htmlFor="register-password"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Create Password
                                </label>

                                <div className="relative">
                                    <input
                                        id="register-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        placeholder="Create your password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        autoComplete="new-password"
                                        required
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 pr-16 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-rose-600 hover:text-rose-700"
                                    >
                                        {showPassword ? "Hide" : "Show"}
                                    </button>
                                </div>
                            </div>

                            {/* ERROR MESSAGE */}
                            {message && (
                                <div
                                    role="alert"
                                    className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
                                >
                                    {message}
                                </div>
                            )}

                            {/* REGISTER BUTTON */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center rounded-xl bg-rose-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? "Creating Account..."
                                    : role === "user"
                                    ? "Create User Account →"
                                    : "Create Food Partner Account →"}
                            </button>
                        </form>

                        {/* LOGIN LINK */}
                        <p className="mt-7 text-center text-sm text-gray-500">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                className="font-bold text-rose-600 hover:text-rose-700"
                            >
                                Login
                            </Link>
                        </p>
                    </div>

                    <p className="mt-7 text-center text-xs text-gray-400">
                        © {new Date().getFullYear()} FoodKart.
                        All rights reserved.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Register;
