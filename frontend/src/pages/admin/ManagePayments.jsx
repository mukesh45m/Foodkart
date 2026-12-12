import {
    useEffect,
    useState
} from "react";

import {
    Wallet,
    CreditCard,
    Banknote,
    IndianRupee,
    Clock,
    Undo2,
    Search,
    RefreshCw,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    ShieldCheck,
    AlertCircle
} from "lucide-react";

import adminApi from "../../services/adminApi";


// ========================================
// CONSTANTS
// ========================================

const PAYMENT_STATUSES = [

    "pending",

    "paid",

    "failed",

    "refund_pending",

    "partially_refunded",

    "refunded",

    "unverified"

];


const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-4 py-3 text-sm outline-none " +
    "focus:border-red-500 focus:ring-2 focus:ring-red-100";


// ========================================
// HELPER FUNCTIONS
// ========================================

function formatCurrency(value) {

    if (value == null) return "—";

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR"

    }).format(value);

}


function formatDate(value) {

    if (!value) return "—";

    return new Date(value).toLocaleString(
        "en-IN",
        {
            timeZone: "Asia/Kolkata"
        }
    );

}


function formatStatus(value) {

    return String(value || "unverified")
        .replaceAll("_", " ");

}


// ========================================
// STATUS BADGE
// ========================================

function PaymentBadge({ status }) {

    const colors = {

        pending:
            "bg-amber-50 text-amber-700",

        paid:
            "bg-green-50 text-green-700",

        failed:
            "bg-red-50 text-red-700",

        refund_pending:
            "bg-purple-50 text-purple-700",

        partially_refunded:
            "bg-blue-50 text-blue-700",

        refunded:
            "bg-slate-100 text-slate-700",

        unverified:
            "bg-orange-50 text-orange-700"

    };

    return (

        <span className={`inline-flex rounded-full
            px-3 py-1 text-xs font-semibold capitalize
            ${colors[status] || colors.unverified}`}>

            {formatStatus(status)}

        </span>

    );

}


// ========================================
// STATISTICS CARD
// ========================================

function PaymentStatCard({

    title,

    value,

    icon: Icon,

    color

}) {

    return (

        <div className="rounded-2xl border
                        border-slate-200 bg-white
                        p-5 shadow-sm">

            <div className="flex items-center
                            justify-between gap-3">

                <div>

                    <p className="text-sm
                                  font-medium
                                  text-slate-500">

                        {title}

                    </p>

                    <h2 className="mt-2 text-2xl
                                   font-bold
                                   text-slate-900">

                        {value ?? "—"}

                    </h2>

                </div>

                <div className={`rounded-xl
                                 p-3 ${color}`}>

                    <Icon size={23} />

                </div>

            </div>

        </div>

    );

}


// ========================================
// MAIN COMPONENT
// ========================================

export default function ManagePayments() {

    const [payments, setPayments] = useState([]);

    const [stats, setStats] = useState({});

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [paymentMethod, setPaymentMethod] =
        useState("all");

    const [paymentStatus, setPaymentStatus] =
        useState("all");

    const [fromDate, setFromDate] = useState("");

    const [toDate, setToDate] = useState("");

    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({

        currentPage: 1,

        totalPages: 0,

        totalPayments: 0,

        limit: 10

    });

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [statsError, setStatsError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const [selectedId, setSelectedId] = useState(null);

    const [details, setDetails] = useState(null);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [detailsError, setDetailsError] = useState("");

    const [gateway, setGateway] = useState(null);

    const [busy, setBusy] = useState(false);

    const [actionError, setActionError] = useState("");

    const [success, setSuccess] = useState("");

    const [refundAmount, setRefundAmount] =
        useState("");

    const [refundReason, setRefundReason] =
        useState("");


// ========================================
// DEBOUNCE SEARCH
// ========================================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(1);

        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


// ========================================
// FETCH STATISTICS
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchStats() {

            try {

                setStatsError("");

                const response = await adminApi.get(

                    "/admin/payments/stats",

                    {
                        signal: controller.signal
                    }

                );

                if (!controller.signal.aborted) {

                    setStats(response.data.stats);

                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setStatsError(
                        error.response?.data?.message ||
                        "Unable to load statistics"
                    );

                }

            }

        }

        fetchStats();

        return () => controller.abort();

    }, [refreshKey]);


