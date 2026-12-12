import {
    useState,
    useEffect,
    useCallback,
    useRef
} from "react";

import {
    Users,
    Store,
    Utensils,
    ShoppingBag,
    Clock3,
    PackageCheck,
    XCircle,
    IndianRupee,
    RefreshCw,
    ShieldCheck,
    AlertCircle,
    CalendarDays
} from "lucide-react";

import { useAdmin } from "../../context/AdminContext";

import adminApi from "../../services/adminApi";

import StatCard from
    "../../components/admin/StatCard";

import OrderChart from
    "../../components/admin/OrderChart";

import RecentOrdersTable from
    "../../components/admin/RecentOrdersTable";

// Format currency
function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        maximumFractionDigits: 2

    }).format(Number(amount) || 0);
}

// Format last updated time
function formatTime(date) {

    if (!date) return "Not updated yet";

    return date.toLocaleTimeString(
        "en-IN",
        {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZone: "Asia/Kolkata"
        }
    );
}

// Dashboard loading skeleton
function DashboardSkeleton() {

    return (

        <div
            role="status"
            aria-label="Loading dashboard"
            className="space-y-6 animate-pulse"
        >

            <span className="sr-only">
                Loading dashboard statistics
            </span>

            {/* Welcome Skeleton */}

            <div className="h-40 rounded-3xl
                            bg-slate-200" />

            {/* Statistics Skeleton */}

            <div className="grid grid-cols-1
                            gap-5 sm:grid-cols-2
                            xl:grid-cols-4">

                {Array.from({ length: 8 }).map(
                    (_, index) => (

                        <div
                            key={index}
                            className="rounded-2xl
                                       border border-slate-200
                                       bg-white p-5"
                        >

                            <div className="h-12 w-12
                                            rounded-xl
                                            bg-slate-200" />

                            <div className="mt-5 h-4
                                            w-28 rounded
                                            bg-slate-200" />

                            <div className="mt-3 h-8
                                            w-20 rounded
                                            bg-slate-200" />

                            <div className="mt-4 h-3
                                            w-full rounded
                                            bg-slate-100" />

                        </div>

                    )
                )}

            </div>

            {/* Charts Skeleton */}

            <div className="grid grid-cols-1
                            gap-6 xl:grid-cols-2">

                <div className="h-80 rounded-2xl
                                bg-slate-200" />

                <div className="h-80 rounded-2xl
                                bg-slate-200" />

            </div>

            {/* Table Skeleton */}

            <div className="rounded-2xl
                            border border-slate-200
                            bg-white p-6">

                <div className="mb-6 h-6
                                w-40 rounded
                                bg-slate-200" />

                {Array.from({ length: 5 }).map(
                    (_, index) => (

                        <div
                            key={index}
                            className="mb-4 h-12
                                       rounded-lg
                                       bg-slate-100"
                        />

                    )
                )}

            </div>

        </div>
    );
}

