import {
    useState,
    useEffect
} from "react";

import {
    Store,
    ShieldCheck,
    Clock,
    Ban,
    Search,
    RefreshCw,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Utensils,
    ShoppingBag,
    IndianRupee
} from "lucide-react";

import adminApi from "../../services/adminApi";


// ======================================
// HELPER FUNCTIONS
// ======================================

function formatDate(date) {

    if (!date) return "—";

    return new Date(date).toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );

}


function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR"

    }).format(amount || 0);

}


const statusStyles = {

    approved: "bg-green-50 text-green-700",

    pending: "bg-amber-50 text-amber-700",

    suspended: "bg-red-50 text-red-700"

};


const actionConfig = {

    pending: {
        action: "approve",
        label: "Approve",
        icon: ShieldCheck,
        style: "bg-green-50 text-green-700 hover:bg-green-100"
    },

    approved: {
        action: "suspend",
        label: "Suspend",
        icon: Ban,
        style: "bg-red-50 text-red-700 hover:bg-red-100"
    },

    suspended: {
        action: "restore",
        label: "Restore",
        icon: RefreshCw,
        style: "bg-blue-50 text-blue-700 hover:bg-blue-100"
    }

};


// ======================================
// STATISTICS CARD
// ======================================

function PartnerStatCard({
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

                <div className="min-w-0">

                    <p className="text-sm font-medium
                                  text-slate-500">

                        {title}

                    </p>

                    <h2 className="mt-2 break-words
                                   text-2xl font-bold
                                   text-slate-900">

                        {value}

                    </h2>

                </div>

                <div className={`shrink-0 rounded-xl
                                 p-3 ${color}`}>

                    <Icon size={23} />

                </div>

            </div>

        </div>

    );

}


// ======================================
// STATUS BADGE
// ======================================

function StatusBadge({ status }) {

    return (

        <span className={`inline-flex rounded-full
                          px-3 py-1 text-xs
                          font-semibold capitalize
                          ${statusStyles[status]
                            || "bg-slate-100 text-slate-600"}`}>

            {status}

        </span>

    );

}


// ======================================
// MAIN COMPONENT
// ======================================

