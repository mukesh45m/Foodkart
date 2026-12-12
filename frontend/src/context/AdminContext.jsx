import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef
} from "react";

import adminApi, {
    ADMIN_SESSION_EXPIRED
} from "../services/adminApi";

// Create context
const AdminContext = createContext(null);

// Admin provider
export function AdminProvider({ children }) {

    const [admin, setAdmin] = useState(null);

    const [loading, setLoading] = useState(true);

    const [sessionError, setSessionError] =
        useState("");

    const sessionVersion = useRef(0);

    // Clear local admin session
    const clearAdminSession = useCallback(() => {

        sessionVersion.current += 1;

        setAdmin(null);

        setLoading(false);

    }, []);

    // Check existing admin session
    const checkAdminSession = useCallback(
        async (signal) => {

            const version = sessionVersion.current;

            try {

                setLoading(true);

                setSessionError("");

                const response = await adminApi.get(
                    "/admin/me",
                    { signal }
                );

                if (
                    signal?.aborted ||
                    version !== sessionVersion.current
                ) {
                    return;
                }

                if (
                    response.data?.success &&
                    response.data?.admin
                ) {

                    setAdmin(response.data.admin);

                } else {

                    setAdmin(null);

                }

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    signal?.aborted ||
                    version !== sessionVersion.current
                ) {
                    return;
                }

                setAdmin(null);

                const status = error.response?.status;

                if (status !== 401 && status !== 403) {

                    setSessionError(
                        "Unable to verify admin session. Please try again."
                    );

                }

            } finally {

                if (
                    !signal?.aborted &&
                    version === sessionVersion.current
                ) {

                    setLoading(false);

                }

            }
        },
        []
    );

    // Admin login
    const loginAdmin = async (credentials) => {

        sessionVersion.current += 1;

        const version = sessionVersion.current;

        setSessionError("");

        setLoading(false);

        const response = await adminApi.post(
            "/admin/login",
            credentials
        );

        if (
            !response.data?.success ||
            !response.data?.admin
        ) {

            throw new Error("Admin login failed");

        }

        if (version !== sessionVersion.current) {

            throw new Error(
                "Login session changed. Please try again."
            );

        }

        setAdmin(response.data.admin);

        return response.data;

    };

    // Admin logout
    const logoutAdmin = async () => {

        try {

            const response = await adminApi.post(
                "/admin/logout"
            );

            if (!response.data?.success) {

                throw new Error("Logout failed");

            }

            clearAdminSession();

            setSessionError("");

            return response.data;

        } catch (error) {

            throw error;

        }

    };

    // Listen for session expiration
    useEffect(() => {

        function handleSessionExpired() {

            clearAdminSession();

        }

        window.addEventListener(
            ADMIN_SESSION_EXPIRED,
            handleSessionExpired
        );

        return () => {

            window.removeEventListener(
                ADMIN_SESSION_EXPIRED,
                handleSessionExpired
            );

        };

    }, [clearAdminSession]);

    useEffect(() => {

        const controller = new AbortController();
        let active = true;

        async function refreshAdminProfile() {

            try {

                const response = await adminApi.get(
                    "/admin/profile",
                    {
                        signal: controller.signal
                    }
                );

                if (
                    active &&
                    response.data?.success &&
                    response.data?.admin
                ) {
                    setAdmin(response.data.admin);
                }

            } catch (error) {

                if (
                    active &&
                    error.code !== "ERR_CANCELED"
                ) {
                    console.error(
                        "Unable to refresh admin profile"
                    );
                }

            }

        }

        window.addEventListener(
            "admin-profile-updated",
            refreshAdminProfile
        );

        return () => {

            active = false;
            controller.abort();

            window.removeEventListener(
                "admin-profile-updated",
                refreshAdminProfile
            );

        };

    }, []);

    // Verify session on initial page load
    useEffect(() => {

        const controller = new AbortController();

        checkAdminSession(controller.signal);

        return () => {

            controller.abort();

        };

    }, [checkAdminSession]);

    // Context values
    const value = {
        admin,
        loading,
        sessionError,
        isAuthenticated: Boolean(admin),
        loginAdmin,
        logoutAdmin,
        clearAdminSession,
        checkAdminSession
    };

    return (

        <AdminContext.Provider value={value}>

            {children}

        </AdminContext.Provider>

    );

}

// Custom hook
export function useAdmin() {

    const context = useContext(AdminContext);

    if (!context) {

        throw new Error(
            "useAdmin must be used inside AdminProvider"
        );

    }

    return context;

}