// ========================================
// FETCH PAYMENT RECORDS
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchPayments() {

            try {

                setLoading(true);

                setError("");

                if (
                    fromDate &&
                    toDate &&
                    fromDate > toDate
                ) {

                    setPayments([]);

                    setError("Invalid date range");

                    return;

                }

                const response = await adminApi.get(

                    "/admin/payments",

                    {

                        params: {

                            search: debouncedSearch,

                            paymentMethod,

                            paymentStatus,

                            fromDate:
                                fromDate || undefined,

                            toDate:
                                toDate || undefined,

                            page,

                            limit: 10

                        },

                        signal: controller.signal

                    }

                );

                if (controller.signal.aborted) return;

                const data = response.data;

                const lastPage = Math.max(
                    1,
                    data.pagination.totalPages
                );

                if (page > lastPage) {

                    setPage(lastPage);

                    return;

                }

                setPayments(data.payments || []);

                setPagination(data.pagination);

            } catch (error) {

                if (!controller.signal.aborted) {

                    setPayments([]);

                    setError(
                        error.response?.data?.message ||
                        "Unable to fetch payments"
                    );

                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }

        fetchPayments();

        return () => controller.abort();

    }, [

        debouncedSearch,

        paymentMethod,

        paymentStatus,

        fromDate,

        toDate,

        page,

        refreshKey

    ]);


// ========================================
// FETCH TRANSACTION DETAILS
// ========================================

    useEffect(() => {

        if (!selectedId) return;

        const controller = new AbortController();

        async function fetchDetails() {

            try {

                setDetailsLoading(true);

                setDetailsError("");

                setDetails(null);

                setGateway(null);

                setActionError("");

                setRefundAmount("");

                setRefundReason("");

                const response = await adminApi.get(

                    `/admin/payments/${selectedId}`,

                    {
                        signal: controller.signal
                    }

                );

                if (!controller.signal.aborted) {

                    setDetails(response.data);

                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setDetailsError(
                        error.response?.data?.message ||
                        "Unable to load payment details"
                    );

                }

            } finally {

                if (!controller.signal.aborted) {

                    setDetailsLoading(false);

                }

            }

        }

        fetchDetails();

        return () => controller.abort();

    }, [selectedId, refreshKey]);


// ========================================
// VERIFY PAYMENT
// ========================================

    async function handleVerify() {

        if (!selectedId || busy) return;

        try {

            setBusy(true);

            setActionError("");

            setGateway(null);

            const response = await adminApi.post(

                `/admin/payments/${selectedId}/verify`

            );

            setGateway(response.data.gateway);

        } catch (error) {

            setActionError(

                error.response?.data?.message ||

                "Payment verification failed"

            );

        } finally {

            setBusy(false);

        }

    }


// ========================================
// REQUEST REFUND
// ========================================

    async function handleRefund(event) {

        event.preventDefault();

        if (!details || busy) return;

        const amount = Number(refundAmount);

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !refundReason.trim()
        ) {

            setActionError(
                "Enter a valid amount and refund reason"
            );

            return;

        }

        const confirmed = window.confirm(

            `Create refund request for ₹${amount}?`

        );

        if (!confirmed) return;

        try {

            setBusy(true);

            setActionError("");

            setSuccess("");

            const response = await adminApi.post(

                `/admin/payments/${selectedId}/refund`,

                {

                    amount,

                    reason: refundReason.trim()

                }

            );

            setSuccess(response.data.message);

            setRefreshKey(previous => previous + 1);

        } catch (error) {

            setActionError(

                error.response?.data?.message ||

                "Unable to create refund request"

            );

        } finally {

            setBusy(false);

        }

    }


