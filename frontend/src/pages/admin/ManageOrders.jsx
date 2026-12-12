import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    ShoppingBag,
    Clock,
    CheckCircle2,
    XCircle,
    CreditCard,
    IndianRupee,
    Search,
    RefreshCw,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    AlertCircle,
    Package
} from "lucide-react";

import adminApi from "../../services/adminApi";

import OrderTimeline from
    "../../components/admin/OrderTimeline";


// ========================================
// HELPER FUNCTIONS
// ========================================

function formatCurrency(value) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR"

    }).format(Number(value || 0));

}


function formatDate(value) {

    if (!value) return "—";

    return new Date(value).toLocaleString(
        "en-IN",
        {
            timeZone: "Asia/Kolkata",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );

}


function formatStatus(status) {

    return String(status || "unknown")
        .replaceAll("_", " ");

}


function formatAddress(address) {

    if (!address) return "Not available";

    if (typeof address === "string") {

        return address;

    }

    return [

        address.fullName,

        address.street,

        address.addressLine1,

        address.addressLine2,

        address.city,

        address.state,

        address.pincode || address.postalCode

    ].filter(Boolean).join(", ") || "Not available";

}


// ========================================
// STATUS BADGE
// ========================================

function StatusBadge({ status }) {

    const colors = {

        payment_pending:
            "bg-purple-50 text-purple-700",

        payment_failed:
            "bg-red-50 text-red-700",

        placed:
            "bg-amber-50 text-amber-700",

        confirmed:
            "bg-blue-50 text-blue-700",

        accepted:
            "bg-blue-50 text-blue-700",

        preparing:
            "bg-orange-50 text-orange-700",

        ready:
            "bg-cyan-50 text-cyan-700",

        out_for_delivery:
            "bg-indigo-50 text-indigo-700",

        delivered:
            "bg-green-50 text-green-700",

        cancelled:
            "bg-red-50 text-red-700",

        rejected:
            "bg-red-50 text-red-700"

    };


    return (

        <span className={`inline-flex
            whitespace-nowrap rounded-full
            px-3 py-1 text-xs font-semibold
            capitalize
            ${colors[status] ||
                "bg-slate-100 text-slate-600"}`}>

            {formatStatus(status)}

        </span>

    );

}


// ========================================
// STAT CARD
// ========================================

function OrderStatCard({

    title,

    value,

    icon: Icon,

    color

}) {

    return (

        <div className="rounded-2xl border
                        border-slate-200
                        bg-white p-5 shadow-sm">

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

export default function ManageOrders() {

    const [orders, setOrders] = useState([]);

    const [stats, setStats] = useState({});

    const [restaurants, setRestaurants] =
        useState([]);

    const [statuses, setStatuses] =
        useState([]);


    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [status, setStatus] = useState("all");

    const [restaurant, setRestaurant] =
        useState("all");

    const [paymentMethod, setPaymentMethod] =
        useState("all");

    const [fromDate, setFromDate] = useState("");

    const [toDate, setToDate] = useState("");


    const [page, setPage] = useState(1);

    const [pagination, setPagination] =
        useState({

            currentPage: 1,

            totalOrders: 0,

            totalPages: 0,

            limit: 10

        });


    const [loading, setLoading] =
        useState(true);

    const [error, setError] = useState("");

    const [metaError, setMetaError] =
        useState("");

    const [success, setSuccess] = useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);


    const [selectedOrderId, setSelectedOrderId] =
        useState(null);

    const orderDialogRef = useRef(null);

    const orderDialogCloseRef = useRef(null);

    const [orderDetails, setOrderDetails] =
        useState(null);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [detailsError, setDetailsError] =
        useState("");


    const [newStatus, setNewStatus] =
        useState("");

    const [note, setNote] = useState("");

    const [updating, setUpdating] =
        useState(false);

    const [actionError, setActionError] =
        useState("");

    useEffect(() => {

        if (!selectedOrderId) return undefined;

        const dialog = orderDialogRef.current;

        if (!dialog) return undefined;

        const previouslyFocusedElement =
            document.activeElement;

        const focusableSelector = [
            "a[href]",
            "button:not([disabled])",
            "input:not([disabled])",
            "select:not([disabled])",
            "textarea:not([disabled])",
            "[tabindex]:not([tabindex='-1'])"
        ].join(", ");

        orderDialogCloseRef.current?.focus();

        function handleDialogKeyDown(event) {

            if (event.key !== "Tab") return;

            const focusableElements = Array.from(
                dialog.querySelectorAll(focusableSelector)
            ).filter((element) =>
                element.getClientRects().length > 0
            );

            if (focusableElements.length === 0) {
                event.preventDefault();
                dialog.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];
            const activeElement = document.activeElement;

            if (
                event.shiftKey &&
                (
                    activeElement === firstElement ||
                    !dialog.contains(activeElement)
                )
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                (
                    activeElement === lastElement ||
                    !dialog.contains(activeElement)
                )
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        }

        document.addEventListener(
            "keydown",
            handleDialogKeyDown
        );

        return () => {

            document.removeEventListener(
                "keydown",
                handleDialogKeyDown
            );

            if (
                previouslyFocusedElement instanceof HTMLElement &&
                previouslyFocusedElement.isConnected
            ) {
                previouslyFocusedElement.focus();
            }

        };

    }, [selectedOrderId]);


// ========================================
// SEARCH DEBOUNCE
// ========================================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(1);

        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


// ========================================
// FETCH STATISTICS AND FILTERS
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchMetadata() {

            try {

                setMetaError("");

                const [
                    statsResponse,
                    filtersResponse
                ] = await Promise.all([

                    adminApi.get(
                        "/admin/orders/stats",
                        {
                            signal: controller.signal
                        }
                    ),

                    adminApi.get(
                        "/admin/orders/filters",
                        {
                            signal: controller.signal
                        }
                    )

                ]);


                if (controller.signal.aborted) return;


                setStats(
                    statsResponse.data.stats
                );

                setRestaurants(
                    filtersResponse.data.restaurants || []
                );

                setStatuses(
                    filtersResponse.data.statuses || []
                );

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.code === "ERR_CANCELED"
                ) return;

                setMetaError(
                    error.response?.data?.message ||
                    "Unable to load statistics or filters."
                );

            }

        }

        fetchMetadata();

        return () => controller.abort();

    }, [refreshKey]);


// ========================================
// FETCH ORDERS
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchOrders() {

            try {

                setLoading(true);

                setError("");


                if (
                    fromDate &&
                    toDate &&
                    fromDate > toDate
                ) {

                    setOrders([]);

                    setError(
                        "End date must not be before start date."
                    );

                    return;

                }


                const response = await adminApi.get(

                    "/admin/orders",

                    {

                        params: {

                            search: debouncedSearch,

                            status,

                            restaurant,

                            paymentMethod,

                            fromDate: fromDate || undefined,

                            toDate: toDate || undefined,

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


                setOrders(data.orders || []);

                setPagination(data.pagination);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.code === "ERR_CANCELED"
                ) return;

                setOrders([]);

                setError(

                    error.response?.data?.message ||

                    "Unable to fetch orders."

                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }


        fetchOrders();

        return () => controller.abort();

    }, [

        debouncedSearch,

        status,

        restaurant,

        paymentMethod,

        fromDate,

        toDate,

        page,

        refreshKey

    ]);


// ========================================
// FETCH ORDER DETAILS
// ========================================

    useEffect(() => {

        if (!selectedOrderId) return;

        const controller = new AbortController();

        async function fetchDetails() {

            try {

                setDetailsLoading(true);

                setDetailsError("");

                setOrderDetails(null);

                setNewStatus("");

                setNote("");

                setActionError("");


                const response = await adminApi.get(

                    `/admin/orders/${selectedOrderId}`,

                    {
                        signal: controller.signal
                    }

                );


                if (controller.signal.aborted) return;

                setOrderDetails(response.data.order);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.code === "ERR_CANCELED"
                ) return;

                setDetailsError(

                    error.response?.data?.message ||

                    "Unable to load order details."

                );

            } finally {

                if (!controller.signal.aborted) {

                    setDetailsLoading(false);

                }

            }

        }

        fetchDetails();

        return () => controller.abort();

    }, [selectedOrderId, refreshKey]);


// ========================================
// UPDATE ORDER STATUS
// ========================================

    async function handleStatusUpdate() {

        if (!orderDetails || updating) return;


        if (!newStatus || !note.trim()) {

            setActionError(

                "Select a status and enter an update note."

            );

            return;

        }


        const allowed =
            orderDetails.allowedTransitions || [];


        if (!allowed.includes(newStatus)) {

            setActionError(
                "Invalid status transition."
            );

            return;

        }


        const confirmed = window.confirm(

            `Change order status from ${
                formatStatus(orderDetails.status)
            } to ${
                formatStatus(newStatus)
            }?`

        );


        if (!confirmed) return;


        try {

            setUpdating(true);

            setActionError("");

            setSuccess("");


            const response = await adminApi.patch(

                `/admin/orders/${orderDetails._id}/status`,

                {

                    expectedStatus: orderDetails.status,

                    status: newStatus,

                    note: note.trim()

                }

            );


            setSuccess(response.data.message);

            setNewStatus("");

            setNote("");

            setRefreshKey(previous => previous + 1);

        } catch (error) {

            setActionError(

                error.response?.data?.message ||

                "Unable to update order status."

            );

        } finally {

            setUpdating(false);

        }

    }


// ========================================
// CLEAR FILTERS
// ========================================

    function clearFilters() {

        setSearch("");

        setDebouncedSearch("");

        setStatus("all");

        setRestaurant("all");

        setPaymentMethod("all");

        setFromDate("");

        setToDate("");

        setPage(1);

    }


// ========================================
// SUCCESS MESSAGE TIMEOUT
// ========================================

    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {

            setSuccess("");

        }, 4000);

        return () => clearTimeout(timer);

    }, [success]);


    const inputClass =
        "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100";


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

                    <p className="text-sm
                                  font-medium
                                  text-red-600">

                        Administration

                    </p>

                    <h1 className="mt-1 text-2xl
                                   font-bold
                                   text-slate-900
                                   md:text-3xl">

                        Order Management

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Monitor and manage customer orders.

                    </p>

                </div>


                <button
                    type="button"
                    disabled={loading || updating}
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

                <OrderStatCard
                    title="Total Orders"
                    value={stats.totalOrders}
                    icon={ShoppingBag}
                    color="bg-blue-50 text-blue-600"
                />

                <OrderStatCard
                    title="Active Orders"
                    value={stats.activeOrders}
                    icon={Clock}
                    color="bg-amber-50 text-amber-600"
                />

                <OrderStatCard
                    title="Delivered Orders"
                    value={stats.deliveredOrders}
                    icon={CheckCircle2}
                    color="bg-green-50 text-green-600"
                />

                <OrderStatCard
                    title="Payment Pending"
                    value={stats.paymentPendingOrders}
                    icon={CreditCard}
                    color="bg-purple-50 text-purple-600"
                />

                <OrderStatCard
                    title="Cancelled Orders"
                    value={stats.cancelledOrders}
                    icon={XCircle}
                    color="bg-red-50 text-red-600"
                />

                <OrderStatCard
                    title="Delivered Order Value"
                    value={
                        stats.deliveredOrderValue == null
                            ? "—"
                            : formatCurrency(
                                stats.deliveredOrderValue
                            )
                    }
                    icon={IndianRupee}
                    color="bg-emerald-50 text-emerald-600"
                />

            </div>


            {/* SUCCESS MESSAGE */}

            {success && (

                <div
                    role="status"
                    className="flex items-center gap-3
                               rounded-xl border
                               border-green-200
                               bg-green-50 p-4
                               text-sm text-green-700"
                >

                    <CheckCircle2 size={20} />

                    {success}

                </div>

            )}


            {/* ERROR MESSAGE */}

            {(error || metaError) && (

                <div
                    role="alert"
                    className="flex items-center gap-3
                               rounded-xl border
                               border-red-200
                               bg-red-50 p-4
                               text-sm text-red-700"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    <div>

                        {error && <p>{error}</p>}

                        {metaError && <p>{metaError}</p>}

                    </div>

                </div>

            )}


            {/* ORDER TABLE CONTAINER */}

            <div className="overflow-hidden
                            rounded-2xl border
                            border-slate-200
                            bg-white shadow-sm">


                {/* SEARCH AND FILTERS */}

                <div className="space-y-4
                                border-b
                                border-slate-100 p-5">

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
                            aria-label="Search orders"
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search full order ID, customer or restaurant..."
                            className={`${inputClass} pl-10`}
                        />

                    </div>


                    <div className="grid grid-cols-1
                                    gap-3 sm:grid-cols-2
                                    xl:grid-cols-3">

                        {/* STATUS FILTER */}

                        <select
                            aria-label="Order status"
                            value={status}
                            onChange={event => {

                                setStatus(event.target.value);

                                setPage(1);

                            }}
                            className={inputClass}
                        >

                            <option value="all">
                                All Status
                            </option>

                            {statuses.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {formatStatus(item)}

                                </option>

                            ))}

                        </select>


                        {/* RESTAURANT FILTER */}

                        <select
                            aria-label="Restaurant"
                            value={restaurant}
                            onChange={event => {

                                setRestaurant(
                                    event.target.value
                                );

                                setPage(1);

                            }}
                            className={inputClass}
                        >

                            <option value="all">
                                All Restaurants
                            </option>

                            {restaurants.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </option>

                            ))}

                        </select>


                        {/* PAYMENT FILTER */}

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


                        {/* FROM DATE */}

                        <div>

                            <label
                                htmlFor="from-date"
                                className="mb-1 block
                                           text-xs
                                           text-slate-500"
                            >

                                From Date

                            </label>

                            <input
                                id="from-date"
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


                        {/* TO DATE */}

                        <div>

                            <label
                                htmlFor="to-date"
                                className="mb-1 block
                                           text-xs
                                           text-slate-500"
                            >

                                To Date

                            </label>

                            <input
                                id="to-date"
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


                        {/* CLEAR FILTERS */}

                        <button
                            type="button"
                            onClick={clearFilters}
                            className="self-end rounded-xl
                                       border border-slate-200
                                       px-4 py-3 text-sm
                                       font-medium
                                       text-slate-600
                                       hover:bg-slate-50"
                        >

                            Clear Filters

                        </button>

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
                                    className="flex
                                               animate-pulse
                                               items-center
                                               gap-4
                                               border-b
                                               border-slate-100
                                               py-4"
                                >

                                    <div className="h-10 w-10
                                                    rounded-xl
                                                    bg-slate-200" />

                                    <div className="flex-1
                                                    space-y-3">

                                        <div className="h-4 w-1/3
                                                        rounded
                                                        bg-slate-200" />

                                        <div className="h-3 w-1/2
                                                        rounded
                                                        bg-slate-100" />

                                    </div>

                                    <div className="h-7 w-24
                                                    rounded-full
                                                    bg-slate-200" />

                                </div>

                            )
                        )}

                    </div>

                ) : error ? (

                    <div className="py-16 text-center">

                        <AlertCircle
                            size={40}
                            className="mx-auto text-red-400"
                        />

                        <p className="mt-3 text-slate-600">

                            Unable to load orders.

                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setRefreshKey(previous => previous + 1)
                            }
                            className="mt-4 rounded-lg
                                       bg-red-600
                                       px-4 py-2
                                       text-sm text-white"
                        >

                            Try Again

                        </button>

                    </div>

                ) : orders.length === 0 ? (

                    /* EMPTY STATE */

                    <div className="py-16 text-center">

                        <ShoppingBag
                            size={42}
                            className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold
                                       text-slate-800">

                            No orders found

                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-500">

                            Try changing your filters.

                        </p>

                    </div>

                ) : (

                    /* ORDER TABLE */

                    <div className="overflow-x-auto">

                        <table className="w-full
                                          min-w-[1100px]
                                          text-left text-sm">

                            <thead className="bg-slate-50
                                              text-xs
                                              uppercase
                                              text-slate-500">

                                <tr>

                                    {[
                                        "Order ID",
                                        "Customer",
                                        "Restaurant",
                                        "Amount",
                                        "Payment",
                                        "Status",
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

                                {orders.map(order => (

                                    <tr
                                        key={order._id}
                                        className="hover:bg-slate-50"
                                    >

                                        <td className="px-5 py-4
                                                       font-semibold
                                                       text-red-600">

                                            #{order._id
                                                .slice(-6)
                                                .toUpperCase()}

                                        </td>


                                        <td className="px-5 py-4">

                                            <p className="font-medium
                                                          text-slate-900">

                                                {order.customer?.fullName
                                                    || "Unknown Customer"}

                                            </p>

                                            <p className="mt-1
                                                          text-xs
                                                          text-slate-500">

                                                {order.customer?.email}

                                            </p>

                                        </td>


                                        <td className="px-5 py-4
                                                       text-slate-600">

                                            {order.restaurantName || "—"}

                                        </td>


                                        <td className="px-5 py-4
                                                       font-semibold">

                                            {formatCurrency(
                                                order.grandTotal
                                            )}

                                        </td>


                                        <td className="px-5 py-4">

                                            <span className="rounded-full
                                                             bg-slate-100
                                                             px-3 py-1
                                                             text-xs
                                                             font-medium">

                                                {order.paymentMethod === "cod"
                                                    ? "COD"
                                                    : order.paymentMethod === "razorpay"
                                                        ? "Razorpay"
                                                        : order.paymentMethod || "—"}

                                            </span>

                                        </td>


                                        <td className="px-5 py-4">

                                            <StatusBadge
                                                status={order.status}
                                            />

                                        </td>


                                        <td className="px-5 py-4
                                                       whitespace-nowrap
                                                       text-xs
                                                       text-slate-500">

                                            {formatDate(
                                                order.createdAt
                                            )}

                                        </td>


                                        <td className="px-5 py-4">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedOrderId(
                                                        order._id
                                                    )
                                                }
                                                className="inline-flex
                                                           items-center
                                                           gap-2
                                                           rounded-lg
                                                           bg-red-50
                                                           px-3 py-2
                                                           text-xs
                                                           font-semibold
                                                           text-red-600
                                                           hover:bg-red-100"
                                            >

                                                <Eye size={16} />

                                                View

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

                    <div className="flex flex-col
                                    gap-4 border-t
                                    border-slate-100
                                    px-5 py-4
                                    sm:flex-row
                                    sm:items-center
                                    sm:justify-between">

                        <p className="text-sm text-slate-500">

                            {pagination.totalOrders === 0
                                ? "0 orders"
                                : `Showing ${
                                    (pagination.currentPage - 1)
                                    * pagination.limit + 1
                                }–${
                                    Math.min(
                                        pagination.currentPage
                                        * pagination.limit,
                                        pagination.totalOrders
                                    )
                                } of ${pagination.totalOrders} orders`}

                        </p>


                        <div className="flex items-center gap-2">

                            <button
                                type="button"
                                aria-label="Previous page"
                                disabled={page <= 1 || loading}
                                onClick={() =>
                                    setPage(previous => previous - 1)
                                }
                                className="rounded-lg border
                                           border-slate-200 p-2
                                           hover:bg-slate-100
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
                                type="button"
                                aria-label="Next page"
                                disabled={
                                    page >= pagination.totalPages ||
                                    loading
                                }
                                onClick={() =>
                                    setPage(previous => previous + 1)
                                }
                                className="rounded-lg border
                                           border-slate-200 p-2
                                           hover:bg-slate-100
                                           disabled:opacity-40"
                            >

                                <ChevronRight size={18} />

                            </button>

                        </div>

                    </div>

                )}

            </div>


            {/* ORDER DETAILS MODAL */}

            {selectedOrderId && (

                <div className="fixed inset-0 z-50
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        ref={orderDialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Order details"
                        tabIndex={-1}
                        className="max-h-[90vh]
                                   w-full max-w-5xl
                                   overflow-y-auto
                                   rounded-2xl
                                   bg-white shadow-xl"
                    >

                        {/* MODAL HEADER */}

                        <div className="sticky top-0 z-20
                                        flex items-center
                                        justify-between
                                        border-b
                                        border-slate-100
                                        bg-white p-5">

                            <div>

                                <h2 className="text-lg
                                               font-bold
                                               text-slate-900">

                                    Order Details

                                </h2>

                                <p className="mt-1
                                              break-all
                                              text-xs
                                              text-slate-500">

                                    {selectedOrderId}

                                </p>

                            </div>

                            <button
                                ref={orderDialogCloseRef}
                                type="button"
                                aria-label="Close order details"
                                disabled={updating}
                                onClick={() => {

                                    setSelectedOrderId(null);

                                    setOrderDetails(null);

                                }}
                                className="rounded-lg p-2
                                           hover:bg-slate-100
                                           disabled:opacity-50"
                            >

                                <X size={22} />

                            </button>

                        </div>


                        {detailsLoading ? (

                            <div className="flex
                                            justify-center
                                            py-20">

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

                        ) : orderDetails && (

                            <div className="grid grid-cols-1
                                            gap-6 p-6
                                            lg:grid-cols-5">


                                {/* LEFT SECTION */}

                                <div className="space-y-5
                                                lg:col-span-3">

                                    {/* ORDER SUMMARY */}

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-5">

                                        <div className="flex
                                                        items-center
                                                        justify-between
                                                        gap-3">

                                            <h3 className="font-semibold">

                                                Order Summary

                                            </h3>

                                            <StatusBadge
                                                status={
                                                    orderDetails.status
                                                }
                                            />

                                        </div>


                                        <div className="mt-5
                                                        grid grid-cols-2
                                                        gap-4
                                                        text-sm">

                                            <div>

                                                <p className="text-slate-500">

                                                    Restaurant

                                                </p>

                                                <p className="mt-1
                                                              font-medium">

                                                    {orderDetails.restaurantName}

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-slate-500">

                                                    Payment Method

                                                </p>

                                                <p className="mt-1
                                                              font-medium
                                                              uppercase">

                                                    {orderDetails.paymentMethod}

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-slate-500">

                                                    Payment Status

                                                </p>

                                                <p className="mt-1
                                                              font-medium
                                                              capitalize">

                                                    {orderDetails.paymentStatus
                                                        || "Not recorded"}

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-slate-500">

                                                    Order Date

                                                </p>

                                                <p className="mt-1
                                                              font-medium">

                                                    {formatDate(
                                                        orderDetails.createdAt
                                                    )}

                                                </p>

                                            </div>

                                        </div>

                                    </div>


                                    {/* CUSTOMER DETAILS */}

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-5">

                                        <h3 className="font-semibold">

                                            Customer Details

                                        </h3>

                                        <p className="mt-3
                                                      font-medium">

                                            {orderDetails.customer?.fullName
                                                || "Unknown Customer"}

                                        </p>

                                        <p className="mt-1
                                                      break-all
                                                      text-sm
                                                      text-slate-500">

                                            {orderDetails.customer?.email
                                                || "—"}

                                        </p>

                                        <p className="mt-4
                                                      text-sm
                                                      font-medium">

                                            Delivery Address

                                        </p>

                                        <p className="mt-1
                                                      break-words
                                                      text-sm
                                                      text-slate-600">

                                            {formatAddress(
                                                orderDetails.deliveryAddress
                                            )}

                                        </p>

                                    </div>


                                    {/* ORDER ITEMS */}

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-5">

                                        <h3 className="mb-4
                                                       font-semibold">

                                            Ordered Food Items

                                        </h3>


                                        {!orderDetails.items?.length ? (

                                            <p className="text-sm
                                                          text-slate-500">

                                                No item details available.

                                            </p>

                                        ) : (

                                            <div className="space-y-4">

                                                {orderDetails.items.map(
                                                    (item, index) => (

                                                        <div
                                                            key={item._id || index}
                                                            className="flex
                                                                       items-center
                                                                       gap-3
                                                                       border-b
                                                                       border-slate-100
                                                                       pb-4"
                                                        >

                                                            <div className="flex
                                                                            h-12 w-12
                                                                            shrink-0
                                                                            items-center
                                                                            justify-center
                                                                            rounded-xl
                                                                            bg-red-50
                                                                            text-red-600">

                                                                <Package size={22} />

                                                            </div>


                                                            <div className="min-w-0
                                                                            flex-1">

                                                                <p className="font-medium">

                                                                    {item.name
                                                                        || item.foodName
                                                                        || item.food?.name
                                                                        || "Food Item"}

                                                                </p>

                                                                <p className="mt-1
                                                                              text-xs
                                                                              text-slate-500">

                                                                    Quantity: {
                                                                        item.quantity ?? "—"
                                                                    }

                                                                </p>

                                                            </div>


                                                            <p className="font-semibold">

                                                                {item.price != null &&
                                                                    item.quantity != null

                                                                    ? formatCurrency(
                                                                        item.price *
                                                                        item.quantity
                                                                    )

                                                                    : "—"}

                                                            </p>

                                                        </div>

                                                    )
                                                )}

                                            </div>

                                        )}


                                        <div className="mt-5
                                                        flex items-center
                                                        justify-between">

                                            <p className="font-semibold">

                                                Grand Total

                                            </p>

                                            <p className="text-xl
                                                          font-bold
                                                          text-red-600">

                                                {formatCurrency(
                                                    orderDetails.grandTotal
                                                )}

                                            </p>

                                        </div>

                                    </div>


                                    {/* UPDATE ORDER STATUS */}

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-5">

                                        <h3 className="font-semibold">

                                            Update Order Status

                                        </h3>


                                        {orderDetails
                                            .allowedTransitions?.length > 0 ? (

                                            <div className="mt-4
                                                            space-y-4">

                                                <select
                                                    aria-label="New order status"
                                                    value={newStatus}
                                                    disabled={updating}
                                                    onChange={event =>
                                                        setNewStatus(
                                                            event.target.value
                                                        )
                                                    }
                                                    className={inputClass}
                                                >

                                                    <option value="">

                                                        Select Next Status

                                                    </option>

                                                    {orderDetails
                                                        .allowedTransitions
                                                        .map(item => (

                                                            <option
                                                                key={item}
                                                                value={item}
                                                            >

                                                                {formatStatus(item)}

                                                            </option>

                                                        ))}

                                                </select>


                                                <textarea
                                                    aria-label="Status update note"
                                                    rows={3}
                                                    maxLength={300}
                                                    disabled={updating}
                                                    value={note}
                                                    onChange={event =>
                                                        setNote(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Enter reason or update note..."
                                                    className={`${inputClass}
                                                        resize-none`}
                                                />


                                                {actionError && (

                                                    <p
                                                        role="alert"
                                                        className="text-sm
                                                                   text-red-600"
                                                    >

                                                        {actionError}

                                                    </p>

                                                )}


                                                <button
                                                    type="button"
                                                    disabled={
                                                        updating ||
                                                        !newStatus ||
                                                        !note.trim()
                                                    }
                                                    onClick={handleStatusUpdate}
                                                    className="flex w-full
                                                               items-center
                                                               justify-center
                                                               gap-2
                                                               rounded-xl
                                                               bg-red-600
                                                               px-4 py-3
                                                               text-sm
                                                               font-semibold
                                                               text-white
                                                               hover:bg-red-700
                                                               disabled:opacity-50"
                                                >

                                                    {updating ? (

                                                        <>

                                                            <LoaderCircle
                                                                size={18}
                                                                className="animate-spin"
                                                            />

                                                            Updating...

                                                        </>

                                                    ) : (

                                                        "Update Status"

                                                    )}

                                                </button>

                                            </div>

                                        ) : (

                                            <p className="mt-3
                                                          text-sm
                                                          text-slate-500">

                                                No manual status updates
                                                are available for this order.

                                            </p>

                                        )}

                                    </div>

                                </div>


                                {/* RIGHT SECTION: TIMELINE */}

                                <div className="lg:col-span-2">

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-5">

                                        <OrderTimeline
                                            status={
                                                orderDetails.status
                                            }
                                            history={
                                                orderDetails.statusHistory || []
                                            }
                                        />

                                    </div>

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}