export default function AdminDashboard() {

    // Admin authentication information
    const {
        admin,
        clearAdminSession
    } = useAdmin();

    // Dashboard states
    const [dashboardData, setDashboardData] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [lastUpdated, setLastUpdated] =
        useState(null);

    // Store current request controller
    const requestRef = useRef(null);

    // Store latest context callback
    const clearSessionRef =
        useRef(clearAdminSession);

    useEffect(() => {

        clearSessionRef.current =
            clearAdminSession;

    }, [clearAdminSession]);

    // Fetch dashboard statistics
    const fetchDashboard = useCallback(
        async (isRefresh = false) => {

            // Cancel any previous request
            requestRef.current?.abort();

            const controller =
                new AbortController();

            requestRef.current = controller;

            try {

                setError("");

                if (isRefresh) {

                    setRefreshing(true);

                } else {

                    setLoading(true);
                }

                // Call backend API
                const response =
                    await adminApi.get(
                        "/admin/stats",
                        {
                            signal: controller.signal
                        }
                    );

                if (controller.signal.aborted) {
                    return;
                }

                // Validate API response
                if (
                    !response.data?.success ||
                    !response.data?.stats
                ) {

                    throw new Error(
                        "Invalid dashboard response"
                    );
                }

                // Store API data
                setDashboardData(response.data);

                // Update last refresh time
                setLastUpdated(new Date());

            } catch (error) {

                // Ignore cancelled requests
                if (
                    controller.signal.aborted ||
                    error.code === "ERR_CANCELED"
                ) {

                    return;
                }

                const status =
                    error.response?.status;

                // Handle invalid admin session
                if (
                    status === 401 ||
                    status === 403
                ) {

                    clearSessionRef.current();

                    return;
                }

                // Handle other API errors
                setError(

                    error.response?.data?.message ||

                    (
                        error.request
                            ? "Unable to connect to the server. Please try again."
                            : error.message ||
                              "Failed to load dashboard statistics."
                    )
                );

            } finally {

                // Only update the current request
                if (
                    requestRef.current === controller &&
                    !controller.signal.aborted
                ) {

                    setLoading(false);

                    setRefreshing(false);
                }
            }
        },
        []
    );

    // Fetch dashboard data on component mount
    useEffect(() => {

        fetchDashboard();

        return () => {

            requestRef.current?.abort();

        };

    }, [fetchDashboard]);

    // Initial loading state
    if (loading && !dashboardData) {

        return <DashboardSkeleton />;
    }

    // Error state when no data is available
    if (error && !dashboardData) {

        return (

            <div className="flex min-h-[60vh]
                            items-center
                            justify-center">

                <div className="w-full max-w-lg
                                rounded-3xl border
                                border-red-100
                                bg-white p-10
                                text-center shadow-sm">

                    <div className="mx-auto mb-5
                                    flex h-16 w-16
                                    items-center
                                    justify-center
                                    rounded-2xl
                                    bg-red-50
                                    text-red-600">

                        <AlertCircle
                            className="h-8 w-8"
                        />

                    </div>

                    <h2 className="text-xl font-bold
                                   text-slate-900">

                        Unable to load dashboard

                    </h2>

                    <p role="alert"
                       className="mt-3 text-sm
                                  text-slate-500">

                        {error}

                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            fetchDashboard()
                        }
                        className="mt-6 inline-flex
                                   items-center gap-2
                                   rounded-xl bg-red-600
                                   px-5 py-3 text-sm
                                   font-semibold
                                   text-white
                                   hover:bg-red-700"
                    >

                        <RefreshCw
                            className="h-4 w-4"
                        />

                        Try Again

                    </button>

                </div>

            </div>
        );
    }

    // Extract API data
    const stats =
        dashboardData?.stats || {};

    const recentOrders =
        Array.isArray(dashboardData?.recentOrders)
            ? dashboardData.recentOrders
            : [];

    const orderStatusData =
        Array.isArray(dashboardData?.orderStatusData)
            ? dashboardData.orderStatusData
            : [];

    // Statistics card configuration
    const statCards = [
        {
            title: "Total Customers",
            value: stats.totalCustomers,
            icon: Users,
            color: "blue",
            description:
                "Registered customer accounts"
        },
        {
            title: "Food Partners",
            value: stats.totalFoodPartners,
            icon: Store,
            color: "purple",
            description:
                "Registered restaurant partners"
        },
        {
            title: "Food Items",
            value: stats.totalFoodItems,
            icon: Utensils,
            color: "orange",
            description:
                "Food items listed on the platform"
        },
        {
            title: "Total Orders",
            value: stats.totalOrders,
            icon: ShoppingBag,
            color: "cyan",
            description:
                "All customer order records"
        },
        {
            title: "Pending Orders",
            value: stats.pendingOrders,
            icon: Clock3,
            color: "amber",
            description:
                "Orders awaiting fulfillment"
        },
        {
            title: "Delivered Orders",
            value: stats.deliveredOrders,
            icon: PackageCheck,
            color: "green",
            description:
                "Successfully delivered orders"
        },
        {
            title: "Cancelled Orders",
            value: stats.cancelledOrders,
            icon: XCircle,
            color: "red",
            description:
                "Orders marked as cancelled"
        },
        {
            title: "Delivered Order Value",
            value: formatCurrency(
                stats.totalRevenue
            ),
            icon: IndianRupee,
            color: "green",
            description:
                "Gross value of delivered orders"
        }
    ];

    return (

        <div className="min-w-0 space-y-6">

            {/* Dashboard Page Header */}

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-4">

                <div>

                    <h2 className="text-2xl font-bold
                                   tracking-tight
                                   text-slate-900
                                   sm:text-3xl">

                        Dashboard Overview

                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-500">

                        Monitor your platform performance.

                    </p>

                </div>

                <button
                    type="button"
                    onClick={() =>
                        fetchDashboard(true)
                    }
                    disabled={refreshing}
                    className="inline-flex items-center
                               gap-2 rounded-xl
                               bg-red-600 px-5 py-3
                               text-sm font-semibold
                               text-white shadow-sm
                               transition
                               hover:bg-red-700
                               disabled:cursor-not-allowed
                               disabled:opacity-60"
                >

                    <RefreshCw className={`
                        h-4 w-4

                        ${refreshing
                            ? "animate-spin"
                            : ""}
                    `} />

                    {refreshing
                        ? "Refreshing..."
                        : "Refresh Data"}

                </button>

            </div>

            {/* Refresh Error Banner */}

            {error && dashboardData && (

                <div
                    role="alert"
                    className="flex items-start
                               gap-3 rounded-xl
                               border border-red-200
                               bg-red-50 p-4
                               text-sm text-red-700"
                >

                    <AlertCircle
                        className="h-5 w-5 shrink-0"
                    />

                    <div>

                        <p>{error}</p>

                        <p className="mt-1 text-xs">

                            Showing the last successfully
                            loaded dashboard data.

                        </p>

                    </div>

                </div>

            )}

            {/* Welcome Banner */}

            <section className="relative overflow-hidden
                                rounded-3xl
                                bg-gradient-to-br
                                from-red-600
                                via-red-700
                                to-red-900
                                p-6 text-white
                                shadow-lg sm:p-8">

                {/* Decorative Background */}

                <div className="pointer-events-none
                                absolute -right-16
                                -top-24 h-72 w-72
                                rounded-full
                                bg-white/10" />

                <div className="pointer-events-none
                                absolute -bottom-24
                                right-24 h-56 w-56
                                rounded-full
                                bg-white/5" />

                <div className="relative">

                    <div className="mb-4 inline-flex
                                    items-center gap-2
                                    rounded-full
                                    bg-white/15
                                    px-3 py-2
                                    text-xs font-medium">

                        <ShieldCheck
                            className="h-4 w-4"
                        />

                        FoodKart Administration

                    </div>

                    <h2 className="text-2xl font-bold
                                   sm:text-3xl">

                        Welcome back,{" "}

                        {admin?.fullName || "Admin"}!

                    </h2>

                    <p className="mt-3 max-w-xl
                                  text-sm leading-relaxed
                                  text-red-100">

                        Manage customers, food partners,
                        orders and platform performance
                        from one powerful workspace.

                    </p>

                    <div className="mt-5 flex
                                    items-center gap-2
                                    text-xs text-red-100">

                        <CalendarDays
                            className="h-4 w-4"
                        />

                        {new Date().toLocaleDateString(
                            "en-IN",
                            {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                                timeZone: "Asia/Kolkata"
                            }
                        )}

                    </div>

                </div>

            </section>

            {/* Statistics Section */}

            <section>

                <div className="mb-4 flex flex-wrap
                                items-center
                                justify-between gap-2">

                    <h3 className="text-lg font-bold
                                   text-slate-900">

                        Platform Statistics

                    </h3>

                    <p
                        aria-live="polite"
                        className="text-xs text-slate-500"
                    >

                        Last updated:{" "}

                        {formatTime(lastUpdated)}

                    </p>

                </div>

                <div className="grid grid-cols-1
                                gap-5 sm:grid-cols-2
                                xl:grid-cols-4">

                    {statCards.map((card) => (

                        <StatCard
                            key={card.title}
                            {...card}
                        />

                    ))}

                </div>

            </section>

            {/* Order Analytics */}

            <section>

                <h3 className="mb-4 text-lg
                               font-bold
                               text-slate-900">

                    Order Analytics

                </h3>

                <OrderChart
                    data={orderStatusData}
                />

            </section>

            {/* Recent Orders */}

            <RecentOrdersTable
                orders={recentOrders}
            />

        </div>
    );
}