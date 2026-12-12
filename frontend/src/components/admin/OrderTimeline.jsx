import {
    Check,
    Clock,
    XCircle,
    CreditCard,
    ShoppingBag,
    CookingPot,
    PackageCheck,
    Truck,
    CheckCircle2
} from "lucide-react";


// ========================================
// ORDER STEPS
// ========================================

const ORDER_STEPS = [

    {
        status: "placed",
        label: "Order Placed",
        icon: ShoppingBag
    },

    {
        status: "confirmed",
        label: "Order Accepted",
        icon: CheckCircle2
    },

    {
        status: "preparing",
        label: "Preparing Food",
        icon: CookingPot
    },

    {
        status: "out_for_delivery",
        label: "Out for Delivery",
        icon: Truck
    },

    {
        status: "delivered",
        label: "Delivered",
        icon: CheckCircle2
    }

];

const LEGACY_ORDER_STEPS = [
    ORDER_STEPS[0],
    {
        status: "accepted",
        label: "Order Accepted",
        icon: CheckCircle2
    },
    ORDER_STEPS[2],
    {
        status: "ready",
        label: "Food Ready",
        icon: PackageCheck
    },
    ORDER_STEPS[3],
    ORDER_STEPS[4]
];


const FAILED_STATUSES = [
    "cancelled",
    "rejected",
    "payment_failed"
];


function formatDate(date) {

    if (!date) return "";

    return new Date(date).toLocaleString(
        "en-IN",
        {
            timeZone: "Asia/Kolkata"
        }
    );

}


// ========================================
// TIMELINE COMPONENT
// ========================================

export default function OrderTimeline({

    status,

    history = []

}) {

    const steps = ["accepted", "ready"].includes(status)
        ? LEGACY_ORDER_STEPS
        : ORDER_STEPS;

    const currentIndex = steps.findIndex(

        step => step.status === status

    );


    const isFailed =
        FAILED_STATUSES.includes(status);


    const sortedHistory = [...history].sort(

        (a, b) =>
            new Date(a.changedAt) -
            new Date(b.changedAt)

    );


    return (

        <div className="space-y-6">

            {/* PAYMENT PENDING */}

            {status === "payment_pending" && (

                <div className="flex items-center
                                gap-3 rounded-xl
                                bg-amber-50 p-4
                                text-amber-700">

                    <CreditCard size={24} />

                    <div>

                        <p className="font-semibold">
                            Payment Pending
                        </p>

                        <p className="text-sm">
                            Waiting for verified payment.
                        </p>

                    </div>

                </div>

            )}


            {/* TERMINAL FAILED STATUS */}

            {isFailed && (

                <div className="flex items-center
                                gap-3 rounded-xl
                                bg-red-50 p-4
                                text-red-700">

                    <XCircle size={24} />

                    <div>

                        <p className="font-semibold
                                      capitalize">

                            {status.replaceAll("_", " ")}

                        </p>

                        <p className="text-sm">
                            Order processing has ended.
                        </p>

                    </div>

                </div>

            )}


            {/* CURRENT ORDER PROGRESS */}

            {!isFailed && currentIndex >= 0 && (

                <div>

                    <h3 className="mb-5 font-semibold
                                   text-slate-900">

                        Order Progress

                    </h3>

                    {steps.map((step, index) => {

                        const Icon = step.icon;

                        const completed =
                            index < currentIndex ||
                            status === "delivered";

                        const active =
                            index === currentIndex &&
                            status !== "delivered";


                        return (

                            <div
                                key={step.status}
                                className="relative flex
                                           gap-4 pb-8
                                           last:pb-0"
                            >

                                {index <
                                    steps.length - 1 && (

                                    <div className={`absolute
                                        left-5 top-10
                                        h-full w-0.5
                                        ${completed
                                            ? "bg-green-500"
                                            : "bg-slate-200"}`}
                                    />

                                )}


                                <div className={`relative
                                    z-10 flex h-10 w-10
                                    shrink-0 items-center
                                    justify-center
                                    rounded-full
                                    ${completed
                                        ? "bg-green-100 text-green-600"
                                        : active
                                            ? "bg-red-600 text-white"
                                            : "bg-slate-100 text-slate-400"}`}>

                                    {completed
                                        ? <Check size={20} />
                                        : <Icon size={20} />}

                                </div>


                                <div className="pt-1">

                                    <p className={`font-medium
                                        ${active
                                            ? "text-red-600"
                                            : completed
                                                ? "text-slate-900"
                                                : "text-slate-400"}`}>

                                        {step.label}

                                    </p>

                                    <p className="mt-1
                                                  text-xs
                                                  text-slate-500">

                                        {completed
                                            ? "Completed"
                                            : active
                                                ? "In progress"
                                                : "Pending"}

                                    </p>

                                </div>

                            </div>

                        );

                    })}

                </div>

            )}


            {/* UNKNOWN STATUS */}

            {!isFailed &&
                currentIndex === -1 &&
                status !== "payment_pending" && (

                <p className="text-sm text-slate-500">

                    Current status: {status}

                </p>

            )}


            {/* RECORDED STATUS HISTORY */}

            <div className="border-t
                            border-slate-200 pt-5">

                <h3 className="mb-4 font-semibold
                               text-slate-900">

                    Recorded Status History

                </h3>


                {sortedHistory.length === 0 ? (

                    <p className="text-sm text-slate-500">

                        No status history has been
                        recorded for this order.

                    </p>

                ) : (

                    <div className="space-y-3">

                        {sortedHistory.map(
                            (entry, index) => (

                                <div
                                    key={entry._id || index}
                                    className="flex gap-3
                                               rounded-xl
                                               bg-slate-50 p-4"
                                >

                                    <Clock
                                        size={18}
                                        className="mt-1
                                                   shrink-0
                                                   text-red-600"
                                    />

                                    <div className="min-w-0">

                                        <p className="font-medium
                                                      capitalize">

                                            {entry.status
                                                .replaceAll("_", " ")}

                                        </p>

                                        <p className="mt-1
                                                      text-xs
                                                      text-slate-500">

                                            {formatDate(
                                                entry.changedAt
                                            )}

                                            {" · "}

                                            {entry.changedByRole}

                                        </p>

                                        {entry.note && (

                                            <p className="mt-2
                                                          break-words
                                                          text-sm
                                                          text-slate-600">

                                                {entry.note}

                                            </p>

                                        )}

                                    </div>

                                </div>

                            )
                        )}

                    </div>

                )}

            </div>

        </div>

    );

}