export default function ManagePartners() {

    const [partners, setPartners] = useState([]);

    const [stats, setStats] = useState({

        totalPartners: 0,

        approvedPartners: 0,

        pendingPartners: 0,

        suspendedPartners: 0

    });


    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [status, setStatus] = useState("all");

    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({

        currentPage: 1,

        totalPages: 0,

        totalPartners: 0,

        limit: 10

    });


    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);


    const [selectedPartnerId, setSelectedPartnerId] =
        useState(null);

    const [details, setDetails] = useState(null);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [detailsError, setDetailsError] =
        useState("");


    const [confirmation, setConfirmation] =
        useState(null);

    const [updating, setUpdating] = useState(false);


    // ======================================
    // DEBOUNCED SEARCH
    // ======================================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(1);

        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


    // ======================================
    // FETCH PARTNERS
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchPartners() {

            try {

                setLoading(true);

                setError("");

                const response = await adminApi.get(

                    "/admin/partners",

                    {
                        params: {
                            search: debouncedSearch,
                            status,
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


                setPartners(data.partners);

                setStats(data.stats);

                setPagination(data.pagination);

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    controller.signal.aborted
                ) return;


                setError(

                    error.response?.data?.message ||

                    "Unable to fetch food partners."

                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }

        fetchPartners();

        return () => controller.abort();

    }, [debouncedSearch, status, page, refreshKey]);


    // ======================================
    // FETCH RESTAURANT DETAILS
    // ======================================

    useEffect(() => {

        if (!selectedPartnerId) return;

        const controller = new AbortController();

        async function fetchDetails() {

            try {

                setDetailsLoading(true);

                setDetailsError("");

                setDetails(null);


                const response = await adminApi.get(

                    `/admin/partners/${selectedPartnerId}`,

                    {
                        signal: controller.signal
                    }

                );


                if (!controller.signal.aborted) {

                    setDetails(response.data);

                }

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    controller.signal.aborted
                ) return;


                setDetailsError(

                    error.response?.data?.message ||

                    "Unable to load restaurant details."

                );

            } finally {

                if (!controller.signal.aborted) {

                    setDetailsLoading(false);

                }

            }

        }

        fetchDetails();

        return () => controller.abort();

    }, [selectedPartnerId]);


    // ======================================
    // UPDATE PARTNER STATUS
    // ======================================

    async function handleStatusUpdate() {

        if (!confirmation || updating) return;

        try {

            setUpdating(true);

            setError("");

            setSuccess("");


            const response = await adminApi.patch(

                `/admin/partners/${confirmation.partner._id}/status`,

                {
                    action: confirmation.action
                }

            );


            setSuccess(response.data.message);

            setConfirmation(null);

            setRefreshKey(previous => previous + 1);

        } catch (error) {

            setConfirmation(null);

            setError(

                error.response?.data?.message ||

                "Unable to update partner status."

            );

        } finally {

            setUpdating(false);

        }

    }


    // Remove success message automatically

    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {

            setSuccess("");

        }, 4000);

        return () => clearTimeout(timer);

    }, [success]);


    // ======================================
    // PAGE UI
    // ======================================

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
                                   font-bold text-slate-900
                                   md:text-3xl">

                        Food Partner Management

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Manage restaurants, approvals
                        and account access.

                    </p>

                </div>

                <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                        setRefreshKey(previous => previous + 1)
                    }
                    className="inline-flex items-center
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


            {/* STATISTICS */}

            <div className="grid grid-cols-1 gap-4
                            sm:grid-cols-2
                            xl:grid-cols-4">

                <PartnerStatCard
                    title="Total Partners"
                    value={stats.totalPartners}
                    icon={Store}
                    color="bg-blue-50 text-blue-600"
                />

                <PartnerStatCard
                    title="Approved"
                    value={stats.approvedPartners}
                    icon={ShieldCheck}
                    color="bg-green-50 text-green-600"
                />

                <PartnerStatCard
                    title="Pending Approval"
                    value={stats.pendingPartners}
                    icon={Clock}
                    color="bg-amber-50 text-amber-600"
                />

                <PartnerStatCard
                    title="Suspended"
                    value={stats.suspendedPartners}
                    icon={Ban}
                    color="bg-red-50 text-red-600"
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

            {error && (

                <div
                    role="alert"
                    className="flex items-center
                               justify-between gap-3
                               rounded-xl border
                               border-red-200 bg-red-50
                               p-4 text-sm text-red-700"
                >

                    <div className="flex items-center gap-2">

                        <AlertCircle size={20} />

                        {error}

                    </div>

                    <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setError("")}
                    >

                        <X size={18} />

                    </button>

                </div>

            )}


            {/* RESTAURANT TABLE */}

            <div className="overflow-hidden
                            rounded-2xl border
                            border-slate-200
                            bg-white shadow-sm">

                {/* SEARCH AND FILTERS */}

                <div className="flex flex-col gap-4
                                border-b border-slate-100
                                p-5 md:flex-row
                                md:justify-between">

                    <div className="relative w-full
                                    md:max-w-sm">

                        <Search
                            size={18}
                            className="absolute left-3
                                       top-1/2
                                       -translate-y-1/2
                                       text-slate-400"
                        />

                        <input
                            type="search"
                            aria-label="Search restaurants"
                            placeholder="Search restaurant or email..."
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                            className="w-full rounded-xl
                                       border border-slate-200
                                       bg-slate-50 py-3
                                       pl-10 pr-4 text-sm
                                       outline-none
                                       focus:border-red-500
                                       focus:ring-2
                                       focus:ring-red-100"
                        />

                    </div>

                    <select
                        aria-label="Filter restaurant status"
                        value={status}
                        onChange={event => {

                            setStatus(event.target.value);

                            setPage(1);

                        }}
                        className="rounded-xl border
                                   border-slate-200
                                   bg-white px-4 py-3
                                   text-sm outline-none
                                   focus:border-red-500"
                    >

                        <option value="all">
                            All Partners
                        </option>

                        <option value="approved">
                            Approved
                        </option>

                        <option value="pending">
                            Pending Approval
                        </option>

                        <option value="suspended">
                            Suspended
                        </option>

                    </select>

                </div>


                {/* LOADING SKELETON */}

                {loading ? (

                    <div className="space-y-4 p-5">

                        {Array.from(
                            { length: 5 },
                            (_, index) => (

                                <div
                                    key={index}
                                    className="flex animate-pulse
                                               items-center gap-4
                                               border-b
                                               border-slate-100
                                               py-4"
                                >

                                    <div className="h-12 w-12
                                                    rounded-xl
                                                    bg-slate-200" />

                                    <div className="flex-1 space-y-2">

                                        <div className="h-4 w-1/3
                                                        rounded
                                                        bg-slate-200" />

                                        <div className="h-3 w-1/2
                                                        rounded
                                                        bg-slate-100" />

                                    </div>

                                    <div className="h-7 w-20
                                                    rounded-full
                                                    bg-slate-200" />

                                </div>

                            )
                        )}

                    </div>

                ) : partners.length === 0 ? (

                    /* EMPTY STATE */

                    <div className="py-16 text-center">

                        <Store
                            size={40}
                            className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold
                                       text-slate-800">

                            No restaurants to display

                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-500">

                            Try refreshing or changing your filters.

                        </p>

                    </div>

                ) : (

                    /* DATA TABLE */

                    <div className="overflow-x-auto">

                        <table className="w-full
                                          min-w-[800px]
                                          text-left text-sm">

                            <thead className="bg-slate-50
                                              text-xs uppercase
                                              text-slate-500">

                                <tr>

                                    <th className="px-6 py-4">
                                        Restaurant
                                    </th>

                                    <th className="px-6 py-4">
                                        Contact
                                    </th>

                                    <th className="px-6 py-4">
                                        Joined Date
                                    </th>

                                    <th className="px-6 py-4">
                                        Status
                                    </th>

                                    <th className="px-6 py-4
                                                   text-right">
                                        Actions
                                    </th>

                                </tr>

                            </thead>

                            <tbody className="divide-y
                                              divide-slate-100">

                                {partners.map(partner => {

                                    const config =
                                        actionConfig[partner.status];

                                    const ActionIcon =
                                        config?.icon;

                                    return (

                                        <tr
                                            key={partner._id}
                                            className="hover:bg-slate-50"
                                        >

                                            <td className="px-6 py-4">

                                                <div className="flex
                                                                items-center
                                                                gap-3">

                                                    <div className="flex
                                                                    h-12 w-12
                                                                    shrink-0
                                                                    items-center
                                                                    justify-center
                                                                    rounded-xl
                                                                    bg-red-50
                                                                    text-red-600">

                                                        <Store size={23} />

                                                    </div>

                                                    <div>

                                                        <p className="font-semibold
                                                                      text-slate-900">

                                                            {partner.name
                                                                || "Restaurant"}

                                                        </p>

                                                        <p className="mt-1
                                                                      text-xs
                                                                      text-slate-500">

                                                            {partner.email}

                                                        </p>

                                                    </div>

                                                </div>

                                            </td>


                                            <td className="px-6 py-4
                                                           text-slate-600">

                                                <p>
                                                    {partner.contactName
                                                        || "—"}
                                                </p>

                                                <p className="mt-1
                                                              text-xs
                                                              text-slate-400">

                                                    {partner.phone || "—"}

                                                </p>

                                            </td>


                                            <td className="px-6 py-4
                                                           text-slate-600">

                                                {formatDate(
                                                    partner.createdAt
                                                )}

                                            </td>


                                            <td className="px-6 py-4">

                                                <StatusBadge
                                                    status={partner.status}
                                                />

                                            </td>


                                            <td className="px-6 py-4">

                                                <div className="flex
                                                                justify-end
                                                                gap-2">

                                                    <button
                                                        type="button"
                                                        title="View restaurant"
                                                        aria-label={`View ${partner.name}`}
                                                        onClick={() => {

                                                            setDetails(null);

                                                            setSelectedPartnerId(
                                                                partner._id
                                                            );

                                                        }}
                                                        className="rounded-lg
                                                                   border
                                                                   border-slate-200
                                                                   p-2
                                                                   text-slate-600
                                                                   hover:bg-slate-100"
                                                    >

                                                        <Eye size={18} />

                                                    </button>


                                                    {config && (

                                                        <button
                                                            type="button"
                                                            disabled={updating}
                                                            onClick={() =>
                                                                setConfirmation({
                                                                    partner,
                                                                    action: config.action,
                                                                    label: config.label
                                                                })
                                                            }
                                                            className={`inline-flex
                                                                items-center gap-2
                                                                rounded-lg px-3 py-2
                                                                text-xs font-semibold
                                                                disabled:opacity-50
                                                                ${config.style}`}
                                                        >

                                                            <ActionIcon size={16} />

                                                            {config.label}

                                                        </button>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    );

                                })}

                            </tbody>

                        </table>

                    </div>

                )}


                {/* PAGINATION */}

                <div className="flex flex-col gap-4
                                border-t border-slate-100
                                px-5 py-4 sm:flex-row
                                sm:items-center
                                sm:justify-between">

                    <p className="text-sm text-slate-500">

                        {pagination.totalPartners === 0
                            ? "0 restaurants"
                            : `Showing ${
                                (pagination.currentPage - 1)
                                * pagination.limit + 1
                            }–${
                                Math.min(
                                    pagination.currentPage
                                    * pagination.limit,
                                    pagination.totalPartners
                                )
                            } of ${pagination.totalPartners} restaurants`
                        }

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
                                Math.max(1, pagination.totalPages)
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

            </div>


            {/* RESTAURANT DETAILS MODAL */}

            {selectedPartnerId && (

                <div className="fixed inset-0 z-50
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Restaurant details"
                        className="max-h-[90vh] w-full
                                   max-w-3xl overflow-y-auto
                                   rounded-2xl bg-white
                                   shadow-xl"
                    >

                        <div className="sticky top-0 z-10
                                        flex items-center
                                        justify-between
                                        border-b border-slate-100
                                        bg-white p-5">

                            <h2 className="text-lg font-bold
                                           text-slate-900">

                                Restaurant Details

                            </h2>

                            <button
                                type="button"
                                aria-label="Close details"
                                onClick={() =>
                                    setSelectedPartnerId(null)
                                }
                                className="rounded-lg p-2
                                           hover:bg-slate-100"
                            >

                                <X size={22} />

                            </button>

                        </div>


                        {detailsLoading ? (

                            <div className="flex
                                            justify-center py-16">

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

                        ) : details && (

                            <div className="space-y-6 p-6">

                                {/* RESTAURANT PROFILE */}

                                <div className="flex
                                                items-center gap-4">

                                    <div className="flex h-16 w-16
                                                    shrink-0
                                                    items-center
                                                    justify-center
                                                    rounded-2xl
                                                    bg-red-100
                                                    text-red-600">

                                        <Store size={32} />

                                    </div>

                                    <div className="min-w-0">

                                        <h3 className="text-xl
                                                       font-bold">

                                            {details.partner.name}

                                        </h3>

                                        <p className="break-all
                                                      text-sm
                                                      text-slate-500">

                                            {details.partner.email}

                                        </p>

                                        <div className="mt-2">

                                            <StatusBadge
                                                status={
                                                    details.partner.status
                                                }
                                            />

                                        </div>

                                    </div>

                                </div>


                                {/* CONTACT INFORMATION */}

                                <div className="grid grid-cols-1
                                                gap-4 rounded-xl
                                                bg-slate-50 p-4
                                                sm:grid-cols-2">

                                    {[
                                        [
                                            "Contact Person",
                                            details.partner.contactName
                                        ],
                                        [
                                            "Phone",
                                            details.partner.phone
                                        ],
                                        [
                                            "Joined Date",
                                            formatDate(
                                                details.partner.createdAt
                                            )
                                        ],
                                        [
                                            "Address",
                                            typeof details.partner.address
                                                === "string"
                                                ? details.partner.address
                                                : "—"
                                        ]
                                    ].map(([label, value]) => (

                                        <div key={label}>

                                            <p className="text-xs
                                                          text-slate-500">

                                                {label}

                                            </p>

                                            <p className="mt-1
                                                          break-words
                                                          text-sm
                                                          font-medium">

                                                {value || "—"}

                                            </p>

                                        </div>

                                    ))}

                                </div>


                                {/* RESTAURANT STATISTICS */}

                                <div className="grid grid-cols-1
                                                gap-3 sm:grid-cols-2">

                                    <PartnerStatCard
                                        title="Food Items"
                                        value={
                                            details.stats.totalFoodItems
                                        }
                                        icon={Utensils}
                                        color="bg-orange-50 text-orange-600"
                                    />

                                    <PartnerStatCard
                                        title="Total Orders"
                                        value={
                                            details.stats.totalOrders
                                        }
                                        icon={ShoppingBag}
                                        color="bg-blue-50 text-blue-600"
                                    />

                                    <PartnerStatCard
                                        title="Delivered Orders"
                                        value={
                                            details.stats.deliveredOrders
                                        }
                                        icon={CheckCircle2}
                                        color="bg-green-50 text-green-600"
                                    />

                                    <PartnerStatCard
                                        title="Delivered Order Value"
                                        value={formatCurrency(
                                            details.stats.totalRevenue
                                        )}
                                        icon={IndianRupee}
                                        color="bg-red-50 text-red-600"
                                    />

                                </div>


                                {/* RECENT FOOD ITEMS */}

                                <div>

                                    <h3 className="mb-3
                                                   font-semibold">

                                        Recent Food Items

                                    </h3>

                                    {details.recentFoods.length === 0 ? (

                                        <p className="rounded-xl
                                                      bg-slate-50 p-4
                                                      text-sm
                                                      text-slate-500">

                                            No food items found.

                                        </p>

                                    ) : (

                                        <div className="space-y-2">

                                            {details.recentFoods.map(food => (

                                                <div
                                                    key={food._id}
                                                    className="flex
                                                               items-center
                                                               justify-between
                                                               gap-3 rounded-xl
                                                               border
                                                               border-slate-200
                                                               p-4"
                                                >

                                                    <div>

                                                        <p className="font-medium">

                                                            {food.name}

                                                        </p>

                                                        <p className="text-xs
                                                                      text-slate-500">

                                                            {food.category || "Food"}

                                                        </p>

                                                    </div>

                                                    <p className="font-semibold
                                                                  text-red-600">

                                                        {formatCurrency(food.price)}

                                                    </p>

                                                </div>

                                            ))}

                                        </div>

                                    )}

                                </div>


                                {/* RECENT ORDERS */}

                                <div>

                                    <h3 className="mb-3
                                                   font-semibold">

                                        Recent Orders

                                    </h3>

                                    {details.recentOrders.length === 0 ? (

                                        <p className="rounded-xl
                                                      bg-slate-50 p-4
                                                      text-sm
                                                      text-slate-500">

                                            No orders found.

                                        </p>

                                    ) : (

                                        <div className="space-y-2">

                                            {details.recentOrders.map(order => (

                                                <div
                                                    key={order._id}
                                                    className="flex
                                                               items-center
                                                               justify-between
                                                               gap-3 rounded-xl
                                                               border
                                                               border-slate-200
                                                               p-4"
                                                >

                                                    <div>

                                                        <p className="font-medium">

                                                            #{order._id
                                                                .slice(-8)
                                                                .toUpperCase()}

                                                        </p>

                                                        <p className="text-xs
                                                                      text-slate-500">

                                                            {formatDate(
                                                                order.createdAt
                                                            )}

                                                        </p>

                                                    </div>

                                                    <div className="text-right">

                                                        <p className="font-semibold">

                                                            {formatCurrency(
                                                                order.grandTotal
                                                            )}

                                                        </p>

                                                        <p className="text-xs
                                                                      capitalize
                                                                      text-slate-500">

                                                            {order.status
                                                                ?.replaceAll("_", " ")}

                                                        </p>

                                                    </div>

                                                </div>

                                            ))}

                                        </div>

                                    )}

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            )}


            {/* CONFIRMATION MODAL */}

            {confirmation && (

                <div className="fixed inset-0 z-[60]
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Confirm restaurant action"
                        className="w-full max-w-md
                                   rounded-2xl bg-white
                                   p-6 shadow-xl"
                    >

                        <div className={`mx-auto flex
                            h-14 w-14 items-center
                            justify-center rounded-full
                            ${confirmation.action === "suspend"
                                ? "bg-red-100 text-red-600"
                                : "bg-green-100 text-green-600"}`}>

                            {confirmation.action === "suspend"
                                ? <Ban size={28} />
                                : <ShieldCheck size={28} />}

                        </div>

                        <h2 className="mt-4 text-center
                                       text-xl font-bold">

                            {confirmation.label} Restaurant?

                        </h2>

                        <p className="mt-3 text-center
                                      text-sm text-slate-500">

                            Are you sure you want to {
                                confirmation.action
                            } {

                                confirmation.partner.name

                            }?

                        </p>

                        <p className="mt-2 text-center
                                      text-xs text-slate-500">

                            {confirmation.action === "suspend"
                                ? "Restaurant access will be restricted."
                                : "Restaurant access will be enabled."}

                        </p>

                        <div className="mt-6 grid
                                        grid-cols-2 gap-3">

                            <button
                                type="button"
                                disabled={updating}
                                onClick={() =>
                                    setConfirmation(null)
                                }
                                className="rounded-xl border
                                           border-slate-200
                                           px-4 py-3
                                           text-sm font-medium
                                           hover:bg-slate-50
                                           disabled:opacity-50"
                            >

                                Cancel

                            </button>

                            <button
                                type="button"
                                disabled={updating}
                                onClick={handleStatusUpdate}
                                className={`flex items-center
                                    justify-center gap-2
                                    rounded-xl px-4 py-3
                                    text-sm font-semibold
                                    text-white
                                    disabled:opacity-50
                                    ${confirmation.action === "suspend"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-green-600 hover:bg-green-700"}`}
                            >

                                {updating
                                    ? <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                      />
                                    : confirmation.label}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}