// ========================================
// CLEAR FILTERS
// ========================================

    function clearFilters() {

        setSearch("");

        setDebouncedSearch("");

        setPaymentMethod("all");

        setPaymentStatus("all");

        setFromDate("");

        setToDate("");

        setPage(1);

    }


    const selectedPayment = details?.payment;

    const hasActiveRefund = details?.refunds?.some(

        refund => ["requested", "processing"]
            .includes(refund.status)

    );

    const canRequestRefund =

        selectedPayment?.paymentMethod === "razorpay" &&

        ["paid", "partially_refunded"].includes(
            selectedPayment?.paymentStatus
        ) &&

        ["cancelled", "rejected"].includes(
            selectedPayment?.status
        ) &&

        !hasActiveRefund;


// ========================================
// PAGE UI
// ========================================

    return (

        <div className="min-w-0 space-y-6">

            {/* PAGE HEADER */}

            <div className="flex flex-col gap-4
                            sm:flex-row
                            sm:items-center
                            sm:justify-between">

                <div>

                    <p className="text-sm font-medium
                                  text-red-600">

                        Administration

                    </p>

                    <h1 className="mt-1 text-2xl
                                   font-bold
                                   text-slate-900
                                   md:text-3xl">

                        Payment Management

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Monitor transactions and refund requests.

                    </p>

                </div>

                <button
                    type="button"
                    disabled={loading || busy}
                    onClick={() =>
                        setRefreshKey(previous => previous + 1)
                    }
                    className="flex items-center
                               justify-center gap-2
                               rounded-xl bg-red-600
                               px-5 py-3 text-sm
                               font-semibold text-white
                               hover:bg-red-700
                               disabled:opacity-50"
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            {/* STATISTICS CARDS */}

            <div className="grid grid-cols-1
                            gap-4 sm:grid-cols-2
                            xl:grid-cols-3">

                <PaymentStatCard
                    title="Total Payment Records"
                    value={stats.totalPayments}
                    icon={Wallet}
                    color="bg-blue-50 text-blue-600"
                />

                <PaymentStatCard
                    title="Gross Collected"
                    value={formatCurrency(
                        stats.grossCollected
                    )}
                    icon={IndianRupee}
                    color="bg-green-50 text-green-600"
                />

                <PaymentStatCard
                    title="COD Orders"
                    value={stats.codPayments}
                    icon={Banknote}
                    color="bg-amber-50 text-amber-600"
                />

                <PaymentStatCard
                    title="Online Orders"
                    value={stats.onlinePayments}
                    icon={CreditCard}
                    color="bg-purple-50 text-purple-600"
                />

                <PaymentStatCard
                    title="Pending Payments"
                    value={stats.pendingPayments}
                    icon={Clock}
                    color="bg-orange-50 text-orange-600"
                />

                <PaymentStatCard
                    title="Refunded Amount"
                    value={formatCurrency(
                        stats.refundedAmount
                    )}
                    icon={Undo2}
                    color="bg-red-50 text-red-600"
                />

            </div>


            {/* EXTRA STATISTICS */}

            <div className="grid gap-3
                            sm:grid-cols-3">

                {[
                    [
                        "Failed Payments",
                        stats.failedPayments
                    ],
                    [
                        "Unverified Records",
                        stats.unverifiedPayments
                    ],
                    [
                        "Active Refund Requests",
                        stats.pendingRefunds
                    ]
                ].map(([label, value]) => (

                    <div
                        key={label}
                        className="flex justify-between
                                   rounded-xl border
                                   bg-white p-4 text-sm"
                    >

                        <span className="text-slate-500">
                            {label}
                        </span>

                        <strong>{value ?? "—"}</strong>

                    </div>

                ))}

            </div>


            {/* MESSAGES */}

            {success && (

                <div
                    role="status"
                    className="rounded-xl bg-green-50
                               p-4 text-sm text-green-700"
                >

                    {success}

                    <button
                        onClick={() => setSuccess("")}
                        className="float-right"
                    >
                        <X size={16} />
                    </button>

                </div>

            )}

            {(error || statsError) && (

                <div
                    role="alert"
                    className="flex gap-3 rounded-xl
                               bg-red-50 p-4
                               text-sm text-red-700"
                >

                    <AlertCircle size={20} />

                    <div>
                        {error && <p>{error}</p>}
                        {statsError && <p>{statsError}</p>}
                    </div>

                </div>

            )}


            {/* PAYMENT TABLE */}

            <div className="overflow-hidden
                            rounded-2xl border
                            border-slate-200
                            bg-white shadow-sm">

                {/* FILTERS */}

                <div className="space-y-4
                                border-b p-5">

                    <div className="relative">

                        <Search
                            size={18}
                            className="absolute left-3
                                       top-1/2
                                       -translate-y-1/2
                                       text-slate-400"
                        />

                        <input
                            type="search"
                            aria-label="Search payments"
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search customer, order ID or payment ID..."
                            className={`${inputClass} pl-10`}
                        />

                    </div>

                    <div className="grid gap-3
                                    sm:grid-cols-2
                                    xl:grid-cols-3">

                        <select
                            aria-label="Payment method"
                            value={paymentMethod}
                            onChange={event => {

                                setPaymentMethod(
                                    event.target.value
                                );

                                setPage(1);

                            }}
                            className={inputClass}
                        >

                            <option value="all">
                                All Payment Methods
                            </option>

                            <option value="cod">
                                Cash on Delivery
                            </option>

                            <option value="razorpay">
                                Razorpay
                            </option>

                        </select>

                        <select
                            aria-label="Payment status"
                            value={paymentStatus}
                            onChange={event => {

                                setPaymentStatus(
                                    event.target.value
                                );

                                setPage(1);

                            }}
                            className={inputClass}
                        >

                            <option value="all">
                                All Payment Statuses
                            </option>

                            {PAYMENT_STATUSES.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {formatStatus(item)}

                                </option>

                            ))}

                        </select>

                        <button
                            onClick={clearFilters}
                            className="rounded-xl border
                                       border-slate-200
                                       px-4 py-3 text-sm
                                       hover:bg-slate-50"
                        >

                            Clear Filters

                        </button>

                        <div>

                            <label
                                htmlFor="payment-from"
                                className="mb-1 block
                                           text-xs text-slate-500"
                            >

                                From Date

                            </label>

                            <input
                                id="payment-from"
                                type="date"
                                value={fromDate}
                                max={toDate || undefined}
                                onChange={event => {

                                    setFromDate(
                                        event.target.value
                                    );

                                    setPage(1);

                                }}
                                className={inputClass}
                            />

                        </div>

                        <div>

                            <label
                                htmlFor="payment-to"
                                className="mb-1 block
                                           text-xs text-slate-500"
                            >

                                To Date

                            </label>

                            <input
                                id="payment-to"
                                type="date"
                                value={toDate}
                                min={fromDate || undefined}
                                onChange={event => {

                                    setToDate(
                                        event.target.value
                                    );

                                    setPage(1);

                                }}
                                className={inputClass}
                            />

                        </div>

                    </div>

                </div>


                {/* LOADING SKELETON */}

                {loading ? (

                    <div className="space-y-4 p-5">

                        {Array.from(
                            { length: 6 },
                            (_, index) => (

                                <div
                                    key={index}
                                    className="h-16
                                               animate-pulse
                                               rounded-xl
                                               bg-slate-100"
                                />

                            )
                        )}

                    </div>

                ) : error ? (

                    <div className="py-16 text-center">

                        <AlertCircle
                            size={40}
                            className="mx-auto text-red-400"
                        />

                        <p className="mt-3 text-slate-500">
                            Unable to load payments
                        </p>

                    </div>

                ) : payments.length === 0 ? (

                    <div className="py-16 text-center">

                        <Wallet
                            size={44}
                            className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold">

                            No payments found

                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-500">

                            Try changing your filters.

                        </p>

                    </div>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full
                                          min-w-[1100px]
                                          text-left text-sm">

                            <thead className="bg-slate-50
                                              text-xs uppercase
                                              text-slate-500">

                                <tr>

                                    {[
                                        "Order ID",
                                        "Customer",
                                        "Method",
                                        "Amount",
                                        "Payment Status",
                                        "Date",
                                        "Action"
                                    ].map(heading => (

                                        <th
                                            key={heading}
                                            className="px-5 py-4"
                                        >

                                            {heading}

                                        </th>

                                    ))}

                                </tr>

                            </thead>

                            <tbody className="divide-y
                                              divide-slate-100">

                                {payments.map(payment => (

                                    <tr
                                        key={payment._id}
                                        className="hover:bg-slate-50"
                                    >

                                        <td className="px-5 py-4
                                                       font-semibold
                                                       text-red-600">

                                            #{payment._id
                                                .slice(-6)
                                                .toUpperCase()}

                                        </td>

                                        <td className="px-5 py-4">

                                            <p className="font-medium">

                                                {payment.customer?.fullName
                                                    || "Unknown Customer"}

                                            </p>

                                            <p className="mt-1 text-xs
                                                          text-slate-500">

                                                {payment.customer?.email}

                                            </p>

                                        </td>

                                        <td className="px-5 py-4">

                                            <div className="flex
                                                            items-center
                                                            gap-2">

                                                {payment.paymentMethod === "cod"

                                                    ? <Banknote
                                                        size={18}
                                                        className="text-green-600"
                                                    />

                                                    : <CreditCard
                                                        size={18}
                                                        className="text-blue-600"
                                                    />

                                                }

                                                {payment.paymentMethod === "cod"
                                                    ? "COD"
                                                    : payment.paymentMethod}

                                            </div>

                                        </td>

                                        <td className="px-5 py-4
                                                       font-semibold">

                                            {formatCurrency(
                                                payment.grandTotal
                                            )}

                                        </td>

                                        <td className="px-5 py-4">

                                            <PaymentBadge
                                                status={payment.paymentStatus}
                                            />

                                        </td>

                                        <td className="px-5 py-4
                                                       text-xs
                                                       text-slate-500">

                                            {formatDate(
                                                payment.createdAt
                                            )}

                                        </td>

                                        <td className="px-5 py-4">

                                            <button
                                                onClick={() =>
                                                    setSelectedId(
                                                        payment._id
                                                    )
                                                }
                                                className="inline-flex
                                                           items-center gap-2
                                                           rounded-lg
                                                           bg-red-50
                                                           px-3 py-2
                                                           text-xs font-semibold
                                                           text-red-600
                                                           hover:bg-red-100"
                                            >

                                                <Eye size={16} />

                                                View Details

                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}


                {/* PAGINATION */}

                {!error && (

                    <div className="flex flex-wrap
                                    items-center
                                    justify-between gap-4
                                    border-t p-5">

                        <p className="text-sm text-slate-500">

                            Total {pagination.totalPayments}
                            {" "}payment records

                        </p>

                        <div className="flex items-center gap-2">

                            <button
                                aria-label="Previous page"
                                disabled={page <= 1 || loading}
                                onClick={() =>
                                    setPage(previous => previous - 1)
                                }
                                className="rounded-lg border p-2
                                           disabled:opacity-40"
                            >

                                <ChevronLeft size={18} />

                            </button>

                            <span className="rounded-lg
                                             bg-red-600
                                             px-4 py-2
                                             text-sm text-white">

                                {page} / {
                                    Math.max(
                                        1,
                                        pagination.totalPages
                                    )
                                }

                            </span>

                            <button
                                aria-label="Next page"
                                disabled={
                                    page >= pagination.totalPages ||
                                    loading
                                }
                                onClick={() =>
                                    setPage(previous => previous + 1)
                                }
                                className="rounded-lg border p-2
                                           disabled:opacity-40"
                            >

                                <ChevronRight size={18} />

                            </button>

                        </div>

                    </div>

                )}

            </div>


            {/* TRANSACTION DETAILS MODAL */}

            {selectedId && (

                <div className="fixed inset-0 z-50
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Payment details"
                        className="max-h-[90vh] w-full
                                   max-w-3xl overflow-y-auto
                                   rounded-2xl bg-white shadow-xl"
                    >

                        <div className="sticky top-0 z-10
                                        flex items-center
                                        justify-between
                                        border-b bg-white p-5">

                            <div>

                                <h2 className="text-xl font-bold">

                                    Transaction Details

                                </h2>

                                <p className="mt-1 break-all
                                              text-xs text-slate-500">

                                    {selectedId}

                                </p>

                            </div>

                            <button
                                aria-label="Close details"
                                disabled={busy}
                                onClick={() => {

                                    setSelectedId(null);

                                    setDetails(null);

                                }}
                                className="rounded-lg p-2
                                           hover:bg-slate-100"
                            >

                                <X size={22} />

                            </button>

                        </div>


                        {detailsLoading ? (

                            <div className="flex
                                            justify-center py-20">

                                <LoaderCircle
                                    size={32}
                                    className="animate-spin
                                               text-red-600"
                                />

                            </div>

                        ) : detailsError ? (

                            <p className="p-6 text-red-600">

                                {detailsError}

                            </p>

                        ) : selectedPayment && (

                            <div className="space-y-5 p-6">


                                {/* PAYMENT AMOUNT */}

                                <div className="rounded-2xl
                                                bg-red-50 p-6
                                                text-center">

                                    <p className="text-sm
                                                  text-slate-500">

                                        Order Amount

                                    </p>

                                    <h2 className="mt-2
                                                   text-4xl
                                                   font-bold
                                                   text-red-600">

                                        {formatCurrency(
                                            selectedPayment.grandTotal
                                        )}

                                    </h2>

                                    <div className="mt-3">

                                        <PaymentBadge
                                            status={
                                                selectedPayment.paymentStatus
                                            }
                                        />

                                    </div>

                                </div>


                                {/* PAYMENT INFORMATION */}

                                <div className="grid gap-4
                                                rounded-xl border p-5
                                                sm:grid-cols-2">

                                    {[
                                        [
                                            "Customer",
                                            selectedPayment.customer?.fullName
                                        ],
                                        [
                                            "Email",
                                            selectedPayment.customer?.email
                                        ],
                                        [
                                            "Restaurant",
                                            selectedPayment.restaurantName
                                        ],
                                        [
                                            "Payment Method",
                                            selectedPayment.paymentMethod
                                        ],
                                        [
                                            "Order Status",
                                            formatStatus(
                                                selectedPayment.status
                                            )
                                        ],
                                        [
                                            "Order Date",
                                            formatDate(
                                                selectedPayment.createdAt
                                            )
                                        ],
                                        [
                                            "Paid At",
                                            formatDate(
                                                selectedPayment.paidAt
                                            )
                                        ],
                                        [
                                            "Refunded Amount",
                                            formatCurrency(
                                                selectedPayment.refundedAmount
                                            )
                                        ],
                                        [
                                            "Razorpay Order ID",
                                            selectedPayment.razorpayOrderId
                                        ],
                                        [
                                            "Razorpay Payment ID",
                                            selectedPayment.razorpayPaymentId
                                        ]
                                    ].map(([label, value]) => (

                                        <div key={label}>

                                            <p className="text-xs
                                                          text-slate-500">

                                                {label}

                                            </p>

                                            <p className="mt-1
                                                          break-all
                                                          text-sm
                                                          font-medium">

                                                {value ?? "Not recorded"}

                                            </p>

                                        </div>

                                    ))}

                                </div>


                                {/* VERIFY PAYMENT */}

                                {selectedPayment.paymentMethod
                                    === "razorpay" && (

                                    <div className="rounded-xl
                                                    border p-5">

                                        <h3 className="font-semibold">

                                            Gateway Verification

                                        </h3>

                                        <p className="mt-2 text-sm
                                                      text-slate-500">

                                            Check payment information
                                            directly with Razorpay.

                                        </p>

                                        <button
                                            disabled={busy}
                                            onClick={handleVerify}
                                            className="mt-4 flex
                                                       items-center gap-2
                                                       rounded-xl
                                                       bg-slate-900
                                                       px-4 py-3
                                                       text-sm text-white
                                                       disabled:opacity-50"
                                        >

                                            <ShieldCheck size={18} />

                                            {busy
                                                ? "Please wait..."
                                                : "Verify Payment"}

                                        </button>

                                        {gateway && (

                                            <div className="mt-4
                                                            space-y-2
                                                            rounded-xl
                                                            bg-slate-50
                                                            p-4 text-sm">

                                                <p>

                                                    Gateway Status:
                                                    {" "}
                                                    <strong>
                                                        {gateway.status}
                                                    </strong>

                                                </p>

                                                <p>

                                                    Captured:
                                                    {" "}
                                                    {gateway.captured
                                                        ? "Yes"
                                                        : "No"}

                                                </p>

                                                <p>

                                                    Gateway Amount:
                                                    {" "}
                                                    {formatCurrency(
                                                        gateway.amount
                                                    )}

                                                </p>

                                                <p>

                                                    Refunded:
                                                    {" "}
                                                    {formatCurrency(
                                                        gateway.refundedAmount
                                                    )}

                                                </p>

                                            </div>

                                        )}

                                    </div>

                                )}


                                {/* REFUND HISTORY */}

                                <div className="rounded-xl
                                                border p-5">

                                    <h3 className="font-semibold">

                                        Refund History

                                    </h3>

                                    {!details.refunds?.length ? (

                                        <p className="mt-3
                                                      text-sm
                                                      text-slate-500">

                                            No refund requests found.

                                        </p>

                                    ) : (

                                        <div className="mt-4 space-y-3">

                                            {details.refunds.map(refund => (

                                                <div
                                                    key={refund._id}
                                                    className="rounded-xl
                                                               bg-slate-50 p-4"
                                                >

                                                    <div className="flex
                                                                    justify-between">

                                                        <strong>

                                                            {formatCurrency(
                                                                refund.amountPaise / 100
                                                            )}

                                                        </strong>

                                                        <span className="text-xs
                                                                         capitalize
                                                                         text-slate-600">

                                                            {refund.status}

                                                        </span>

                                                    </div>

                                                    <p className="mt-2
                                                                  text-sm
                                                                  text-slate-600">

                                                        {refund.reason}

                                                    </p>

                                                    <p className="mt-2
                                                                  text-xs
                                                                  text-slate-500">

                                                        {formatDate(
                                                            refund.createdAt
                                                        )}

                                                    </p>

                                                </div>

                                            ))}

                                        </div>

                                    )}

                                </div>


                                {/* REFUND REQUEST FORM */}

                                {canRequestRefund && (

                                    <form
                                        onSubmit={handleRefund}
                                        className="space-y-4
                                                   rounded-xl border
                                                   border-red-200 p-5"
                                    >

                                        <h3 className="font-semibold">

                                            Request Refund

                                        </h3>

                                        <p className="text-sm
                                                      text-slate-500">

                                            Submit a refund request
                                            for authorized review.

                                        </p>

                                        <input
                                            type="number"
                                            aria-label="Refund amount"
                                            min="0.01"
                                            step="0.01"
                                            required
                                            disabled={busy}
                                            value={refundAmount}
                                            onChange={event =>
                                                setRefundAmount(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Refund amount in INR"
                                            className={inputClass}
                                        />

                                        <textarea
                                            aria-label="Refund reason"
                                            rows={3}
                                            required
                                            maxLength={300}
                                            disabled={busy}
                                            value={refundReason}
                                            onChange={event =>
                                                setRefundReason(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Enter refund reason..."
                                            className={inputClass}
                                        />

                                        <button
                                            type="submit"
                                            disabled={busy}
                                            className="flex w-full
                                                       items-center
                                                       justify-center gap-2
                                                       rounded-xl
                                                       bg-red-600
                                                       px-4 py-3
                                                       font-semibold
                                                       text-white
                                                       hover:bg-red-700
                                                       disabled:opacity-50"
                                        >

                                            <Undo2 size={18} />

                                            {busy
                                                ? "Submitting..."
                                                : "Request Refund"}

                                        </button>

                                    </form>

                                )}

                                {actionError && (

                                    <p
                                        role="alert"
                                        className="rounded-xl
                                                   bg-red-50 p-4
                                                   text-sm text-red-700"
                                    >

                                        {actionError}

                                    </p>

                                )}

                                {success && (

                                    <p
                                        role="status"
                                        className="rounded-xl
                                                   bg-green-50 p-4
                                                   text-sm text-green-700"
                                    >

                                        {success}

                                    </p>

                                )}

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}