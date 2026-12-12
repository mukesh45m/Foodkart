
import {
    getOrderStatusLabel,
    orderSteps,
} from "../utils/orderStatus";

function OrderStatusTracker({ status }) {

    // SPECIAL ORDER STATUS
    const specialStatuses = [
        "payment_pending",
        "payment_failed",
        "rejected",
        "cancelled",
    ];

    if (specialStatuses.includes(status)) {
        const isPaymentPending = status === "payment_pending";

        return (
            <div
                role="status"
                className={`flex items-center gap-4 rounded-2xl border p-5 ${
                    isPaymentPending
                        ? "border-yellow-200 bg-yellow-50 text-yellow-700"
                        : "border-red-200 bg-red-50 text-red-700"
                }`}
            >
                <span className="text-3xl">
                    {isPaymentPending ? "⏳" : "⚠️"}
                </span>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider">
                        Order Status
                    </p>

                    <p className="mt-1 text-lg font-extrabold">
                        {getOrderStatusLabel(status)}
                    </p>
                </div>
            </div>
        );
    }

    const activeStep = orderSteps.findIndex(
        (step) => step.status === status
    );

    return (
        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

            {/* TRACKING HEADER */}
            <div className="mb-8 flex items-center gap-4">

                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-2xl">
                    📍
                </span>

                <div>
                    <h2 className="text-xl font-extrabold text-gray-900">
                        Track Your Order
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Follow your order's progress.
                    </p>
                </div>

            </div>

            {/* CURRENT STATUS */}
            <div className="mb-8 rounded-2xl border border-rose-100 bg-rose-50 p-4">

                <p className="text-xs font-semibold uppercase tracking-wider text-rose-500">
                    Current Status
                </p>

                <p className="mt-2 text-lg font-extrabold text-rose-600">
                    {getOrderStatusLabel(status)}
                </p>

            </div>

            {/* ORDER TRACKING TIMELINE */}
            <ol className="relative">

                {orderSteps.map((step, index) => {

                    const isCompleted = index < activeStep;
                    const isCurrent = index === activeStep;
                    const isLast = index === orderSteps.length - 1;

                    return (
                        <li
                            key={step.status}
                            aria-current={
                                isCurrent ? "step" : undefined
                            }
                            className="relative flex min-h-24 items-start gap-5"
                        >

                            {/* CONNECTING LINE */}
                            {!isLast && (
                                <div
                                    className={`absolute left-[19px] top-10 h-[calc(100%-40px)] w-0.5 ${
                                        isCompleted
                                            ? "bg-green-500"
                                            : "bg-gray-200"
                                    }`}
                                />
                            )}

                            {/* STATUS CIRCLE */}
                            <div
                                className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-300 ${
                                    isCompleted
                                        ? "border-green-500 bg-green-500 text-white"
                                        : isCurrent
                                        ? "border-rose-600 bg-rose-600 text-white ring-4 ring-rose-100"
                                        : "border-gray-200 bg-gray-50 text-gray-400"
                                }`}
                            >
                                {isCompleted
                                    ? "✓"
                                    : isCurrent && isLast
                                    ? "✓"
                                    : index + 1}
                            </div>

                            {/* STATUS INFORMATION */}
                            <div className="flex-1 pb-7 pt-1">

                                <h3
                                    className={`text-base font-bold ${
                                        isCompleted
                                            ? "text-green-600"
                                            : isCurrent
                                            ? "text-rose-600"
                                            : "text-gray-400"
                                    }`}
                                >
                                    {step.label}
                                </h3>

                                <p
                                    className={`mt-1 text-xs ${
                                        isCompleted
                                            ? "text-green-500"
                                            : isCurrent
                                            ? "text-rose-500"
                                            : "text-gray-400"
                                    }`}
                                >
                                    {isCompleted
                                        ? "Completed"
                                        : isCurrent
                                        ? isLast
                                            ? "Completed"
                                            : "Current status"
                                        : "Pending"}
                                </p>

                                {/* ACTIVE STATUS LABEL */}
                                {isCurrent && !isLast && (
                                    <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600">

                                        <span className="h-2 w-2 animate-pulse rounded-full bg-rose-600" />

                                        In Progress
                                    </span>
                                )}

                            </div>

                        </li>
                    );
                })}

            </ol>

            {/* DELIVERY COMPLETED MESSAGE */}
            {activeStep >= 0 &&
                activeStep === orderSteps.length - 1 && (
                    <div className="rounded-2xl border border-green-100 bg-green-50 p-5 text-center">

                        <span className="text-4xl">
                            🎉
                        </span>

                        <h3 className="mt-3 text-lg font-extrabold text-green-700">
                            Order Completed!
                        </h3>

                        <p className="mt-2 text-sm text-green-600">
                            Thank you for choosing FoodKart.
                        </p>

                    </div>
                )}

        </section>
    );
}

export default OrderStatusTracker;
