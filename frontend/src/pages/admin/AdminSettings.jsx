
import { useEffect, useState } from "react";

import {
    UserRound,
    Pencil,
    LockKeyhole,
    ShieldCheck,
    Eye,
    EyeOff,
    Save,
    LogOut,
    LoaderCircle,
    AlertCircle,
    CheckCircle2
} from "lucide-react";

import adminApi from "../../services/adminApi";

const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-4 py-3 text-sm outline-none " +
    "focus:border-red-500 focus:ring-2 focus:ring-red-100";

const buttonClass =
    "inline-flex items-center justify-center gap-2 " +
    "rounded-xl bg-red-600 px-5 py-3 text-sm " +
    "font-semibold text-white hover:bg-red-700 " +
    "disabled:cursor-not-allowed disabled:opacity-50";


// ========================================
// DATE FORMATTER
// ========================================

function formatDate(value) {

    if (!value) return "Not available";

    return new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short"
    });

}


// ========================================
// PASSWORD INPUT
// ========================================

function PasswordInput({
    label,
    value,
    onChange,
    autoComplete,
    required = true
}) {

    const [visible, setVisible] = useState(false);

    return (

        <label className="block">

            <span className="mb-2 block text-sm
                             font-medium text-slate-700">
                {label}
            </span>

            <div className="relative">

                <input
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={event =>
                        onChange(event.target.value)
                    }
                    required={required}
                    autoComplete={autoComplete}
                    className={`${inputClass} pr-12`}
                />

                <button
                    type="button"
                    aria-label={
                        visible
                            ? "Hide password"
                            : "Show password"
                    }
                    onClick={() =>
                        setVisible(previous => !previous)
                    }
                    className="absolute right-4 top-1/2
                               -translate-y-1/2
                               text-slate-400
                               hover:text-slate-700"
                >

                    {visible
                        ? <EyeOff size={18} />
                        : <Eye size={18} />
                    }

                </button>

            </div>

        </label>

    );

}


// ========================================
// SECTION CARD
// ========================================

function SettingsCard({
    title,
    description,
    icon: Icon,
    children
}) {

    return (

        <section className="rounded-2xl border
                            border-slate-200
                            bg-white p-5 shadow-sm
                            md:p-7">

            <div className="flex items-start gap-4">

                <div className="rounded-xl
                                bg-red-50 p-3
                                text-red-600">

                    <Icon size={23} />

                </div>

                <div>

                    <h2 className="text-lg font-semibold
                                   text-slate-900">
                        {title}
                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-500">
                        {description}
                    </p>

                </div>

            </div>

            <div className="mt-6">
                {children}
            </div>

        </section>

    );

}


// ========================================
// MAIN SETTINGS COMPONENT
// ========================================

export default function AdminSettings() {


    const [admin, setAdmin] = useState(null);
    const [openForm, setOpenForm] = useState(null);

    function toggleForm(form) {
        if (saving) return;
        setProfile({
            fullName: admin.fullName || "",
            email: admin.email || "",
            currentPassword: ""
        });
        setPasswords({
            currentPassword: "",
            newPassword: "",
            confirmPassword: ""
        });
        setError("");
        setSuccess("");
        setOpenForm(form);
    }

    const [profile, setProfile] = useState({
        fullName: "",
        email: "",
        currentPassword: ""
    });

    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loadError, setLoadError] = useState("");
    const [confirmLogout, setConfirmLogout] = useState(false);


