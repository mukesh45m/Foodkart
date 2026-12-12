
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import {
    getOrderStatusLabel,
    getPaymentLabel,
} from "../utils/orderStatus";
import formatCurrency from "../utils/formatCurrency";
import api from "../services/api";

function MyOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchOrders = async () => {
            try {
                const response = await api.get("/orders/my-orders");

                if (isMounted) {
                    setOrders(response.data.orders || []);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Unable to load your order history."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchOrders();

        return () => {
            isMounted = false;
        };
    }, []);

    // ORDER STATUS COLORS
    const getStatusStyle = (status) => {
        switch (status) {
            case "pending":
            case "placed":
            case "pending_payment":
                return "bg-yellow-50 text-yellow-700 border-yellow-200";

            case "confirmed":
            case "accepted":
                return "bg-blue-50 text-blue-700 border-blue-200";

            case "preparing":
                return "bg-orange-50 text-orange-700 border-orange-200";

            case "ready":
                return "bg-purple-50 text-purple-700 border-purple-200";

            case "out_for_delivery":
                return "bg-indigo-50 text-indigo-700 border-indigo-200";

            case "delivered":
            case "completed":
                return "bg-green-50 text-green-700 border-green-200";

            case "cancelled":
            case "rejected":
            case "payment_failed":
                return "bg-red-50 text-red-700 border-red-200";

            default:
                return "bg-gray-50 text-gray-600 border-gray-200";
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">

                {/* BREADCRUMB */}
                <div className="mb-7 flex items-center gap-2 text-sm text-gray-500">

                    <Link
                        to="/"
                        className="font-medium hover:text-rose-600"
                    >
                        Home
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-rose-600">
                        My Orders
                    </span>

                </div>

                {/* PAGE HEADING */}
                <header className="mb-10">

                    <span className="inline-flex rounded-full bg-rose-100 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-600">
                        📦 Your Food Journey
                    </span>

                    <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                        My Orders
                    </h1>

                    <p className="mt-3 text-gray-500">
                        Track your current orders and revisit your
                        favorite food memories.
                    </p>

                </header>

                {/* LOADING STATE */}
                {loading && (
                    <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl bg-white p-10 shadow-sm">

                        <div className="mb-5 h-12 w-12 animate-spin rounded-full border-4 border-rose-100 border-t-rose-600" />

                        <p className="font-semibold text-gray-600">
                            Loading your orders...
                        </p>

                    </div>
                )}

                {/* ERROR STATE */}
                {!loading && error && (
                    <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
                    >

                        <span className="text-4xl">⚠️</span>

                        <h2 className="mt-3 text-lg font-bold text-red-700">
                            Unable to load orders
                        </h2>

                        <p className="mt-2 text-sm text-red-600">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-5 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700"
                        >
                            Try Again
                        </button>

                    </div>
                )}

                {/* EMPTY ORDER HISTORY */}
                {!loading && !error && orders.length === 0 && (
                    <section className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-xl shadow-gray-200/50">

                        <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-rose-50 text-7xl">
                            📦
                        </div>

                        <h2 className="mt-7 text-3xl font-extrabold text-gray-900">
                            No orders yet!
                        </h2>

                        <p className="mx-auto mt-4 max-w-sm leading-7 text-gray-500">
                            Your delicious food journey starts here.
                            Place your first order and it will appear
                            in your order history.
                        </p>

                        <Link
                            to="/"
                            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700"
                        >
                            🍽️ Explore Food →
                        </Link>

                    </section>
                )}

                {/* ORDER HISTORY */}
                {!loading && !error && orders.length > 0 && (
                    <section>

                        {/* ORDER COUNT */}
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

                            <h2 className="text-xl font-extrabold text-gray-900">
                                Order History
                            </h2>

                            <span className="rounded-full bg-rose-100 px-4 py-2 text-xs font-bold text-rose-600">
                                {orders.length} Orders
                            </span>

                        </div>

                        {/* ORDER CARDS */}
                        <div className="grid gap-6 md:grid-cols-2">

                            {orders.map((order) => (
                                <article
                                    key={order._id}
                                    className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                                >

                                    {/* CARD HEADER */}
                                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/70 p-5 sm:p-6">

                                        <div className="flex min-w-0 items-center gap-3">

                                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-3xl">
                                                🏪
                                            </span>

                                            <div className="min-w-0">

                                                <h2 className="break-words text-lg font-extrabold text-gray-900">
                                                    {order.restaurantName ||
                                                        "Restaurant"}
                                                </h2>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {new Date(
                                                        order.createdAt
                                                    ).toLocaleString("en-IN")}
                                                </p>

                                            </div>

                                        </div>

                                        {/* ORDER STATUS */}
                                        <span
                                            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                                                order.status
                                            )}`}
                                        >
                                            {getOrderStatusLabel(order.status)}
                                        </span>

                                    </div>

                                    {/* CARD CONTENT */}
                                    <div className="flex flex-1 flex-col p-5 sm:p-6">

                                        {/* ORDER ID */}
                                        <div className="mb-5">

                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Order Reference
                                            </p>

                                            <p className="mt-1 break-all text-sm font-medium text-gray-700">
                                                #{order._id}
                                            </p>

                                        </div>

                                        {/* ORDER ITEMS */}
                                        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">

                                            <h3 className="mb-4 text-sm font-bold text-gray-900">
                                                🍽️ Ordered Items
                                            </h3>

                                            <div className="space-y-3">

                                                {(order.items || []).map(
                                                    (item, index) => (
                                                        <div
                                                            key={
                                                                item._id ||
                                                                `${order._id}-${index}`
                                                            }
                                                            className="flex items-center justify-between gap-3"
                                                        >

                                                            <span className="min-w-0 break-words text-sm text-gray-600">
                                                                {item.name}
                                                            </span>

                                                            <span className="shrink-0 rounded-lg bg-white px-3 py-1 text-xs font-bold text-gray-700 shadow-sm">
                                                                × {item.quantity}
                                                            </span>

                                                        </div>
                                                    )
                                                )}

                                            </div>

                                        </div>

                                        {/* PAYMENT INFORMATION */}
                                        <div className="mt-5 flex items-center gap-3 rounded-xl bg-orange-50 p-4">

                                            <span className="text-2xl">
                                                {order.paymentMethod === "cod"
                                                    ? "💵"
                                                    : "💳"}
                                            </span>

                                            <div>

                                                <p className="text-xs text-gray-500">
                                                    Payment Information
                                                </p>

                                                <p className="mt-1 text-sm font-bold text-gray-800">
                                                    {getPaymentLabel(order)}
                                                </p>

                                            </div>

                                        </div>

                                        {/* GRAND TOTAL */}
                                        <div className="mt-auto pt-6">

                                            <div className="flex items-center justify-between gap-3 border-t border-dashed border-gray-200 pt-5">

                                                <span className="text-sm font-semibold text-gray-500">
                                                    Total Amount
                                                </span>

                                                <strong className="text-2xl font-extrabold text-rose-600">
                                                    {formatCurrency(
                                                        order.grandTotal
                                                    )}
                                                </strong>

                                            </div>

                                            {/* TRACK ORDER BUTTON */}
                                            <Link
                                                to={`/my-orders/${order._id}`}
                                                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-100 transition hover:bg-rose-700"
                                            >
                                                📍 Order Details & Tracking →
                                            </Link>

                                        </div>

                                    </div>

                                </article>
                            ))}

                        </div>

                        {/* CONTINUE BROWSING */}
                        <div className="mt-10 text-center">

                            <Link
                                to="/"
                                className="inline-flex rounded-xl border border-rose-200 bg-white px-7 py-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
                            >
                                ← Continue Exploring Food
                            </Link>

                        </div>

                    </section>
                )}

            </main>

            {/* FOOTER */}
            <footer className="mt-10 bg-gray-950 px-5 py-8 text-center text-white">

                <h2 className="text-2xl font-extrabold">
                    FoodKart
                    <span className="text-rose-500">.</span>
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                    Good Food, Good Mood.
                </p>

                <p className="mt-4 text-xs text-gray-500">
                    © {new Date().getFullYear()} FoodKart.
                    All rights reserved.
                </p>

            </footer>

        </div>
    );
}

export default MyOrders;
