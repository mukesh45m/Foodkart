import { useState } from "react";

import {
    Link,
    Navigate,
    useNavigate
} from "react-router-dom";

import {
    UtensilsCrossed,
    ShieldCheck,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Users,
    Store,
    ShoppingBag,
    BarChart3
} from "lucide-react";

import { useAdmin } from "../../context/AdminContext";

export default function AdminLogin() {

    const navigate = useNavigate();

    const {
        loginAdmin,
        isAuthenticated,
        loading
    } = useAdmin();

    // Form states
    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [error, setError] = useState("");

    // Platform features
    const features = [
        {
            icon: Users,
            title: "Customer Management"
        },
        {
            icon: Store,
            title: "Restaurant Management"
        },
        {
            icon: ShoppingBag,
            title: "Order Management"
        },
        {
            icon: BarChart3,
            title: "Business Analytics"
        }
    ];

    // Handle login form submission
    async function handleSubmit(e) {

        e.preventDefault();

        if (isSubmitting) return;

        setError("");

        // Validate form fields
        if (!email.trim() || !password) {

            setError(
                "Please enter your email and password."
            );

            return;
        }

        // Validate email
        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email.trim())) {

            setError(
                "Please enter a valid email address."
            );

            return;
        }

        try {

            setIsSubmitting(true);

            await loginAdmin({
                email: email.trim().toLowerCase(),
                password
            });

            navigate(
                "/admin/dashboard",
                { replace: true }
            );

        } catch (error) {

            if (error.response?.status === 429) {

                setError(
                    "Too many login attempts. Please try again later."
                );

            } else if (!error.response) {

                setError(
                    "Unable to connect to the server. Please try again."
                );

            } else {

                setError(
                    error.response?.data?.message ||
                    "Login failed. Please try again."
                );
            }

        } finally {

            setIsSubmitting(false);
        }
    }

    // Check existing admin session
    if (loading) {

        return (
            <div className="flex min-h-screen items-center
                            justify-center bg-slate-50">

                <div className="text-center">

                    <LoaderCircle
                        className="mx-auto h-9 w-9
                                   animate-spin text-red-600"
                    />

                    <p className="mt-4 text-sm text-slate-500">
                        Checking admin session...
                    </p>

                </div>

            </div>
        );
    }

    // Redirect already authenticated admin
    if (isAuthenticated) {

        return (
            <Navigate
                to="/admin/dashboard"
                replace
            />
        );
    }

    return (

        <main className="min-h-screen bg-slate-50
                         lg:grid lg:grid-cols-2">

            {/* Left Branding Section */}

            <section className="relative hidden overflow-hidden
                                bg-gradient-to-br from-red-600
                                via-red-700 to-red-950
                                p-12 text-white lg:flex
                                lg:flex-col lg:justify-between">

                {/* Background Decorations */}

                <div className="pointer-events-none absolute
                                -right-32 -top-32 h-96 w-96
                                rounded-full bg-white/10" />

                <div className="pointer-events-none absolute
                                -bottom-32 -left-24 h-96 w-96
                                rounded-full bg-white/5" />

                {/* Logo */}

                <div className="relative flex items-center gap-3">

                    <div className="rounded-2xl bg-white/15 p-3">

                        <UtensilsCrossed
                            className="h-7 w-7"
                        />

                    </div>

                    <div>

                        <h1 className="text-2xl font-bold">
                            FoodKart
                        </h1>

                        <p className="text-sm text-red-200">
                            Administration Portal
                        </p>

                    </div>

                </div>

                {/* Main Branding Content */}

                <div className="relative max-w-xl py-12">

                    <div className="mb-6 inline-flex items-center
                                    gap-2 rounded-full border
                                    border-white/20 bg-white/10
                                    px-4 py-2 text-sm">

                        <ShieldCheck className="h-4 w-4" />

                        Secure Admin Workspace

                    </div>

                    <h2 className="text-4xl font-bold leading-tight
                                   xl:text-5xl">

                        Manage your platform
                        with confidence.

                    </h2>

                    <p className="mt-5 text-lg leading-relaxed
                                  text-red-100">

                        One powerful workspace for managing
                        customers, restaurants, orders and
                        business performance.

                    </p>

                    {/* Feature Cards */}

                    <div className="mt-10 grid grid-cols-2 gap-4">

                        {features.map(
                            ({ icon: Icon, title }) => (

                                <div
                                    key={title}
                                    className="flex items-center
                                               gap-3 rounded-xl
                                               border border-white/15
                                               bg-white/10 p-4
                                               backdrop-blur-sm"
                                >

                                    <Icon className="h-5 w-5
                                                     shrink-0" />

                                    <span className="text-sm
                                                     font-medium">

                                        {title}

                                    </span>

                                </div>
                            )
                        )}

                    </div>

                </div>

                {/* Branding Footer */}

                <div className="relative flex items-center gap-2
                                text-sm text-red-200">

                    <CheckCircle2 className="h-4 w-4" />

                    Built for better platform management

                </div>

            </section>

            {/* Right Login Section */}

            <section className="flex min-h-screen flex-col
                                items-center justify-center
                                px-5 py-10 sm:px-10">

                <div className="w-full max-w-md">

                    {/* Back to Website */}

                    <Link
                        to="/"
                        className="mb-8 inline-flex items-center
                                   gap-2 text-sm font-medium
                                   text-slate-500 transition
                                   hover:text-red-600"
                    >

                        <ArrowLeft className="h-4 w-4" />

                        Back to website

                    </Link>

                    {/* Mobile Logo */}

                    <div className="mb-6 flex items-center
                                    gap-2 text-red-600 lg:hidden">

                        <UtensilsCrossed className="h-7 w-7" />

                        <span className="text-2xl font-bold">

                            FoodKart

                        </span>

                    </div>

                    {/* Login Card */}

                    <div className="rounded-3xl border
                                    border-slate-200 bg-white
                                    p-6 shadow-xl shadow-slate-200/50
                                    sm:p-10">

                        {/* Header */}

                        <div className="mb-8">

                            <div className="mb-5 flex h-14 w-14
                                            items-center justify-center
                                            rounded-2xl bg-red-50
                                            text-red-600">

                                <ShieldCheck className="h-8 w-8" />

                            </div>

                            <h2 className="text-3xl font-bold
                                           tracking-tight
                                           text-slate-900">

                                Welcome back

                            </h2>

                            <p className="mt-2 text-sm
                                          leading-relaxed
                                          text-slate-500">

                                Sign in to your FoodKart
                                admin dashboard.

                            </p>

                        </div>

                        {/* Error Message */}

                        {error && (

                            <div
                                role="alert"
                                className="mb-6 flex items-start
                                           gap-3 rounded-xl border
                                           border-red-200 bg-red-50
                                           p-4 text-sm text-red-700"
                            >

                                <AlertCircle
                                    className="mt-0.5 h-5 w-5
                                               shrink-0"
                                />

                                <p>{error}</p>

                            </div>
                        )}

                        {/* Login Form */}

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-6"
                        >

                            {/* Email Field */}

                            <div>

                                <label
                                    htmlFor="admin-email"
                                    className="mb-2 block text-sm
                                               font-semibold
                                               text-slate-700"
                                >

                                    Email address

                                </label>

                                <div className="relative">

                                    <Mail className="absolute
                                                     left-4 top-1/2
                                                     h-5 w-5
                                                     -translate-y-1/2
                                                     text-slate-400" />

                                    <input
                                        id="admin-email"
                                        type="email"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        placeholder="admin@example.com"
                                        autoComplete="username"
                                        required
                                        disabled={isSubmitting}
                                        className="w-full rounded-xl
                                                   border border-slate-200
                                                   bg-slate-50 py-3.5
                                                   pl-12 pr-4 text-sm
                                                   text-slate-900
                                                   outline-none transition
                                                   focus:border-red-500
                                                   focus:ring-4
                                                   focus:ring-red-100
                                                   disabled:opacity-60"
                                    />

                                </div>

                            </div>

                            {/* Password Field */}

                            <div>

                                <label
                                    htmlFor="admin-password"
                                    className="mb-2 block text-sm
                                               font-semibold
                                               text-slate-700"
                                >

                                    Password

                                </label>

                                <div className="relative">

                                    <LockKeyhole
                                        className="absolute left-4
                                                   top-1/2 h-5 w-5
                                                   -translate-y-1/2
                                                   text-slate-400"
                                    />

                                    <input
                                        id="admin-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(
                                                e.target.value
                                            )
                                        }
                                        placeholder="Enter your password"
                                        autoComplete="current-password"
                                        required
                                        disabled={isSubmitting}
                                        className="w-full rounded-xl
                                                   border border-slate-200
                                                   bg-slate-50 py-3.5
                                                   pl-12 pr-12 text-sm
                                                   text-slate-900
                                                   outline-none transition
                                                   focus:border-red-500
                                                   focus:ring-4
                                                   focus:ring-red-100
                                                   disabled:opacity-60"
                                    />

                                    {/* Password Visibility */}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(
                                                (prev) => !prev
                                            )
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        aria-pressed={showPassword}
                                        className="absolute right-4
                                                   top-1/2
                                                   -translate-y-1/2
                                                   text-slate-400
                                                   transition
                                                   hover:text-red-600"
                                    >

                                        {showPassword ? (

                                            <EyeOff
                                                className="h-5 w-5"
                                            />

                                        ) : (

                                            <Eye
                                                className="h-5 w-5"
                                            />
                                        )}

                                    </button>

                                </div>

                            </div>

                            {/* Submit Button */}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex w-full items-center
                                           justify-center gap-3
                                           rounded-xl bg-red-600
                                           px-5 py-3.5 text-sm
                                           font-semibold text-white
                                           shadow-lg shadow-red-600/20
                                           transition
                                           hover:bg-red-700
                                           focus-visible:outline-none
                                           focus-visible:ring-4
                                           focus-visible:ring-red-200
                                           disabled:cursor-not-allowed
                                           disabled:opacity-60"
                            >

                                {isSubmitting ? (

                                    <>

                                        <LoaderCircle
                                            className="h-5 w-5
                                                       animate-spin"
                                        />

                                        Signing in...

                                    </>

                                ) : (

                                    <>

                                        Sign in to Dashboard

                                        <ArrowRight
                                            className="h-5 w-5"
                                        />

                                    </>

                                )}

                            </button>

                        </form>

                        {/* Security Information */}

                        <div className="mt-8 flex items-center
                                        justify-center gap-2
                                        border-t border-slate-100
                                        pt-6 text-xs text-slate-500">

                            <LockKeyhole className="h-4 w-4" />

                            Authorized administrators only

                        </div>

                    </div>

                    {/* Footer */}

                    <p className="mt-8 text-center text-xs
                                  text-slate-400">

                        © {new Date().getFullYear()} FoodKart.
                        All rights reserved.

                    </p>

                </div>

            </section>

        </main>
    );
}