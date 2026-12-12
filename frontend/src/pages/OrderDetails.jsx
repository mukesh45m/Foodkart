
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import OrderStatusTracker from "../components/OrderStatusTracker";
import { getPaymentLabel } from "../utils/orderStatus";
import formatCurrency from "../utils/formatCurrency";
import api from "../services/api";

function OrderDetails() {
    const { orderId } = useParams();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // FETCH ORDER DETAILS
    useEffect(() => {
        let isMounted = true;

        const fetchOrder = async () => {
            setLoading(true);
            setError("");
            setOrder(null);

            try {
                const response = await api.get(
                    `/orders/my-orders/${orderId}`
                );

                if (isMounted) {
                    setOrder(response.data.order);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Unable to load this order."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchOrder();

        return () => {
            isMounted = false;
        };
    }, [orderId]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">

                {/* BREADCRUMB */}
                <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-gray-500">

                    <Link
                        to="/"
                        className="font-medium hover:text-rose-600"
                    >
                        Home
                    </Link>

                    <span>/</span>

                    <Link
                        to="/my-orders"
                        className="font-medium hover:text-rose-600"
                    >
                        My Orders
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-rose-600">
                        Order Details
                    </span>

                </div>

                {/* LOADING STATE */}
                {loading && (
                    <div className="flex min-h-80 flex-col items-center justify-center rounded-3xl bg-white p-10 shadow-sm">

                        <div className="mb-5 h-12 w-12 animate-spin rounded-full border-4 border-rose-100 border-t-rose-600" />

                        <p className="font-semibold text-gray-600">
                            Loading order details...
                        </p>

                    </div>
                )}

                {/* ERROR MESSAGE */}
                {!loading && error && (
                    <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-red-50 p-6"
                    >

                        <p className="font-semibold text-red-700">
                            ⚠️ {error}
                        </p>

                        <Link
                            to="/my-orders"
                            className="mt-5 inline-flex rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700"
                        >
                            Back to My Orders
                        </Link>

                    </div>
                )}

                {/* ORDER NOT FOUND */}
                {!loading && !error && !order && (
                    <div className="rounded-3xl bg-white p-12 text-center shadow-sm">

                        <span className="text-6xl">📦</span>

                        <h2 className="mt-5 text-2xl font-extrabold">
                            Order Not Found
                        </h2>

                        <Link
                            to="/my-orders"
                            className="mt-6 inline-flex rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white hover:bg-rose-700"
                        >
                            View My Orders
                        </Link>

                    </div>
                )}

                {/* ORDER DETAILS */}
                {!loading && !error && order && (
                    <>

                        {/* ORDER HEADER */}
                        <header className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-gray-950 via-gray-900 to-rose-950 p-7 text-white shadow-xl sm:p-10">

                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl"
                            />

                            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

                                <div>

                                    <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-300">
                                        📦 Order Details
                                    </span>

                                    <h1 className="mt-5 break-words text-3xl font-extrabold sm:text-4xl">
                                        {order.restaurantName}
                                    </h1>

                                    <p className="mt-3 break-all text-sm text-gray-300">
                                        Order #{order._id}
                                    </p>

                                    <p className="mt-3 text-xs text-gray-400">
                                        Placed on{" "}
                                        {new Date(
                                            order.createdAt
                                        ).toLocaleString("en-IN")}
                                    </p>

                                </div>

                                <Link
                                    to="/my-orders"
                                    className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 py-4 text-sm font-bold text-white transition hover:bg-white/20"
                                >
                                    ← Back to My Orders
                                </Link>

                            </div>

                        </header>

                        {/* MAIN ORDER LAYOUT */}
                        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">

                            {/* LEFT SIDE */}
                            <div className="min-w-0 space-y-6">

                                {/* ORDER TRACKING */}
                                <OrderStatusTracker
                                    status={order.status}
                                />

                                {/* ORDERED ITEMS */}
                                <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                                    <div className="mb-6 flex items-center gap-4">

                                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-2xl">
                                            🍽️
                                        </span>

                                        <div>

                                            <h2 className="text-xl font-extrabold text-gray-900">
                                                Ordered Items
                                            </h2>

                                            <p className="mt-1 text-sm text-gray-500">
                                                {(order.items || []).length} food listings in your order
                                            </p>

                                        </div>

                                    </div>

                                    {/* FOOD ITEM LIST */}
                                    <div className="divide-y divide-gray-100">

                                        {(order.items || []).map(
                                            (item, index) => (

                                                <div
                                                    key={`${item.foodItem}-${index}`}
                                                    className="flex items-center justify-between gap-4 py-5"
                                                >

                                                    <div className="flex min-w-0 items-center gap-4">

                                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-3xl">
                                                            🍴
                                                        </div>

                                                        <div className="min-w-0">

                                                            <h3 className="break-words font-bold text-gray-900">
                                                                {item.name}
                                                            </h3>

                                                            <p className="mt-1 text-sm text-gray-500">
                                                                Quantity: {item.quantity}
                                                            </p>

                                                            <p className="mt-1 text-xs text-gray-400">
                                                                {formatCurrency(
                                                                    item.unitPrice
                                                                )}{" "}
                                                                per item
                                                            </p>

                                                        </div>

                                                    </div>

                                                    <strong className="shrink-0 text-base font-extrabold text-rose-600 sm:text-lg">
                                                        {formatCurrency(
                                                            item.unitPrice *
                                                            item.quantity
                                                        )}
                                                    </strong>

                                                </div>

                                            )
                                        )}

                                    </div>

                                    {/* TOTAL PRICE */}
                                    <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-rose-100 bg-rose-50 p-5">

                                        <span className="font-bold text-gray-800">
                                            Grand Total
                                        </span>

                                        <strong className="text-2xl font-extrabold text-rose-600">
                                            {formatCurrency(
                                                order.grandTotal
                                            )}
                                        </strong>

                                    </div>

                                </section>

                            </div>

                            {/* RIGHT SIDE */}
                            <aside className="min-w-0 space-y-6 lg:sticky lg:top-8">

                                {/* DELIVERY ADDRESS */}
                                <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

                                    <div className="mb-5 flex items-center gap-3">

                                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-2xl">
                                            📍
                                        </span>

                                        <div>

                                            <h2 className="text-lg font-extrabold text-gray-900">
                                                Delivery Address
                                            </h2>

                                            <p className="mt-1 text-xs text-gray-500">
                                                Your delivery location
                                            </p>

                                        </div>

                                    </div>

                                    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">

                                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">
                                            {order.deliveryAddress}
                                        </p>

                                    </div>

                                </section>

                                {/* PAYMENT DETAILS */}
                                <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

                                    <div className="mb-5 flex items-center gap-3">

                                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-2xl">
                                            {order.paymentMethod === "cod"
                                                ? "💵"
                                                : "💳"}
                                        </span>

                                        <div>

                                            <h2 className="text-lg font-extrabold text-gray-900">
                                                Payment Details
                                            </h2>

                                            <p className="mt-1 text-xs text-gray-500">
                                                Order payment information
                                            </p>

                                        </div>

                                    </div>

                                    <div className="rounded-xl bg-gray-50 p-4">

                                        <p className="text-xs font-medium text-gray-500">
                                            Payment
                                        </p>

                                        <p className="mt-2 text-sm font-bold text-gray-900">
                                            {getPaymentLabel(order)}
                                        </p>

                                    </div>

                                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-dashed border-gray-200 pt-5">

                                        <span className="text-sm font-semibold text-gray-600">
                                            Order Amount
                                        </span>

                                        <strong className="text-xl font-extrabold text-rose-600">
                                            {formatCurrency(
                                                order.grandTotal
                                            )}
                                        </strong>

                                    </div>

                                </section>

                                {/* ORDER INFORMATION */}
                                <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

                                    <h2 className="mb-5 text-lg font-extrabold text-gray-900">
                                        📋 Order Information
                                    </h2>

                                    <div className="space-y-4">

                                        <div>

                                            <p className="text-xs text-gray-500">
                                                Order ID
                                            </p>

                                            <p className="mt-1 break-all text-sm font-semibold text-gray-800">
                                                {order._id}
                                            </p>

                                        </div>

                                        <div className="border-t border-gray-100 pt-4">

                                            <p className="text-xs text-gray-500">
                                                Restaurant
                                            </p>

                                            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                                {order.restaurantName}
                                            </p>

                                        </div>

                                        <div className="border-t border-gray-100 pt-4">

                                            <p className="text-xs text-gray-500">
                                                Order Placed
                                            </p>

                                            <p className="mt-1 text-sm font-semibold text-gray-800">
                                                {new Date(
                                                    order.createdAt
                                                ).toLocaleString("en-IN")}
                                            </p>

                                        </div>

                                    </div>

                                </section>

                                {/* NAVIGATION BUTTONS */}
                                <Link
                                    to="/my-orders"
                                    className="flex w-full items-center justify-center rounded-xl bg-rose-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700"
                                >
                                    ← Back to My Orders
                                </Link>

                                <Link
                                    to="/"
                                    className="flex w-full items-center justify-center rounded-xl border border-rose-200 bg-white px-6 py-4 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
                                >
                                    Continue Shopping
                                </Link>

                            </aside>

                        </div>

                    </>
                )}

            </main>

            {/* FOOTER */}
            <footer className="mt-12 bg-gray-950 px-5 py-9 text-center text-white">

                <h2 className="text-2xl font-extrabold">
                    FoodKart
                    <span className="text-rose-500">.</span>
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                    Eat Happy, Live Happy.
                </p>

                <p className="mt-4 text-xs text-gray-500">
                    © {new Date().getFullYear()} FoodKart.
                    All rights reserved.
                </p>

            </footer>

        </div>
    );
}

export default OrderDetails;