// ========================================
// FETCH PROFILE
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchProfile() {

            try {

                setLoading(true);

                const response = await adminApi.get(
                    "/admin/profile",
                    {
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                const data = response.data.admin;

                setAdmin(data);

                setProfile({
                    fullName: data.fullName || "",
                    email: data.email || "",
                    currentPassword: ""
                });

            } catch (error) {

                if (!controller.signal.aborted) {

                    setLoadError(
                        error.response?.data?.message ||
                        "Unable to load admin profile"
                    );

                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }

        fetchProfile();

        return () => controller.abort();

    }, []);


// ========================================
// SESSION RESET
// ========================================

    function redirectToLogin() {

        // Reload the application to reset in-memory
        // AdminContext after server session revocation.

        window.location.replace("/admin/login");

    }


// ========================================
// UPDATE PROFILE
// ========================================

    async function handleProfileUpdate(event) {

        event.preventDefault();

        if (saving) return;

        setError("");
        setSuccess("");

        try {

            setSaving("profile");

            const response = await adminApi.patch(
                "/admin/profile",
                profile
            );

            if (response.data.requiresLogin) {

                redirectToLogin();

                return;

            }

            setAdmin(response.data.admin);

            setProfile({
                fullName: response.data.admin.fullName,
                email: response.data.admin.email,
                currentPassword: ""
            });

            setSuccess(response.data.message);
            setOpenForm(null);

            window.dispatchEvent(
                new Event("admin-profile-updated")
            );

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Failed to update profile"
            );

        } finally {

            setSaving("");

        }

    }


// ========================================
// CHANGE PASSWORD
// ========================================

    async function handlePasswordChange(event) {

        event.preventDefault();

        if (saving) return;

        setError("");
        setSuccess("");

        if (passwords.newPassword.length < 12) {

            setError(
                "New password must contain at least 12 characters"
            );

            return;

        }

        if (
            new TextEncoder()
                .encode(passwords.newPassword).length > 72
        ) {

            setError("New password exceeds 72 UTF-8 bytes");

            return;

        }

        if (
            passwords.newPassword !==
            passwords.confirmPassword
        ) {

            setError("New passwords do not match");

            return;

        }

        try {

            setSaving("password");

            await adminApi.patch(
                "/admin/change-password",
                passwords
            );

            setPasswords({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            redirectToLogin();

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Unable to change password"
            );

        } finally {

            setSaving("");

        }

    }


// ========================================
// LOGOUT ALL DEVICES
// ========================================

    async function handleLogoutAll() {

        if (saving) return;

        setError("");
        setSuccess("");

        try {

            setSaving("logout");

            await adminApi.post(
                "/admin/logout-all"
            );

            redirectToLogin();

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Unable to logout from all devices"
            );

            setConfirmLogout(false);

        } finally {

            setSaving("");

        }

    }


// ========================================
// LOADING STATE
// ========================================

    if (loading) {

        return (

            <div className="space-y-6">

                <div className="h-16 w-64 animate-pulse
                                rounded-xl bg-slate-200" />

                {[1, 2, 3].map(item => (

                    <div
                        key={item}
                        className="h-64 animate-pulse
                                   rounded-2xl bg-slate-200"
                    />

                ))}

            </div>

        );

    }


// ========================================
// ERROR STATE
// ========================================

    if (loadError || !admin) {

        return (

            <div className="rounded-2xl border
                            border-red-200 bg-red-50
                            p-8 text-center">

                <AlertCircle
                    size={40}
                    className="mx-auto text-red-600"
                />

                <p className="mt-4 text-red-700">
                    {loadError || "Admin profile unavailable"}
                </p>

                <button
                    onClick={() => window.location.reload()}
                    className={`${buttonClass} mt-4`}
                >
                    Try Again
                </button>

            </div>

        );

    }

    const emailChanged =
        profile.email.trim().toLowerCase() !== admin.email;


// ========================================
// SETTINGS UI
// ========================================

    return (

        <div className="mx-auto max-w-5xl space-y-6">

            {/* HEADER */}

            <header>

                <p className="text-sm font-medium
                              text-red-600">
                    Account Management
                </p>

                <h1 className="mt-1 text-3xl
                               font-bold text-slate-900">
                    Settings
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Manage your administrator profile,
                    password and active sessions.
                </p>

            </header>


            {/* ALERTS */}

            {error && (

                <div
                    role="alert"
                    className="flex items-center gap-3
                               rounded-xl border
                               border-red-200 bg-red-50
                               p-4 text-sm text-red-700"
                >

                    <AlertCircle size={20} />

                    {error}

                </div>

            )}

            {success && (

                <div
                    role="status"
                    className="flex items-center gap-3
                               rounded-xl border
                               border-green-200 bg-green-50
                               p-4 text-sm text-green-700"
                >

                    <CheckCircle2 size={20} />

                    {success}

                </div>

            )}


            {/* PROFILE CARD */}

            <SettingsCard
                title="Personal Information"
                description="Update your administrator name and email."
                icon={UserRound}
            >

                <div className="mb-6 flex flex-wrap
                                items-center gap-4
                                rounded-xl bg-slate-50 p-4">

                    <div className="flex h-16 w-16
                                    items-center justify-center
                                    rounded-full bg-red-100
                                    text-2xl font-bold
                                    text-red-600">

                        {admin.fullName?.charAt(0)
                            .toUpperCase() || "A"}

                    </div>

                    <div className="min-w-0">

                        <h3 className="font-semibold
                                       text-slate-900">
                            {admin.fullName}
                        </h3>

                        <p className="break-all text-sm
                                      text-slate-500">
                            {admin.email}
                        </p>

                        <span className="mt-2 inline-block
                                         rounded-full
                                         bg-green-100
                                         px-3 py-1 text-xs
                                         font-medium
                                         text-green-700">
                            Active Administrator
                        </span>

                    </div>

                </div>

                {openForm === "profile" ? (
                <form
                    onSubmit={handleProfileUpdate}
                    className="space-y-5"
                >

                    <div className="grid gap-5
                                    md:grid-cols-2">

                        <label>

                            <span className="mb-2 block
                                             text-sm font-medium
                                             text-slate-700">
                                Full Name
                            </span>

                            <input
                                type="text"
                                required
                                minLength={2}
                                maxLength={80}
                                autoComplete="name"
                                value={profile.fullName}
                                onChange={event =>
                                    setProfile(previous => ({
                                        ...previous,
                                        fullName: event.target.value
                                    }))
                                }
                                className={inputClass}
                            />

                        </label>

                        <label>

                            <span className="mb-2 block
                                             text-sm font-medium
                                             text-slate-700">
                                Email Address
                            </span>

                            <input
                                type="email"
                                required
                                maxLength={254}
                                autoComplete="email"
                                value={profile.email}
                                onChange={event =>
                                    setProfile(previous => ({
                                        ...previous,
                                        email: event.target.value
                                    }))
                                }
                                className={inputClass}
                            />

                        </label>

                    </div>

                    {emailChanged && (

                        <div className="space-y-3">

                            <PasswordInput
                                label="Confirm Current Password"
                                value={profile.currentPassword}
                                autoComplete="current-password"
                                onChange={value =>
                                    setProfile(previous => ({
                                        ...previous,
                                        currentPassword: value
                                    }))
                                }
                            />

                            <p className="text-xs
                                          text-amber-700">
                                Changing your email will
                                terminate existing admin sessions.
                            </p>

                        </div>

                    )}

                    <div className="flex justify-end gap-3">

                        <button type="button" disabled={Boolean(saving)}
                            onClick={() => toggleForm(null)}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={Boolean(saving)}
                            className={buttonClass}
                        >

                            {saving === "profile"

                                ? <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                  />

                                : <Save size={18} />

                            }

                            {saving === "profile"
                                ? "Saving..."
                                : "Save Changes"}

                        </button>

                    </div>

                </form>
                ) : (
                    <div className="space-y-5">
                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <p className="text-sm text-slate-500">Full Name</p>
                                <p className="mt-1 font-medium text-slate-900">{admin.fullName}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Email Address</p>
                                <p className="mt-1 break-all font-medium text-slate-900">{admin.email}</p>
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <button type="button" disabled={Boolean(saving)}
                                onClick={() => toggleForm("profile")}
                                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                                <Pencil size={16} /> Edit Profile
                            </button>
                        </div>
                    </div>
                )}

            </SettingsCard>


            {/* CHANGE PASSWORD */}

            <SettingsCard
                title="Change Password"
                description="Choose a strong and unique password."
                icon={LockKeyhole}
            >

                {openForm === "password" ? (
                <form
                    onSubmit={handlePasswordChange}
                    className="space-y-5"
                >

                    <PasswordInput
                        label="Current Password"
                        value={passwords.currentPassword}
                        autoComplete="current-password"
                        onChange={value =>
                            setPasswords(previous => ({
                                ...previous,
                                currentPassword: value
                            }))
                        }
                    />

                    <div className="grid gap-5
                                    md:grid-cols-2">

                        <PasswordInput
                            label="New Password"
                            value={passwords.newPassword}
                            autoComplete="new-password"
                            onChange={value =>
                                setPasswords(previous => ({
                                    ...previous,
                                    newPassword: value
                                }))
                            }
                        />

                        <PasswordInput
                            label="Confirm New Password"
                            value={passwords.confirmPassword}
                            autoComplete="new-password"
                            onChange={value =>
                                setPasswords(previous => ({
                                    ...previous,
                                    confirmPassword: value
                                }))
                            }
                        />

                    </div>

                    <div className="rounded-xl
                                    bg-slate-50 p-4
                                    text-xs text-slate-600
                                    leading-6">

                        <p>
                            Use at least 12 characters.
                        </p>

                        <p>
                            Avoid reused or easily guessed passwords.
                        </p>

                        <p>
                            Changing your password will
                            log you out from all devices.
                        </p>

                    </div>

                    <div className="flex justify-end gap-3">

                        <button type="button" disabled={Boolean(saving)}
                            onClick={() => toggleForm(null)}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={Boolean(saving)}
                            className={buttonClass}
                        >

                            {saving === "password"

                                ? <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                  />

                                : <LockKeyhole size={18} />

                            }

                            {saving === "password"
                                ? "Updating..."
                                : "Update Password"}

                        </button>

                    </div>

                </form>
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium text-slate-700">Password</p>
                            <p className="mt-1 tracking-widest text-slate-500">••••••••••••</p>
                            <p className="mt-2 text-xs text-slate-500">Last changed: {formatDate(admin.passwordChangedAt)}</p>
                        </div>
                        <button type="button" disabled={Boolean(saving)}
                            onClick={() => toggleForm("password")}
                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                            <LockKeyhole size={16} /> Change Password
                        </button>
                    </div>
                )}

            </SettingsCard>


            {/* ACCOUNT SECURITY */}

            <SettingsCard
                title="Account Security"
                description="View account and authentication information."
                icon={ShieldCheck}
            >

                <div className="divide-y divide-slate-100">

                    {[
                        ["Account Role", "Administrator"],
                        ["Account Status",
                            admin.isActive ? "Active" : "Inactive"],
                        ["Last Login",
                            formatDate(admin.lastLogin)],
                        ["Password Last Changed",
                            formatDate(admin.passwordChangedAt)],
                        ["Account Created",
                            formatDate(admin.createdAt)],
                        ["Session Type",
                            "HTTP-only Cookie"]
                    ].map(([label, value]) => (

                        <div
                            key={label}
                            className="flex flex-wrap
                                       justify-between
                                       gap-2 py-4 text-sm"
                        >

                            <span className="text-slate-500">
                                {label}
                            </span>

                            <span className="font-medium
                                             text-slate-900">
                                {value}
                            </span>

                        </div>

                    ))}

                </div>

            </SettingsCard>


            {/* SESSION MANAGEMENT */}

            <SettingsCard
                title="Session Management"
                description="Terminate all active administrator sessions."
                icon={LogOut}
            >

                {!confirmLogout ? (

                    <button
                        type="button"
                        disabled={Boolean(saving)}
                        onClick={() => setConfirmLogout(true)}
                        className="flex items-center gap-2
                                   rounded-xl border
                                   border-red-200
                                   px-5 py-3 text-sm
                                   font-semibold text-red-600
                                   hover:bg-red-50
                                   disabled:opacity-50"
                    >

                        <LogOut size={18} />

                        Logout from All Devices

                    </button>

                ) : (

                    <div className="rounded-xl
                                    border border-red-200
                                    bg-red-50 p-5">

                        <h3 className="font-semibold
                                       text-red-700">
                            Terminate all sessions?
                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-600">

                            You will be logged out from
                            this browser and all other devices.

                        </p>

                        <div className="mt-4 flex
                                        flex-wrap gap-3">

                            <button
                                type="button"
                                disabled={Boolean(saving)}
                                onClick={() =>
                                    setConfirmLogout(false)
                                }
                                className="rounded-xl border
                                           bg-white px-5 py-3
                                           text-sm font-medium"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={Boolean(saving)}
                                onClick={handleLogoutAll}
                                className={buttonClass}
                            >

                                {saving === "logout"

                                    ? <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                      />

                                    : <LogOut size={18} />

                                }

                                Confirm Logout

                            </button>

                        </div>

                    </div>

                )}

            </SettingsCard>

            <p className="pb-5 text-center
                          text-xs text-slate-400">

                FoodKart Admin Portal · Account Settings

            </p>

        </div>

    );

}
