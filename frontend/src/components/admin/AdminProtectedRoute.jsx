import {
    Navigate,
    Outlet
} from "react-router-dom";

import {
    LoaderCircle,
    ShieldCheck,
    AlertCircle,
    RefreshCw
} from "lucide-react";

import { useAdmin } from "../../context/AdminContext";

export default function AdminProtectedRoute({
    children
}) {

    const {
        admin,
        loading,
        sessionError,
        checkAdminSession
    } = useAdmin();

    // Verify session loading
    if (loading) {

        return (

            <div className="flex min-h-screen
                            items-center justify-center
                            bg-slate-50">

                <div className="text-center">

                    <div className="mx-auto mb-5
                                    flex h-16 w-16
                                    items-center
                                    justify-center
                                    rounded-2xl
                                    bg-red-100
                                    text-red-600">

                        <ShieldCheck size={32} />

                    </div>

                    <LoaderCircle
                        className="mx-auto h-7 w-7
                                   animate-spin
                                   text-red-600"
                    />

                    <h2 className="mt-4 text-lg
                                   font-semibold
                                   text-slate-900">

                        Verifying Admin Session

                    </h2>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Please wait...

                    </p>

                </div>

            </div>

        );

    }

    // Network or server error
    if (sessionError) {

        return (

            <div className="flex min-h-screen
                            items-center justify-center
                            bg-slate-50 p-5">

                <div className="w-full max-w-md
                                rounded-2xl bg-white
                                p-8 text-center shadow-sm">

                    <AlertCircle
                        className="mx-auto h-10 w-10
                                   text-red-600"
                    />

                    <h2 className="mt-4 text-xl
                                   font-bold">

                        Session Verification Failed

                    </h2>

                    <p className="mt-3 text-sm
                                  text-slate-500">

                        {sessionError}

                    </p>

                    <button
                        type="button"
                        onClick={() => checkAdminSession()}
                        className="mt-5 inline-flex
                                   items-center gap-2
                                   rounded-xl bg-red-600
                                   px-5 py-3 text-white"
                    >

                        <RefreshCw size={16} />

                        Try Again

                    </button>

                </div>

            </div>

        );

    }

    // Verify admin authorization
    if (
        !admin ||
        admin.role !== "admin" ||
        admin.isActive !== true
    ) {

        return (

            <Navigate
                to="/admin/login"
                replace
            />

        );

    }

    // Render protected content
    return children || <Outlet />;

}