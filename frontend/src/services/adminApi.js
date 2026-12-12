import axios from "axios";

// Custom admin session event
export const ADMIN_SESSION_EXPIRED =
    "admin:session-expired";

// Backend API URL
const API_URL =
    import.meta.env.VITE_API_URL ||
    "/api";

// Create separate Axios instance
const adminApi = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json"
    }
});

// Request interceptor
adminApi.interceptors.request.use(
    (config) => {

        return config;

    },
    (error) => {

        return Promise.reject(error);

    }
);

// Response interceptor
adminApi.interceptors.response.use(

    // Successful response
    (response) => {

        return response;

    },

    // Failed response
    (error) => {

        // Ignore cancelled requests
        if (error.code === "ERR_CANCELED") {
            return Promise.reject(error);
        }

        const status = error.response?.status;

        const requestUrl =
            error.config?.url || "";

        const isLoginRequest =
            requestUrl.split("?")[0]
                .endsWith("/admin/login");

        // Handle expired or invalid session
        if (
            status === 401 &&
            !isLoginRequest
        ) {

            window.dispatchEvent(
                new Event(ADMIN_SESSION_EXPIRED)
            );

        }

        return Promise.reject(error);

    }
);

export default adminApi;