
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import {
    getOrderStatusLabel,
    getPartnerStatusActions,
    getPaymentLabel,
} from "../utils/orderStatus";
import formatCurrency from "../utils/formatCurrency";
import api from "../services/api";

function ReceivedOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [updatingOrderId, setUpdatingOrderId] = useState("");
    const [filter, setFilter] = useState("all");

    // FETCH RECEIVED ORDERS
    useEffect(() => {
        let isMounted = true;

        const fetchOrders = async () => {
            try {
                const response = await api.get(
                    "/orders/partner/orders"
                );

                if (isMounted) {
                    setOrders(response.data.orders || []);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Unable to load received orders."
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

    // UPDATE ORDER STATUS
    const updateStatus = async (order, status) => {
        if (updatingOrderId) return;

        if (
            status === "rejected" &&
            !window.confirm("Reject this order?")
        ) {
            return;
        }

        setUpdatingOrderId(order._id);
        setError("");
        setNotice("");

        try {
            const response = await api.patch(
                `/orders/partner/orders/${order._id}/status`,
                { status }
            );

            setOrders((currentOrders) =>
                currentOrders.map((currentOrder) =>
                    currentOrder._id === order._id
                        ? {
                              ...currentOrder,
                              status: response.data.order.status,
                          }
                        : currentOrder
                )
            );

            setNotice("Order status updated successfully.");

        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Unable to update order status."
            );
        } finally {
            setUpdatingOrderId("");
        }
    };

    // ORDER STATUS COLORS
    const getStatusStyle = (status) => {
        switch (status) {
            case "pending":
            case "placed":
            case "payment_pending":
                return "border-yellow-200 bg-yellow-50 text-yellow-700";

            case "accepted":
            case "confirmed":
                return "border-blue-200 bg-blue-50 text-blue-700";

            case "preparing":
                return "border-orange-200 bg-orange-50 text-orange-700";

            case "ready":
                return "border-purple-200 bg-purple-50 text-purple-700";

            case "out_for_delivery":
                return "border-indigo-200 bg-indigo-50 text-indigo-700";

            case "delivered":
            case "completed":
                return "border-green-200 bg-green-50 text-green-700";

            case "cancelled":
            case "rejected":
            case "payment_failed":
                return "border-red-200 bg-red-50 text-red-700";

            default:
                return "border-gray-200 bg-gray-50 text-gray-600";
        }
    };

    // ORDER STATISTICS
    const completedStatuses = ["delivered", "completed"];

    const closedStatuses = [
        "delivered",
        "completed",
        "cancelled",
        "rejected",
        "payment_failed",
    ];

    const totalOrders = orders.length;

    const activeOrders = orders.filter(
        (order) => !closedStatuses.includes(order.status)
    ).length;

    const completedOrders = orders.filter(
        (order) => completedStatuses.includes(order.status)
    ).length;

    const completedOrderValue = orders
        .filter((order) =>
            completedStatuses.includes(order.status)
        )
        .reduce(
            (total, order) =>
                total + (Number(order.grandTotal) || 0),
            0
        );

    // FILTER ORDERS
    const filteredOrders = orders.filter((order) => {
        if (filter === "all") return true;

        if (filter === "active") {
            return !closedStatuses.includes(order.status);
        }

        if (filter === "completed") {
            return completedStatuses.includes(order.status);
        }

        if (filter === "cancelled") {
            return [
                "cancelled",
                "rejected",
                "payment_failed",
            ].includes(order.status);
        }

        return true;
    });

    const statistics = [
        {
            icon: "📦",
            label: "Total Orders",
            value: totalOrders,
            color: "bg-rose-100 text-rose-600",
        },
        {
            icon: "⏳",
            label: "Active Orders",
            value: activeOrders,
            color: "bg-orange-100 text-orange-600",
        },
        {
            icon: "✓",
            label: "Completed Orders",
            value: completedOrders,
            color: "bg-green-100 text-green-600",
        },
        {
            icon: "₹",
            label: "Completed Order Value",
            value: formatCurrency(completedOrderValue),
            color: "bg-blue-100 text-blue-600",
        },
    ];

    const filters = [
        { value: "all", label: "All Orders" },
        { value: "active", label: "Active Orders" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled / Failed" },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">

                {/* BREADCRUMB */}
                <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-gray-500">

                    <Link
                        to="/partner/dashboard"
                        className="font-medium hover:text-rose-600"
                    >
                        Dashboard
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-rose-600">
                        Received Orders
                    </span>

                </div>

                {/* DASHBOARD HEADER */}
                <header className="relative mb-9 overflow-hidden rounded-3xl bg-gradient-to-r from-gray-950 via-gray-900 to-rose-950 p-7 text-white shadow-xl sm:p-10">

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl"
                    />

                    <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

                        <div>
                            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-300">
                                🏪 Food Partner
                            </span>

                            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
                                Received Orders
                            </h1>

                            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">
                                Manage customer orders, review delivery
                                details and update order progress from
                                one place.
                            </p>
                        </div>

                        <Link
                            to="/partner/dashboard"
                            className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 py-4 text-sm font-bold text-white transition hover:bg-white/20"
                        >
                            ← Back to Dashboard
                        </Link>

                    </div>
                </header>

                {/* ORDER STATISTICS */}
                <section
                    aria-label="Order statistics"
                    className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
                >

                    {statistics.map((stat) => (
                        <article
                            key={stat.label}
                            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md"
                        >

                            <span
                                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl font-bold ${stat.color}`}
                            >
                                {stat.icon}
                            </span>

                            <p className="mt-5 break-words text-3xl font-extrabold text-gray-900">
                                {loading ? "—" : stat.value}
                            </p>

                            <p className="mt-2 text-sm font-medium text-gray-500">
                                {stat.label}
                            </p>

                        </article>
                    ))}

                </section>

                {/* ERROR MESSAGE */}
                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
                    >
                        <span className="text-xl">⚠️</span>
                        {error}
                    </div>
                )}

                {/* SUCCESS MESSAGE */}
                {notice && (
                    <div
                        role="status"
                        className="mb-6 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
                    >
                        <span className="text-xl">✓</span>
                        {notice}
                    </div>
                )}

                {/* LOADING STATE */}
                {loading && (
                    <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl bg-white p-10 shadow-sm">

                        <div className="mb-5 h-12 w-12 animate-spin rounded-full border-4 border-rose-100 border-t-rose-600" />

                        <p className="font-semibold text-gray-600">
                            Loading received orders...
                        </p>

                    </div>
                )}

                {/* EMPTY ORDERS */}
                {!loading && !error && orders.length === 0 && (
                    <section className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-xl shadow-gray-200/50">

                        <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-rose-50 text-7xl">
                            📦
                        </div>

                        <h2 className="mt-7 text-3xl font-extrabold text-gray-900">
                            No Orders Received Yet!
                        </h2>

                        <p className="mx-auto mt-4 max-w-sm leading-7 text-gray-500">
                            Customer orders for your restaurant will
                            appear here once they place an order.
                        </p>

                        <Link
                            to="/partner/dashboard"
                            className="mt-8 inline-flex rounded-xl bg-rose-600 px-8 py-4 text-sm font-bold text-white transition hover:bg-rose-700"
                        >
                            Back to Dashboard
                        </Link>

                    </section>
                )}

                {/* ORDER MANAGEMENT */}
                {!loading && orders.length > 0 && (
                    <section>

                        {/* SECTION HEADING */}
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

                            <div>
                                <h2 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
                                    Manage Orders
                                </h2>

                                <p className="mt-2 text-sm text-gray-500">
                                    Review and update customer orders.
                                </p>
                            </div>

                            <span className="rounded-full bg-rose-100 px-4 py-2 text-xs font-bold text-rose-600">
                                {filteredOrders.length} Orders
                            </span>

                        </div>

                        {/* ORDER FILTERS */}
                        <div className="mb-8 flex flex-wrap gap-3">

                            {filters.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    aria-pressed={filter === item.value}
                                    onClick={() => setFilter(item.value)}
                                    className={`rounded-full border px-5 py-3 text-sm font-bold transition ${
                                        filter === item.value
                                            ? "border-rose-600 bg-rose-600 text-white shadow-md shadow-rose-200"
                                            : "border-gray-200 bg-white text-gray-600 hover:border-rose-300 hover:text-rose-600"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}

                        </div>

                        {/* NO FILTER RESULTS */}
                        {filteredOrders.length === 0 && (
                            <div className="rounded-3xl border border-gray-100 bg-white p-12 text-center shadow-sm">

                                <div className="text-5xl">📋</div>

                                <h3 className="mt-4 text-xl font-extrabold text-gray-900">
                                    No Matching Orders
                                </h3>

                                <p className="mt-2 text-sm text-gray-500">
                                    There are no orders in this category.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setFilter("all")}
                                    className="mt-5 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700"
                                >
                                    View All Orders
                                </button>

                            </div>
                        )}

                        {/* ORDER CARDS */}
                        <div className="grid items-start gap-6 lg:grid-cols-2">

                            {filteredOrders.map((order) => {
                                const actions =
                                    getPartnerStatusActions(order.status);

                                return (
                                    <article
                                        key={order._id}
                                        className="min-w-0 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition hover:shadow-lg"
                                    >

                                        {/* ORDER CARD HEADER */}
                                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/70 p-5 sm:p-6">

                                            <div className="flex items-center gap-3">

                                                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-3xl">
                                                    📦
                                                </span>

                                                <div>
                                                    <h3 className="text-lg font-extrabold text-gray-900">
                                                        Order #
                                                        {order._id.slice(-8)}
                                                    </h3>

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
                                                {getOrderStatusLabel(
                                                    order.status
                                                )}
                                            </span>

                                        </div>

                                        {/* ORDER CONTENT */}
                                        <div className="space-y-5 p-5 sm:p-6">

                                            {/* CUSTOMER DETAILS */}
                                            <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4">

                                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-2xl">
                                                    👤
                                                </span>

                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Customer Name
                                                    </p>

                                                    <p className="mt-1 break-words font-bold text-gray-900">
                                                        {order.customer?.fullName ||
                                                            "Customer"}
                                                    </p>
                                                </div>

                                            </div>

                                            {/* PAYMENT DETAILS */}
                                            <div className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-4">

                                                <span className="text-3xl">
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

                                            {/* ORDERED FOOD ITEMS */}
                                            <section className="rounded-2xl border border-gray-100 p-4">

                                                <h4 className="mb-4 font-extrabold text-gray-900">
                                                    🍽️ Ordered Items
                                                </h4>

                                                <div className="divide-y divide-gray-100">

                                                    {(order.items || []).map(
                                                        (item, index) => (
                                                            <div
                                                                key={`${item.foodItem}-${index}`}
                                                                className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                                                            >

                                                                <div className="min-w-0">
                                                                    <p className="break-words text-sm font-bold text-gray-900">
                                                                        {item.name}
                                                                    </p>

                                                                    <p className="mt-1 text-xs text-gray-500">
                                                                        Quantity:{" "}
                                                                        {item.quantity}
                                                                    </p>
                                                                </div>

                                                                <strong className="shrink-0 text-sm font-bold text-rose-600">
                                                                    {formatCurrency(
                                                                        item.unitPrice *
                                                                        item.quantity
                                                                    )}
                                                                </strong>

                                                            </div>
                                                        )
                                                    )}

                                                </div>

                                            </section>

                                            {/* DELIVERY ADDRESS */}
                                            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">

                                                <h4 className="text-sm font-bold text-gray-900">
                                                    📍 Delivery Address
                                                </h4>

                                                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
                                                    {order.deliveryAddress}
                                                </p>

                                            </div>

                                            {/* ORDER TOTAL */}
                                            <div className="flex items-center justify-between gap-3 border-t border-dashed border-gray-200 pt-5">

                                                <span className="font-bold text-gray-700">
                                                    Grand Total
                                                </span>

                                                <strong className="text-2xl font-extrabold text-rose-600">
                                                    {formatCurrency(
                                                        order.grandTotal
                                                    )}
                                                </strong>

                                            </div>

                                            {/* ORDER STATUS ACTIONS */}
                                            {actions.length > 0 && (
                                                <div className="border-t border-gray-100 pt-5">

                                                    <p className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500">
                                                        Update Order Status
                                                    </p>

                                                    <div className="flex flex-wrap gap-3">

                                                        {actions.map((action) => (
                                                            <button
                                                                key={action.status}
                                                                type="button"
                                                                disabled={
                                                                    updatingOrderId !== ""
                                                                }
                                                                onClick={() =>
                                                                    updateStatus(
                                                                        order,
                                                                        action.status
                                                                    )
                                                                }
                                                                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                                                    action.destructive
                                                                        ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                                                                        : "bg-rose-600 text-white shadow-sm hover:bg-rose-700"
                                                                }`}
                                                            >

                                                                {updatingOrderId ===
                                                                order._id ? (
                                                                    <>
                                                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                                                                        Updating...
                                                                    </>
                                                                ) : (
                                                                    action.label
                                                                )}

                                                            </button>
                                                        ))}

                                                    </div>

                                                </div>
                                            )}

                                            {/* NO FURTHER ACTIONS */}
                                            {actions.length === 0 && (
                                                <div className="rounded-xl bg-gray-50 p-3 text-center text-xs font-medium text-gray-500">
                                                    No further status updates available.
                                                </div>
                                            )}

                                        </div>

                                    </article>
                                );
                            })}

                        </div>

                    </section>
                )}

            </main>

            {/* FOOTER */}
            <footer className="mt-12 bg-gray-950 px-5 py-9 text-center text-white">

                <h2 className="text-2xl font-extrabold">
                    FoodKart
                    <span className="text-rose-500">.</span>
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                    Empowering Restaurants. Delivering Happiness.
                </p>

                <p className="mt-4 text-xs text-gray-500">
                    © {new Date().getFullYear()} FoodKart.
                    All rights reserved.
                </p>

            </footer>

        </div>
    );
}

export default ReceivedOrders;
