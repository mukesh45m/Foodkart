
import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useCart } from "../context/cart-context";
import api from "../services/api";
import formatCurrency from "../utils/formatCurrency";
import loadRazorpayCheckout from "../services/razorpay";

function Checkout() {
    const { cart, loading, error, clearLocalCart } = useCart();

    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("cod");
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [order, setOrder] = useState(null);

    const items = cart?.items || [];

    const hasUnavailableItems = items.some(
        (item) => !item.available
    );

    const placeOrder = async (event) => {
        event.preventDefault();

        if (
            submitting ||
            loading ||
            error ||
            hasUnavailableItems ||
            items.length === 0
        ) return;

        if (!deliveryAddress.trim()) {
            setSubmitError("Please enter your delivery address.");
            return;
        }

        setSubmitting(true);
        setSubmitError("");

        let paymentModalOpen = false;

        try {
            const response = await api.post("/orders", {
                deliveryAddress: deliveryAddress.trim(),
                paymentMethod,
            });

            // CASH ON DELIVERY
            if (paymentMethod === "cod") {
                setOrder(response.data.order);
                clearLocalCart();
                return;
            }

            // RAZORPAY PAYMENT
            await loadRazorpayCheckout();

            const { order: pendingOrder, payment } = response.data;

            const checkout = new window.Razorpay({
                key: payment.keyId,
                amount: payment.amount,
                currency: payment.currency,
                name: "FoodKart",
                description: `Food order ${pendingOrder._id}`,
                order_id: payment.razorpayOrderId,

                theme: {
                    color: "#e11d48",
                },

                handler: async (razorpayResponse) => {
                    try {
                        const verification = await api.post(
                            `/orders/${pendingOrder._id}/payment/verify`,
                            razorpayResponse
                        );

                        setOrder(verification.data.order);
                        clearLocalCart();
                    } catch (verificationError) {
                        setSubmitError(
                            verificationError.response?.data?.message ||
                            "Payment was received but could not be verified. Contact support with your payment reference."
                        );
                    } finally {
                        setSubmitting(false);
                    }
                },

                modal: {
                    ondismiss: () => setSubmitting(false),
                },
            });

            checkout.on("payment.failed", (paymentFailure) => {
                setSubmitError(
                    paymentFailure.error?.description ||
                    "Payment failed. Your cart has not been cleared."
                );

                const paymentId =
                    paymentFailure.error?.metadata?.payment_id;

                if (paymentId) {
                    api.post(
                        `/orders/${pendingOrder._id}/payment/failure`,
                        {
                            razorpay_payment_id: paymentId,
                        }
                    ).catch((failureUpdateError) => {
                        setSubmitError(
                            failureUpdateError.response?.data?.message ||
                            "Payment failed. Check My Orders for the payment status."
                        );
                    });
                }

                setSubmitting(false);
            });

            checkout.open();
            paymentModalOpen = true;

        } catch (requestError) {
            setSubmitError(
                requestError.response?.data?.message ||
                requestError.message ||
                "Unable to continue checkout."
            );
        } finally {
            if (!paymentModalOpen) {
                setSubmitting(false);
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">

                {/* ORDER SUCCESS PAGE */}
                {order ? (
                    <section className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white p-7 text-center shadow-xl shadow-gray-200/50 sm:p-12">

                        <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-green-100 text-6xl text-green-600">
                            ✓
                        </div>

                        <span className="mt-7 inline-block rounded-full bg-green-50 px-5 py-2 text-xs font-bold uppercase tracking-widest text-green-600">
                            Order Successfully Placed
                        </span>

                        <h1 className="mt-5 text-3xl font-extrabold text-gray-900 sm:text-4xl">
                            Thank you for your order!
                        </h1>

                        <p className="mt-3 leading-7 text-gray-500">
                            Your order has been placed successfully.
                            Thank you for choosing FoodKart.
                        </p>

                        {/* ORDER INFORMATION */}
                        <div className="mt-8 space-y-5 rounded-2xl border border-gray-100 bg-gray-50 p-5 text-left sm:p-6">

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Order Reference
                                </p>

                                <p className="mt-1 break-all text-sm font-bold text-gray-900">
                                    #{order._id}
                                </p>
                            </div>

                            <div className="border-t border-gray-200 pt-4">
                                <p className="text-xs font-semibold uppercase text-gray-500">
                                    Restaurant
                                </p>

                                <p className="mt-1 font-bold text-gray-900">
                                    🏪 {order.restaurantName}
                                </p>
                            </div>

                            <div className="border-t border-gray-200 pt-4">
                                <p className="text-xs font-semibold uppercase text-gray-500">
                                    Delivery Address
                                </p>

                                <p className="mt-1 break-words text-sm leading-6 text-gray-700">
                                    📍 {order.deliveryAddress}
                                </p>
                            </div>

                            <div className="border-t border-gray-200 pt-4">
                                <p className="text-xs font-semibold uppercase text-gray-500">
                                    Payment Method
                                </p>

                                <p className="mt-1 font-semibold text-gray-800">
                                    {order.paymentMethod === "cod"
                                        ? "💵 Cash on Delivery"
                                        : "💳 Paid Online with Razorpay"}
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-5">
                                <strong className="text-lg text-gray-900">
                                    Grand Total
                                </strong>

                                <strong className="text-2xl font-extrabold text-rose-600">
                                    {formatCurrency(order.grandTotal)}
                                </strong>
                            </div>
                        </div>

                        {/* SUCCESS ACTIONS */}
                        <div className="mt-8 grid gap-3 sm:grid-cols-2">

                            <Link
                                to="/my-orders"
                                className="rounded-xl bg-rose-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700"
                            >
                                View My Orders →
                            </Link>

                            <Link
                                to="/"
                                className="rounded-xl border border-rose-200 bg-white px-5 py-4 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
                            >
                                Continue Browsing
                            </Link>

                        </div>
                    </section>
                ) : (
                    <>
                        {/* BREADCRUMB */}
                        <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-gray-500">

                            <Link
                                to="/"
                                className="hover:text-rose-600"
                            >
                                Home
                            </Link>

                            <span>/</span>

                            <Link
                                to="/cart"
                                className="hover:text-rose-600"
                            >
                                Cart
                            </Link>

                            <span>/</span>

                            <span className="font-semibold text-rose-600">
                                Checkout
                            </span>
                        </div>

                        {/* PAGE HEADING */}
                        <header className="mb-9">

                            <span className="inline-flex rounded-full bg-rose-100 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-600">
                                🛍️ Checkout
                            </span>

                            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                                Complete Your Order
                            </h1>

                            <p className="mt-3 text-gray-500">
                                Enter your delivery details and choose
                                your preferred payment method.
                            </p>

                        </header>

                        {/* LOADING */}
                        {loading && (
                            <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl bg-white p-10 shadow-sm">

                                <div className="mb-5 h-12 w-12 animate-spin rounded-full border-4 border-rose-100 border-t-rose-600" />

                                <p className="font-semibold text-gray-600">
                                    Loading your cart...
                                </p>

                            </div>
                        )}

                        {/* ERROR */}
                        {!loading && error && (
                            <div
                                role="alert"
                                className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600"
                            >
                                {error}
                            </div>
                        )}

                        {/* EMPTY CART */}
                        {!loading && !error && items.length === 0 && (
                            <section className="mx-auto max-w-xl rounded-3xl bg-white p-12 text-center shadow-xl">

                                <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-rose-50 text-6xl">
                                    🛒
                                </div>

                                <h2 className="mt-6 text-2xl font-extrabold text-gray-900">
                                    Your cart is empty!
                                </h2>

                                <p className="mt-3 text-gray-500">
                                    Add your favorite food before checkout.
                                </p>

                                <Link
                                    to="/"
                                    className="mt-7 inline-flex rounded-xl bg-rose-600 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-rose-700"
                                >
                                    Explore Food →
                                </Link>

                            </section>
                        )}

                        {/* CHECKOUT LAYOUT */}
                        {!loading && !error && items.length > 0 && (
                            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">

                                {/* LEFT SIDE - CHECKOUT FORM */}
                                <form
                                    onSubmit={placeOrder}
                                    className="min-w-0 space-y-6"
                                >

                                    {/* DELIVERY ADDRESS */}
                                    <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                                        <div className="mb-6 flex items-center gap-4">

                                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-2xl">
                                                📍
                                            </span>

                                            <div>
                                                <h2 className="text-xl font-extrabold text-gray-900">
                                                    Delivery Address
                                                </h2>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Where should we deliver your food?
                                                </p>
                                            </div>

                                        </div>

                                        <label
                                            htmlFor="delivery-address"
                                            className="mb-2 block text-sm font-semibold text-gray-700"
                                        >
                                            Complete Address
                                        </label>

                                        <textarea
                                            id="delivery-address"
                                            value={deliveryAddress}
                                            onChange={(event) =>
                                                setDeliveryAddress(event.target.value)
                                            }
                                            maxLength={500}
                                            rows={5}
                                            placeholder="House number, street, locality, city, landmark and PIN code..."
                                            required
                                            disabled={submitting}
                                            className="w-full resize-y rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 text-sm leading-7 text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 disabled:opacity-60"
                                        />

                                        <p className="mt-2 text-right text-xs text-gray-400">
                                            {deliveryAddress.length}/500 characters
                                        </p>

                                    </section>

                                    {/* PAYMENT METHOD */}
                                    <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                                        <div className="mb-6 flex items-center gap-4">

                                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-2xl">
                                                💳
                                            </span>

                                            <div>
                                                <h2 className="text-xl font-extrabold text-gray-900">
                                                    Payment Method
                                                </h2>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Choose how you want to pay.
                                                </p>
                                            </div>

                                        </div>

                                        <fieldset
                                            disabled={submitting}
                                            className="space-y-4"
                                        >

                                            <legend className="sr-only">
                                                Select payment method
                                            </legend>

                                            {/* CASH ON DELIVERY */}
                                            <label
                                                className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition sm:p-5 ${
                                                    paymentMethod === "cod"
                                                        ? "border-rose-500 bg-rose-50"
                                                        : "border-gray-100 bg-white hover:border-rose-200"
                                                }`}
                                            >

                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value="cod"
                                                    checked={paymentMethod === "cod"}
                                                    onChange={(event) =>
                                                        setPaymentMethod(event.target.value)
                                                    }
                                                    className="h-5 w-5 shrink-0 accent-rose-600"
                                                />

                                                <span className="text-3xl">
                                                    💵
                                                </span>

                                                <div className="flex-1">
                                                    <p className="font-bold text-gray-900">
                                                        Cash on Delivery
                                                    </p>

                                                    <p className="mt-1 text-xs leading-5 text-gray-500">
                                                        Pay cash when your order arrives.
                                                    </p>
                                                </div>

                                            </label>

                                            {/* RAZORPAY */}
                                            <label
                                                className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition sm:p-5 ${
                                                    paymentMethod === "razorpay"
                                                        ? "border-rose-500 bg-rose-50"
                                                        : "border-gray-100 bg-white hover:border-rose-200"
                                                }`}
                                            >

                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value="razorpay"
                                                    checked={paymentMethod === "razorpay"}
                                                    onChange={(event) =>
                                                        setPaymentMethod(event.target.value)
                                                    }
                                                    className="h-5 w-5 shrink-0 accent-rose-600"
                                                />

                                                <span className="text-3xl">
                                                    💳
                                                </span>

                                                <div className="flex-1">

                                                    <p className="font-bold text-gray-900">
                                                        Pay Online
                                                    </p>

                                                    <p className="mt-1 text-xs leading-5 text-gray-500">
                                                        Pay using Razorpay.
                                                    </p>

                                                    <span className="mt-2 inline-block rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-blue-600">
                                                        UPI • Cards • Net Banking
                                                    </span>

                                                </div>

                                            </label>

                                        </fieldset>

                                    </section>

                                    {/* SUBMIT ERROR */}
                                    {submitError && (
                                        <div
                                            role="alert"
                                            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-600"
                                        >
                                            {submitError}
                                        </div>
                                    )}

                                    {/* UNAVAILABLE ITEMS */}
                                    {hasUnavailableItems && (
                                        <div
                                            role="alert"
                                            className="rounded-xl bg-red-50 p-4 text-sm text-red-600"
                                        >
                                            Remove unavailable items from
                                            your cart before placing an order.
                                        </div>
                                    )}

                                    {/* PLACE ORDER BUTTON */}
                                    <button
                                        type="submit"
                                        disabled={
                                            submitting ||
                                            hasUnavailableItems ||
                                            !deliveryAddress.trim()
                                        }
                                        className="flex w-full items-center justify-center gap-3 rounded-2xl bg-rose-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >

                                        {submitting ? (
                                            <>
                                                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                                                Processing Order...
                                            </>
                                        ) : paymentMethod === "cod" ? (
                                            "Place Order →"
                                        ) : (
                                            `Pay ${formatCurrency(cart.grandTotal)} →`
                                        )}

                                    </button>

                                    <Link
                                        to="/cart"
                                        className="inline-flex text-sm font-bold text-rose-600 transition hover:text-rose-800"
                                    >
                                        ← Back to Cart
                                    </Link>

                                </form>

                                {/* RIGHT SIDE - ORDER SUMMARY */}
                                <aside className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-gray-200/50 lg:sticky lg:top-8">

                                    <div className="mb-6 flex items-center gap-3">

                                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-2xl">
                                            🧾
                                        </span>

                                        <div>
                                            <h2 className="text-xl font-extrabold text-gray-900">
                                                Order Summary
                                            </h2>

                                            <p className="text-xs text-gray-500">
                                                Review your selected items
                                            </p>
                                        </div>

                                    </div>

                                    {/* RESTAURANT */}
                                    {cart.restaurant && (
                                        <div className="mb-6 rounded-xl bg-orange-50 p-4">

                                            <p className="text-xs text-gray-500">
                                                Ordering from
                                            </p>

                                            <p className="mt-1 font-bold text-gray-900">
                                                🏪 {cart.restaurant.name}
                                            </p>

                                        </div>
                                    )}

                                    {/* ORDER ITEMS */}
                                    <div className="space-y-5">

                                        {items.map((item) => (
                                            <div
                                                key={item.foodId}
                                                className="flex items-center gap-3 border-b border-gray-100 pb-4"
                                            >

                                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-rose-50">

                                                    {item.photo ? (
                                                        <img
                                                            src={item.photo}
                                                            alt={item.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full items-center justify-center text-3xl">
                                                            🍽️
                                                        </div>
                                                    )}

                                                </div>

                                                <div className="min-w-0 flex-1">

                                                    <p className="break-words text-sm font-bold text-gray-900">
                                                        {item.name}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        Quantity: {item.quantity}
                                                    </p>

                                                </div>

                                                <span className="shrink-0 text-sm font-bold text-rose-600">
                                                    {item.available
                                                        ? formatCurrency(item.lineTotal)
                                                        : "Unavailable"}
                                                </span>

                                            </div>
                                        ))}

                                    </div>

                                    {/* BILL DETAILS */}
                                    <div className="mt-6 space-y-4">

                                        <div className="flex justify-between text-sm text-gray-600">

                                            <span>Subtotal</span>

                                            <span className="font-semibold text-gray-900">
                                                {formatCurrency(cart.subtotal)}
                                            </span>

                                        </div>

                                        <div className="border-t border-dashed border-gray-200" />

                                        <div className="flex items-center justify-between gap-3">

                                            <strong className="text-lg text-gray-900">
                                                Grand Total
                                            </strong>

                                            <strong className="text-2xl font-extrabold text-rose-600">
                                                {formatCurrency(cart.grandTotal)}
                                            </strong>

                                        </div>

                                    </div>

                                    {/* PAYMENT INFORMATION */}
                                    <div className="mt-6 rounded-xl bg-green-50 p-4 text-xs font-medium leading-6 text-green-700">

                                        {paymentMethod === "cod"
                                            ? "✓ Pay cash when your order arrives."
                                            : "🔒 Complete your online payment through Razorpay."}

                                    </div>

                                    <p className="mt-5 text-center text-xs text-gray-400">
                                        Thank you for choosing FoodKart.
                                    </p>

                                </aside>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}

export default Checkout;
