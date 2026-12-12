import {
    useState,
    useEffect,
    useCallback
} from "react";

import {
    Users,
    UserCheck,
    UserX,
    Search,
    RefreshCw,
    Eye,
    Ban,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    X,
    LoaderCircle,
    AlertCircle,
    ShoppingBag,
    IndianRupee
} from "lucide-react";

import adminApi from "../../services/adminApi";


// Format currency
function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount || 0);

}


// Format date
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


// Statistics card
function CustomerStatCard({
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
                            justify-between">

                <div>

                    <p className="text-sm
                                  font-medium
                                  text-slate-500">

                        {title}

                    </p>

                    <h2 className="mt-2 text-3xl
                                   font-bold
                                   text-slate-900">

                        {value}

                    </h2>

                </div>

                <div className={`rounded-xl p-3 ${color}`}>

                    <Icon size={24} />

                </div>

            </div>

        </div>

    );

}


// Main customer management component
export default function ManageUsers() {

    const [users, setUsers] = useState([]);

    const [stats, setStats] = useState({
        totalCustomers: 0,
        activeCustomers: 0,
        blockedCustomers: 0
    });

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [status, setStatus] = useState("all");

    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 0,
        totalUsers: 0,
        limit: 10
    });

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [updatingId, setUpdatingId] =
        useState(null);

    const [selectedUserId, setSelectedUserId] =
        useState(null);

    const [details, setDetails] = useState(null);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [detailsError, setDetailsError] =
        useState("");

    const [confirmUser, setConfirmUser] =
        useState(null);

    const [refreshKey, setRefreshKey] =
        useState(0);


    // Debounced search
    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(1);

        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


    // Fetch customer list
    const fetchUsers = useCallback(async (signal) => {

        try {

            setLoading(true);

            setError("");

            const response = await adminApi.get(
                "/admin/users",
                {
                    params: {
                        search: debouncedSearch,
                        status,
                        page,
                        limit: 10
                    },
                    signal
                }
            );

            if (signal.aborted) return;

            const data = response.data;

            const lastPage = Math.max(
                1,
                data.pagination.totalPages
            );

            if (page > lastPage) {

                setPage(lastPage);

                return;

            }

            setUsers(data.users);

            setStats(data.stats);

            setPagination(data.pagination);

        } catch (error) {

            if (
                error.code === "ERR_CANCELED" ||
                signal.aborted
            ) return;

            setError(
                error.response?.data?.message ||
                "Unable to load customers."
            );

        } finally {

            if (!signal.aborted) {

                setLoading(false);

            }

        }

    }, [debouncedSearch, status, page]);


    // Load customers when filters change
    useEffect(() => {

        const controller = new AbortController();

        fetchUsers(controller.signal);

        return () => controller.abort();

    }, [fetchUsers, refreshKey]);


    // Fetch individual customer details
    useEffect(() => {

        if (!selectedUserId) return;

        const controller = new AbortController();

        async function fetchDetails() {

            try {

                setDetailsLoading(true);

                setDetailsError("");

                setDetails(null);

                const response = await adminApi.get(
                    `/admin/users/${selectedUserId}`,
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
                    "Unable to load customer details."
                );

            } finally {

                if (!controller.signal.aborted) {

                    setDetailsLoading(false);

                }

            }

        }

        fetchDetails();

        return () => controller.abort();

    }, [selectedUserId]);


    // Block or unblock customer
    async function handleStatusChange() {

        if (!confirmUser || updatingId) return;

        const user = confirmUser;

        try {

            setUpdatingId(user._id);

            setError("");

            setSuccess("");

            const response = await adminApi.patch(

                `/admin/users/${user._id}/status`,

                {
                    isBlocked: !user.isBlocked
                }

            );

            setSuccess(response.data.message);

            setConfirmUser(null);

            setRefreshKey((previous) => previous + 1);

        } catch (error) {

            setConfirmUser(null);

            setError(
                error.response?.data?.message ||
                "Unable to update customer status."
            );

        } finally {

            setUpdatingId(null);

        }

    }


    // Automatically remove success message
    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {

            setSuccess("");

        }, 4000);

        return () => clearTimeout(timer);

    }, [success]);


    return (

        <div className="space-y-6">

            {/* Page Header */}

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

                        Customer Management

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        View and manage registered
                        FoodKart customers.

                    </p>

                </div>

                <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                        setRefreshKey((previous) =>
                            previous + 1
                        )
                    }
                    className="inline-flex items-center
                               justify-center gap-2
                               rounded-xl bg-red-600
                               px-5 py-3 text-sm
                               font-semibold text-white
                               transition hover:bg-red-700
                               disabled:opacity-50"
                >

                    <RefreshCw
                        size={17}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            {/* Statistics Cards */}

            <div className="grid grid-cols-1
                            gap-4 sm:grid-cols-2
                            xl:grid-cols-3">

                <CustomerStatCard
                    title="Total Customers"
                    value={stats.totalCustomers}
                    icon={Users}
                    color="bg-blue-50 text-blue-600"
                />

                <CustomerStatCard
                    title="Active Customers"
                    value={stats.activeCustomers}
                    icon={UserCheck}
                    color="bg-green-50 text-green-600"
                />

                <CustomerStatCard
                    title="Blocked Customers"
                    value={stats.blockedCustomers}
                    icon={UserX}
                    color="bg-red-50 text-red-600"
                />

            </div>


            {/* Success Message */}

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


            {/* Error Message */}

            {error && (

                <div
                    role="alert"
                    className="flex items-center
                               justify-between gap-3
                               rounded-xl border
                               border-red-200
                               bg-red-50 p-4
                               text-sm text-red-700"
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


            {/* Customer Table Container */}

            <div className="overflow-hidden
                            rounded-2xl border
                            border-slate-200
                            bg-white shadow-sm">

                {/* Search and Filters */}

                <div className="flex flex-col gap-4
                                border-b border-slate-100
                                p-5 md:flex-row
                                md:items-center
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
                            aria-label="Search customers"
                            placeholder="Search name or email..."
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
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
                        aria-label="Filter customer status"
                        value={status}
                        onChange={(e) => {

                            setStatus(e.target.value);

                            setPage(1);

                        }}
                        className="rounded-xl border
                                   border-slate-200
                                   bg-white px-4 py-3
                                   text-sm text-slate-700
                                   outline-none
                                   focus:border-red-500"
                    >

                        <option value="all">
                            All Customers
                        </option>

                        <option value="active">
                            Active Customers
                        </option>

                        <option value="blocked">
                            Blocked Customers
                        </option>

                    </select>

                </div>


                {/* Loading Skeleton */}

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
                                               py-3"
                                >

                                    <div className="h-11 w-11
                                                    rounded-full
                                                    bg-slate-200" />

                                    <div className="flex-1
                                                    space-y-2">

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

                ) : users.length === 0 ? (

                    /* Empty State */

                    <div className="px-6 py-16
                                    text-center">

                        <div className="mx-auto flex
                                        h-16 w-16
                                        items-center
                                        justify-center
                                        rounded-full
                                        bg-slate-100
                                        text-slate-400">

                            <Users size={30} />

                        </div>

                        <h3 className="mt-4 font-semibold
                                       text-slate-800">

                            No customers to display

                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-500">

                            Try refreshing or changing
                            your search filters.

                        </p>

                    </div>

                ) : (

                    /* Customer Table */

                    <div className="overflow-x-auto">

                        <table className="w-full
                                          min-w-[750px]
                                          text-left text-sm">

                            <thead className="bg-slate-50
                                              text-xs
                                              uppercase
                                              text-slate-500">

                                <tr>

                                    <th className="px-6 py-4">
                                        Customer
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

                                {users.map((user) => (

                                    <tr
                                        key={user._id}
                                        className="transition
                                                   hover:bg-slate-50"
                                    >

                                        {/* Customer Info */}

                                        <td className="px-6 py-4">

                                            <div className="flex
                                                            items-center
                                                            gap-3">

                                                <div className="flex
                                                                h-11 w-11
                                                                shrink-0
                                                                items-center
                                                                justify-center
                                                                rounded-full
                                                                bg-red-100
                                                                font-bold
                                                                text-red-600">

                                                    {user.fullName
                                                        ?.trim()
                                                        .charAt(0)
                                                        .toUpperCase()
                                                        || "U"}

                                                </div>

                                                <div>

                                                    <p className="font-semibold
                                                                  text-slate-900">

                                                        {user.fullName}

                                                    </p>

                                                    <p className="mt-1
                                                                  text-xs
                                                                  text-slate-500">

                                                        {user.email}

                                                    </p>

                                                </div>

                                            </div>

                                        </td>


                                        {/* Joined Date */}

                                        <td className="px-6 py-4
                                                       text-slate-600">

                                            {formatDate(user.createdAt)}

                                        </td>


                                        {/* Account Status */}

                                        <td className="px-6 py-4">

                                            <span className={`inline-flex
                                                items-center gap-2
                                                rounded-full px-3 py-1
                                                text-xs font-semibold
                                                ${user.isBlocked
                                                    ? "bg-red-50 text-red-700"
                                                    : "bg-green-50 text-green-700"
                                                }`}>

                                                <span className={`h-2 w-2
                                                    rounded-full
                                                    ${user.isBlocked
                                                        ? "bg-red-500"
                                                        : "bg-green-500"
                                                    }`}
                                                />

                                                {user.isBlocked
                                                    ? "Blocked"
                                                    : "Active"}

                                            </span>

                                        </td>


                                        {/* Actions */}

                                        <td className="px-6 py-4">

                                            <div className="flex
                                                            justify-end
                                                            gap-2">

                                                <button
                                                    type="button"
                                                    title="View customer"
                                                    aria-label={`View ${user.fullName}`}
                                                    onClick={() => {

                                                        setDetails(null);

                                                        setSelectedUserId(
                                                            user._id
                                                        );

                                                    }}
                                                    className="rounded-lg
                                                               border
                                                               border-slate-200
                                                               p-2
                                                               text-slate-600
                                                               hover:bg-slate-100"
                                                >

                                                    <Eye size={17} />

                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={Boolean(updatingId)}
                                                    onClick={() =>
                                                        setConfirmUser(user)
                                                    }
                                                    className={`inline-flex
                                                        items-center gap-2
                                                        rounded-lg px-3 py-2
                                                        text-xs font-semibold
                                                        disabled:opacity-50
                                                        ${user.isBlocked
                                                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                                                            : "bg-red-50 text-red-700 hover:bg-red-100"
                                                        }`}
                                                >

                                                    {user.isBlocked
                                                        ? <UserCheck size={16} />
                                                        : <Ban size={16} />
                                                    }

                                                    {user.isBlocked
                                                        ? "Unblock"
                                                        : "Block"}

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}


                {/* Pagination */}

                <div className="flex flex-col gap-4
                                border-t border-slate-100
                                px-5 py-4
                                sm:flex-row
                                sm:items-center
                                sm:justify-between">

                    <p className="text-sm text-slate-500">

                        {pagination.totalUsers === 0
                            ? "0 customers"
                            : `Showing ${
                                (pagination.currentPage - 1)
                                * pagination.limit + 1
                            }–${
                                Math.min(
                                    pagination.currentPage
                                    * pagination.limit,
                                    pagination.totalUsers
                                )
                            } of ${pagination.totalUsers} customers`
                        }

                    </p>

                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={page <= 1 || loading}
                            onClick={() =>
                                setPage((previous) => previous - 1)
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
                                         text-sm font-medium
                                         text-white">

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
                                setPage((previous) => previous + 1)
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


            {/* Customer Details Modal */}

            {selectedUserId && (

                <div className="fixed inset-0 z-50
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Customer details"
                        className="max-h-[90vh] w-full
                                   max-w-2xl
                                   overflow-y-auto
                                   rounded-2xl bg-white
                                   shadow-xl"
                    >

                        <div className="flex items-center
                                        justify-between
                                        border-b
                                        border-slate-100
                                        p-5">

                            <h2 className="text-lg
                                           font-bold
                                           text-slate-900">

                                Customer Details

                            </h2>

                            <button
                                type="button"
                                aria-label="Close customer details"
                                onClick={() =>
                                    setSelectedUserId(null)
                                }
                                className="rounded-lg p-2
                                           hover:bg-slate-100"
                            >

                                <X size={22} />

                            </button>

                        </div>

                        {detailsLoading ? (

                            <div className="flex justify-center
                                            py-16">

                                <LoaderCircle
                                    className="animate-spin
                                               text-red-600"
                                    size={32}
                                />

                            </div>

                        ) : detailsError ? (

                            <p className="p-6 text-red-600">

                                {detailsError}

                            </p>

                        ) : details && (

                            <div className="space-y-6 p-6">

                                <div className="flex
                                                items-center
                                                gap-4">

                                    <div className="flex
                                                    h-16 w-16
                                                    items-center
                                                    justify-center
                                                    rounded-full
                                                    bg-red-100
                                                    text-2xl
                                                    font-bold
                                                    text-red-600">

                                        {details.user.fullName
                                            ?.trim()
                                            .charAt(0)
                                            .toUpperCase()
                                            || "U"}

                                    </div>

                                    <div className="min-w-0">

                                        <h3 className="text-xl
                                                       font-bold">

                                            {details.user.fullName}

                                        </h3>

                                        <p className="break-all
                                                      text-sm
                                                      text-slate-500">

                                            {details.user.email}

                                        </p>

                                        <p className="mt-1 text-xs
                                                      text-slate-500">

                                            Joined {
                                                formatDate(
                                                    details.user.createdAt
                                                )
                                            }

                                        </p>

                                        <p className={`mt-1
                                            text-sm font-medium
                                            ${details.user.isBlocked
                                                ? "text-red-600"
                                                : "text-green-600"
                                            }`}>

                                            {details.user.isBlocked
                                                ? "Blocked"
                                                : "Active"}

                                        </p>

                                    </div>

                                </div>

                                {details.user.isBlocked && (

                                    <p className="rounded-lg
                                                  bg-red-50 p-3
                                                  text-sm
                                                  text-red-700">

                                        Blocked on: {
                                            formatDate(
                                                details.user.blockedAt
                                            )
                                        }

                                    </p>

                                )}

                                <div className="grid
                                                grid-cols-1
                                                gap-3
                                                sm:grid-cols-3">

                                    <CustomerStatCard
                                        title="Total Orders"
                                        value={
                                            details.orderStats.totalOrders
                                        }
                                        icon={ShoppingBag}
                                        color="bg-blue-50 text-blue-600"
                                    />

                                    <CustomerStatCard
                                        title="Delivered"
                                        value={
                                            details.orderStats.deliveredOrders
                                        }
                                        icon={CheckCircle2}
                                        color="bg-green-50 text-green-600"
                                    />

                                    <div className="rounded-xl
                                                    border
                                                    border-slate-200
                                                    p-4">

                                        <IndianRupee
                                            size={20}
                                            className="text-red-600"
                                        />

                                        <p className="mt-2 text-xs
                                                      text-slate-500">

                                            Delivered Order Value

                                        </p>

                                        <p className="mt-1
                                                      text-lg
                                                      font-bold">

                                            {formatCurrency(
                                                details.orderStats.totalSpent
                                            )}

                                        </p>

                                    </div>

                                </div>

                                <div>

                                    <h3 className="mb-3
                                                   font-semibold
                                                   text-slate-900">

                                        Recent Orders

                                    </h3>

                                    {details.recentOrders.length === 0 ? (

                                        <p className="rounded-xl
                                                      bg-slate-50
                                                      p-4 text-sm
                                                      text-slate-500">

                                            No orders found.

                                        </p>

                                    ) : (

                                        <div className="space-y-3">

                                            {details.recentOrders.map(
                                                (order) => (

                                                    <div
                                                        key={order._id}
                                                        className="flex
                                                                   items-center
                                                                   justify-between
                                                                   gap-3
                                                                   rounded-xl
                                                                   border
                                                                   border-slate-200
                                                                   p-4"
                                                    >

                                                        <div>

                                                            <p className="font-medium">

                                                                {order.restaurantName
                                                                    || "Restaurant"}

                                                            </p>

                                                            <p className="mt-1
                                                                          text-xs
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

                                                            <p className="mt-1
                                                                          text-xs
                                                                          capitalize
                                                                          text-slate-500">

                                                                {order.status
                                                                    ?.replaceAll("_", " ")}

                                                            </p>

                                                        </div>

                                                    </div>

                                                )
                                            )}

                                        </div>

                                    )}

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            )}


            {/* Block / Unblock Confirmation */}

            {confirmUser && (

                <div className="fixed inset-0 z-[60]
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Confirm account status change"
                        className="w-full max-w-md
                                   rounded-2xl bg-white
                                   p-6 shadow-xl"
                    >

                        <div className={`mx-auto flex
                            h-14 w-14 items-center
                            justify-center rounded-full
                            ${confirmUser.isBlocked
                                ? "bg-green-100 text-green-600"
                                : "bg-red-100 text-red-600"
                            }`}>

                            {confirmUser.isBlocked
                                ? <UserCheck size={28} />
                                : <Ban size={28} />
                            }

                        </div>

                        <h2 className="mt-4 text-center
                                       text-xl font-bold">

                            {confirmUser.isBlocked
                                ? "Unblock Customer?"
                                : "Block Customer?"}

                        </h2>

                        <p className="mt-3 text-center
                                      text-sm text-slate-500">

                            Are you sure you want to {
                                confirmUser.isBlocked
                                    ? "unblock"
                                    : "block"
                            } the account of {

                                confirmUser.fullName

                            }?

                        </p>

                        <p className="mt-2 text-center
                                      text-xs text-slate-500">

                            {confirmUser.isBlocked
                                ? "Customer access will be restored."
                                : "The customer will lose access to protected account features."
                            }

                        </p>

                        <div className="mt-6 grid
                                        grid-cols-2 gap-3">

                            <button
                                type="button"
                                disabled={Boolean(updatingId)}
                                onClick={() =>
                                    setConfirmUser(null)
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
                                disabled={Boolean(updatingId)}
                                onClick={handleStatusChange}
                                className={`flex items-center
                                    justify-center gap-2
                                    rounded-xl px-4 py-3
                                    text-sm font-semibold
                                    text-white
                                    disabled:opacity-50
                                    ${confirmUser.isBlocked
                                        ? "bg-green-600 hover:bg-green-700"
                                        : "bg-red-600 hover:bg-red-700"
                                    }`}
                            >

                                {updatingId ? (

                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />

                                ) : (

                                    confirmUser.isBlocked
                                        ? "Unblock"
                                        : "Block"

                                )}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}