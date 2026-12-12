import {
    useEffect,
    useState
} from "react";

import {
    Utensils,
    Eye,
    EyeOff,
    Layers,
    Search,
    RefreshCw,
    X,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    ImageOff,
    Store
} from "lucide-react";

import adminApi from "../../services/adminApi";


// ========================================
// HELPER FUNCTIONS
// ========================================

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount ?? 0);

}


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


// ========================================
// FOOD IMAGE COMPONENT
// ========================================

function FoodImage({
    food,
    className = "h-16 w-16"
}) {

    const imageUrl = food.photo || food.image;

    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [imageUrl]);


    if (!imageUrl || failed) {

        return (

            <div className={`${className}
                flex shrink-0 items-center
                justify-center rounded-xl
                bg-slate-100 text-slate-400`}>

                <ImageOff size={24} />

            </div>

        );

    }


    return (

        <img
            src={imageUrl}
            alt={food.name || "Food item"}
            loading="lazy"
            onError={() => setFailed(true)}
            className={`${className}
                shrink-0 rounded-xl object-cover`}
        />

    );

}


// ========================================
// STAT CARD
// ========================================

function FoodStatCard({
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

                    <p className="text-sm font-medium
                                  text-slate-500">

                        {title}

                    </p>

                    <h2 className="mt-2 text-3xl
                                   font-bold text-slate-900">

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


// ========================================
// VISIBILITY BADGE
// ========================================

function VisibilityBadge({ hidden }) {

    return (

        <span className={`inline-flex items-center
            gap-1.5 rounded-full px-3 py-1
            text-xs font-semibold
            ${hidden
                ? "bg-red-50 text-red-700"
                : "bg-green-50 text-green-700"}`}>

            {hidden
                ? <EyeOff size={13} />
                : <Eye size={13} />}

            {hidden ? "Hidden" : "Visible"}

        </span>

    );

}


// ========================================
// MAIN COMPONENT
// ========================================

export default function ManageFoods() {

    const [foods, setFoods] = useState([]);

    const [stats, setStats] = useState({
        totalFoods: 0,
        visibleFoods: 0,
        hiddenFoods: 0,
        totalCategories: 0
    });


    const [categories, setCategories] =
        useState([]);

    const [restaurants, setRestaurants] =
        useState([]);


    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [category, setCategory] =
        useState("all");

    const [restaurant, setRestaurant] =
        useState("all");

    const [status, setStatus] =
        useState("all");

    const [page, setPage] = useState(1);


    const [pagination, setPagination] =
        useState({
            currentPage: 1,
            totalPages: 0,
            totalFoods: 0,
            limit: 10
        });


    const [loading, setLoading] =
        useState(true);

    const [error, setError] = useState("");

    const [filterError, setFilterError] =
        useState("");

    const [success, setSuccess] = useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);


    const [selectedFoodId, setSelectedFoodId] =
        useState(null);

    const [foodDetails, setFoodDetails] =
        useState(null);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [detailsError, setDetailsError] =
        useState("");


    const [confirmation, setConfirmation] =
        useState(null);

    const [reason, setReason] = useState("");

    const [actionError, setActionError] =
        useState("");

    const [updating, setUpdating] =
        useState(false);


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
    // FETCH FILTER OPTIONS
    // ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchFilters() {

            try {

                setFilterError("");

                const response = await adminApi.get(

                    "/admin/foods/filters",

                    {
                        signal: controller.signal
                    }

                );

                if (controller.signal.aborted) return;

                setCategories(
                    response.data.categories || []
                );

                setRestaurants(
                    response.data.restaurants || []
                );

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    controller.signal.aborted
                ) return;

                setFilterError(
                    error.response?.data?.message ||
                    "Unable to load filter options."
                );

            }

        }

        fetchFilters();

        return () => controller.abort();

    }, [refreshKey]);


    // ========================================
    // FETCH FOOD ITEMS
    // ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchFoods() {

            try {

                setLoading(true);

                setError("");

                const response = await adminApi.get(

                    "/admin/foods",

                    {

                        params: {
                            search: debouncedSearch,
                            category,
                            restaurant,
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


                setFoods(data.foods);

                setStats(data.stats);

                setPagination(data.pagination);

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    controller.signal.aborted
                ) return;

                setFoods([]);

                setError(
                    error.response?.data?.message ||
                    "Unable to fetch food items."
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        }

        fetchFoods();

        return () => controller.abort();

    }, [
        debouncedSearch,
        category,
        restaurant,
        status,
        page,
        refreshKey
    ]);


    // ========================================
    // FETCH FOOD DETAILS
    // ========================================

    useEffect(() => {

        if (!selectedFoodId) return;

        const controller = new AbortController();

        async function fetchDetails() {

            try {

                setDetailsLoading(true);

                setDetailsError("");

                setFoodDetails(null);

                const response = await adminApi.get(

                    `/admin/foods/${selectedFoodId}`,

                    {
                        signal: controller.signal
                    }

                );


                if (!controller.signal.aborted) {

                    setFoodDetails(
                        response.data.food
                    );

                }

            } catch (error) {

                if (
                    error.code === "ERR_CANCELED" ||
                    controller.signal.aborted
                ) return;

                setDetailsError(
                    error.response?.data?.message ||
                    "Unable to fetch food details."
                );

            } finally {

                if (!controller.signal.aborted) {

                    setDetailsLoading(false);

                }

            }

        }

        fetchDetails();

        return () => controller.abort();

    }, [selectedFoodId, refreshKey]);


    // ========================================
    // OPEN CONFIRMATION
    // ========================================

    function openConfirmation(food) {

        setReason("");

        setActionError("");

        setConfirmation({

            food,

            action: food.isHidden
                ? "restore"
                : "hide"

        });

    }


    // ========================================
    // UPDATE FOOD VISIBILITY
    // ========================================

    async function handleVisibilityUpdate() {

        if (!confirmation || updating) return;

        if (
            confirmation.action === "hide" &&
            !reason.trim()
        ) {

            setActionError(
                "Please enter a reason for hiding."
            );

            return;

        }


        try {

            setUpdating(true);

            setActionError("");

            setSuccess("");


            const response = await adminApi.patch(
                `/admin/foods/${confirmation.food._id}/visibility`,
                {

                    action: confirmation.action,

                    ...(confirmation.action === "hide"
                        ? { reason: reason.trim() }
                        : {})

                }

            );


            setSuccess(response.data.message);

            setConfirmation(null);

            setReason("");

            setRefreshKey(previous => previous + 1);

        } catch (error) {

            setActionError(

                error.response?.data?.message ||

                "Unable to update food visibility."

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

        setCategory("all");

        setRestaurant("all");

        setStatus("all");

        setPage(1);

    }


    // ========================================
    // AUTO DISMISS SUCCESS MESSAGE
    // ========================================

    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {

            setSuccess("");

        }, 4000);

        return () => clearTimeout(timer);

    }, [success]);


    const filterClass =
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

                    <p className="text-sm font-medium
                                  text-red-600">

                        Administration

                    </p>

                    <h1 className="mt-1 text-2xl
                                   font-bold text-slate-900
                                   md:text-3xl">

                        Food Management

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Manage and moderate restaurant
                        food items.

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


            {/* STATISTICS CARDS */}

            <div className="grid grid-cols-1 gap-4
                            sm:grid-cols-2
                            xl:grid-cols-4">

                <FoodStatCard
                    title="Total Food Items"
                    value={stats.totalFoods}
                    icon={Utensils}
                    color="bg-blue-50 text-blue-600"
                />

                <FoodStatCard
                    title="Visible Items"
                    value={stats.visibleFoods}
                    icon={Eye}
                    color="bg-green-50 text-green-600"
                />

                <FoodStatCard
                    title="Hidden Items"
                    value={stats.hiddenFoods}
                    icon={EyeOff}
                    color="bg-red-50 text-red-600"
                />

                <FoodStatCard
                    title="Categories"
                    value={stats.totalCategories}
                    icon={Layers}
                    color="bg-purple-50 text-purple-600"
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


            {/* ERROR MESSAGES */}

            {(error || filterError) && (

                <div
                    role="alert"
                    className="flex items-center gap-3
                               rounded-xl border
                               border-red-200 bg-red-50
                               p-4 text-sm text-red-700"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    <div>

                        {error && <p>{error}</p>}

                        {filterError && <p>{filterError}</p>}

                    </div>

                </div>

            )}


            {/* FOOD TABLE CONTAINER */}

            <div className="overflow-hidden
                            rounded-2xl border
                            border-slate-200
                            bg-white shadow-sm">


                {/* SEARCH AND FILTERS */}

                <div className="space-y-4 border-b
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
                            aria-label="Search food items"
                            placeholder="Search food name or description..."
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                            className={`${filterClass} pl-10`}
                        />

                    </div>


                    <div className="grid grid-cols-1
                                    gap-3 sm:grid-cols-2
                                    xl:grid-cols-4">

                        <select
                            aria-label="Food category"
                            value={category}
                            onChange={event => {

                                setCategory(event.target.value);

                                setPage(1);

                            }}
                            className={filterClass}
                        >

                            <option value="all">
                                All Categories
                            </option>

                            {categories.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </option>

                            ))}

                        </select>


                        <select
                            aria-label="Restaurant"
                            value={restaurant}
                            onChange={event => {

                                setRestaurant(event.target.value);

                                setPage(1);

                            }}
                            className={filterClass}
                        >

                            <option value="all">
                                All Restaurants
                            </option>

                            {restaurants.map(item => (

                                <option
                                    key={item._id}
                                    value={item._id}
                                >

                                    {item.name || "Restaurant"}

                                </option>

                            ))}

                        </select>


                        <select
                            aria-label="Food visibility"
                            value={status}
                            onChange={event => {

                                setStatus(event.target.value);

                                setPage(1);

                            }}
                            className={filterClass}
                        >

                            <option value="all">
                                All Status
                            </option>

                            <option value="visible">
                                Visible
                            </option>

                            <option value="hidden">
                                Hidden
                            </option>

                        </select>


                        <button
                            type="button"
                            onClick={clearFilters}
                            className="rounded-xl border
                                       border-slate-200
                                       px-4 py-3 text-sm
                                       font-medium text-slate-600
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

                                    <div className="h-16 w-16
                                                    rounded-xl
                                                    bg-slate-200" />

                                    <div className="flex-1 space-y-3">

                                        <div className="h-4 w-1/3
                                                        rounded
                                                        bg-slate-200" />

                                        <div className="h-3 w-1/2
                                                        rounded
                                                        bg-slate-100" />

                                    </div>

                                    <div className="h-8 w-20
                                                    rounded-lg
                                                    bg-slate-200" />

                                </div>

                            )
                        )}

                    </div>

                ) : error ? (

                    <div className="py-16 text-center">

                        <AlertCircle
                            size={36}
                            className="mx-auto text-red-400"
                        />

                        <p className="mt-3 text-slate-600">

                            Food items could not be loaded.

                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setRefreshKey(previous => previous + 1)
                            }
                            className="mt-4 rounded-lg
                                       bg-red-600 px-4 py-2
                                       text-sm text-white"
                        >

                            Try Again

                        </button>

                    </div>

                ) : foods.length === 0 ? (

                    /* EMPTY STATE */

                    <div className="py-16 text-center">

                        <Utensils
                            size={42}
                            className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold
                                       text-slate-800">

                            No food items found

                        </h3>

                        <p className="mt-2 text-sm
                                      text-slate-500">

                            Try changing your search or filters.

                        </p>

                    </div>

                ) : (

                    /* FOOD DATA TABLE */

                    <div className="overflow-x-auto">

                        <table className="w-full
                                          min-w-[900px]
                                          text-left text-sm">

                            <thead className="bg-slate-50
                                              text-xs uppercase
                                              text-slate-500">

                                <tr>

                                    {[
                                        "Food Item",
                                        "Restaurant",
                                        "Category",
                                        "Price",
                                        "Status",
                                        "Actions"
                                    ].map(heading => (

                                        <th
                                            key={heading}
                                            className={`px-5 py-4
                                                ${heading === "Actions"
                                                    ? "text-right"
                                                    : ""}`}
                                        >

                                            {heading}

                                        </th>

                                    ))}

                                </tr>

                            </thead>


                            <tbody className="divide-y
                                              divide-slate-100">

                                {foods.map(food => (

                                    <tr
                                        key={food._id}
                                        className="hover:bg-slate-50"
                                    >

                                        <td className="px-5 py-4">

                                            <div className="flex
                                                            items-center
                                                            gap-3">

                                                <button
                                                    type="button"
                                                    aria-label={`Preview ${food.name}`}
                                                    onClick={() =>
                                                        setSelectedFoodId(
                                                            food._id
                                                        )
                                                    }
                                                >

                                                    <FoodImage food={food} />

                                                </button>

                                                <div className="max-w-[180px]">

                                                    <p className="font-semibold
                                                                  text-slate-900">

                                                        {food.name}

                                                    </p>

                                                    <p className="mt-1
                                                                  truncate
                                                                  text-xs
                                                                  text-slate-500">

                                                        {food.description}

                                                    </p>

                                                </div>

                                            </div>

                                        </td>


                                        <td className="px-5 py-4
                                                       text-slate-600">

                                            {food.foodPartner?.name
                                                || "Unknown Restaurant"}

                                            {food.foodPartner?.status ===
                                                "suspended" && (

                                                <p className="mt-1
                                                              text-xs
                                                              text-red-500">

                                                    Suspended partner

                                                </p>

                                            )}

                                        </td>


                                        <td className="px-5 py-4">

                                            <span className="rounded-full
                                                             bg-slate-100
                                                             px-3 py-1
                                                             text-xs
                                                             text-slate-600">

                                                {food.category || "Other"}

                                            </span>

                                        </td>


                                        <td className="px-5 py-4
                                                       font-semibold
                                                       text-slate-900">

                                            {formatCurrency(food.price)}

                                        </td>


                                        <td className="px-5 py-4">

                                            <VisibilityBadge
                                                hidden={food.isHidden}
                                            />

                                        </td>


                                        <td className="px-5 py-4">

                                            <div className="flex
                                                            justify-end
                                                            gap-2">

                                                <button
                                                    type="button"
                                                    title="View food details"
                                                    aria-label={`View ${food.name}`}
                                                    onClick={() =>
                                                        setSelectedFoodId(
                                                            food._id
                                                        )
                                                    }
                                                    className="rounded-lg
                                                               border
                                                               border-slate-200
                                                               p-2
                                                               text-slate-600
                                                               hover:bg-slate-100"
                                                >

                                                    <Eye size={18} />

                                                </button>


                                                <button
                                                    type="button"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        openConfirmation(food)
                                                    }
                                                    className={`inline-flex
                                                        items-center gap-2
                                                        rounded-lg px-3 py-2
                                                        text-xs font-semibold
                                                        disabled:opacity-50
                                                        ${food.isHidden
                                                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                                                            : "bg-red-50 text-red-700 hover:bg-red-100"}`}
                                                >

                                                    {food.isHidden
                                                        ? <RefreshCw size={15} />
                                                        : <EyeOff size={15} />}

                                                    {food.isHidden
                                                        ? "Restore"
                                                        : "Hide"}

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))}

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

                        {pagination.totalFoods === 0
                            ? "0 food items"
                            : `Showing ${
                                (pagination.currentPage - 1)
                                * pagination.limit + 1
                            }–${
                                Math.min(
                                    pagination.currentPage
                                    * pagination.limit,
                                    pagination.totalFoods
                                )
                            } of ${pagination.totalFoods} items`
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
                                         px-4 py-2 text-sm
                                         text-white">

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

            </div>


            {/* FOOD DETAILS MODAL */}

            {selectedFoodId && (

                <div className="fixed inset-0 z-50
                                flex items-center
                                justify-center
                                bg-slate-950/50 p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Food details"
                        className="max-h-[90vh] w-full
                                   max-w-2xl overflow-y-auto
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

                                Food Details

                            </h2>

                            <button
                                type="button"
                                aria-label="Close food details"
                                onClick={() => {

                                    setSelectedFoodId(null);

                                    setFoodDetails(null);

                                }}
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

                        ) : foodDetails && (

                            <div className="space-y-5 p-6">

                                {/* LARGE IMAGE PREVIEW */}

                                <FoodImage
                                    food={foodDetails}
                                    className="h-64 w-full"
                                />


                                {/* NAME AND PRICE */}

                                <div className="flex
                                                items-start
                                                justify-between
                                                gap-3">

                                    <div>

                                        <h3 className="text-2xl
                                                       font-bold
                                                       text-slate-900">

                                            {foodDetails.name}

                                        </h3>

                                        <p className="mt-1 text-sm
                                                      text-slate-500">

                                            {foodDetails.category
                                                || "Other"}

                                        </p>

                                    </div>

                                    <p className="text-xl font-bold
                                                  text-red-600">

                                        {formatCurrency(
                                            foodDetails.price
                                        )}

                                    </p>

                                </div>


                                <VisibilityBadge
                                    hidden={foodDetails.isHidden}
                                />


                                {/* DESCRIPTION */}

                                <div>

                                    <h4 className="font-semibold
                                                   text-slate-900">

                                        Description

                                    </h4>

                                    <p className="mt-2 whitespace-pre-wrap
                                                  break-words text-sm
                                                  leading-relaxed
                                                  text-slate-600">

                                        {foodDetails.description
                                            || "No description available."}

                                    </p>

                                </div>


                                {/* RESTAURANT DETAILS */}

                                <div className="rounded-xl
                                                bg-slate-50 p-4">

                                    <div className="flex
                                                    items-center gap-3">

                                        <Store
                                            size={24}
                                            className="text-red-600"
                                        />

                                        <div>

                                            <p className="font-semibold">

                                                {foodDetails.foodPartner?.name
                                                    || "Unknown Restaurant"}

                                            </p>

                                            <p className="break-all
                                                          text-sm
                                                          text-slate-500">

                                                {foodDetails.foodPartner?.email
                                                    || "—"}

                                            </p>

                                        </div>

                                    </div>

                                </div>


                                {/* ADDITIONAL INFORMATION */}

                                <div className="grid grid-cols-2
                                                gap-4 rounded-xl
                                                border
                                                border-slate-200 p-4">

                                    <div>

                                        <p className="text-xs
                                                      text-slate-500">

                                            Created Date

                                        </p>

                                        <p className="mt-1
                                                      text-sm font-medium">

                                            {formatDate(
                                                foodDetails.createdAt
                                            )}

                                        </p>

                                    </div>

                                    <div>

                                        <p className="text-xs
                                                      text-slate-500">

                                            Last Updated

                                        </p>

                                        <p className="mt-1
                                                      text-sm font-medium">

                                            {formatDate(
                                                foodDetails.updatedAt
                                            )}

                                        </p>

                                    </div>

                                </div>


                                {/* MODERATION REASON */}

                                {foodDetails.isHidden && (

                                    <div className="rounded-xl
                                                    border
                                                    border-red-200
                                                    bg-red-50 p-4">

                                        <p className="font-semibold
                                                      text-red-700">

                                            Moderation Reason

                                        </p>

                                        <p className="mt-2 break-words
                                                      text-sm text-red-600">

                                            {foodDetails.hiddenReason
                                                || "No reason recorded"}

                                        </p>

                                        <p className="mt-2 text-xs
                                                      text-red-500">

                                            Hidden on: {
                                                formatDate(
                                                    foodDetails.hiddenAt
                                                )
                                            }

                                        </p>

                                    </div>

                                )}


                                {/* ACTION BUTTON */}

                                <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                        openConfirmation(foodDetails)
                                    }
                                    className={`flex w-full
                                        items-center justify-center
                                        gap-2 rounded-xl px-4 py-3
                                        text-sm font-semibold
                                        text-white
                                        ${foodDetails.isHidden
                                            ? "bg-green-600 hover:bg-green-700"
                                            : "bg-red-600 hover:bg-red-700"}`}
                                >

                                    {foodDetails.isHidden
                                        ? <RefreshCw size={18} />
                                        : <EyeOff size={18} />}

                                    {foodDetails.isHidden
                                        ? "Restore Food Item"
                                        : "Hide Food Item"}

                                </button>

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
                        aria-label="Confirm food moderation"
                        className="max-h-[90vh] w-full
                                   max-w-md overflow-y-auto
                                   rounded-2xl bg-white
                                   p-6 shadow-xl"
                    >

                        <div className={`mx-auto flex
                            h-14 w-14 items-center
                            justify-center rounded-full
                            ${confirmation.action === "hide"
                                ? "bg-red-100 text-red-600"
                                : "bg-green-100 text-green-600"}`}>

                            {confirmation.action === "hide"
                                ? <EyeOff size={28} />
                                : <Eye size={28} />}

                        </div>


                        <h2 className="mt-4 text-center
                                       text-xl font-bold">

                            {confirmation.action === "hide"
                                ? "Hide Food Item?"
                                : "Restore Food Item?"}

                        </h2>


                        <p className="mt-3 text-center
                                      text-sm text-slate-500">

                            {confirmation.action === "hide"
                                ? `${confirmation.food.name} will be unavailable for new customer orders.`
                                : `${confirmation.food.name} will no longer be hidden by admin moderation.`}

                        </p>


                        {confirmation.action === "hide" && (

                            <div className="mt-5">

                                <label
                                    htmlFor="hide-reason"
                                    className="text-sm font-medium
                                               text-slate-700"
                                >

                                    Reason for hiding

                                </label>

                                <textarea
                                    id="hide-reason"
                                    rows={4}
                                    maxLength={300}
                                    value={reason}
                                    disabled={updating}
                                    onChange={event =>
                                        setReason(event.target.value)
                                    }
                                    placeholder="Enter moderation reason..."
                                    className="mt-2 w-full
                                               resize-none
                                               rounded-xl border
                                               border-slate-200
                                               p-3 text-sm
                                               outline-none
                                               focus:border-red-500"
                                />

                                <p className="mt-1 text-right
                                              text-xs text-slate-400">

                                    {reason.length}/300

                                </p>

                            </div>

                        )}


                        {actionError && (

                            <p
                                role="alert"
                                className="mt-3 text-sm
                                           text-red-600"
                            >

                                {actionError}

                            </p>

                        )}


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
                                disabled={
                                    updating ||
                                    (
                                        confirmation.action === "hide" &&
                                        !reason.trim()
                                    )
                                }
                                onClick={handleVisibilityUpdate}
                                className={`flex items-center
                                    justify-center gap-2
                                    rounded-xl px-4 py-3
                                    text-sm font-semibold
                                    text-white
                                    disabled:opacity-50
                                    ${confirmation.action === "hide"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-green-600 hover:bg-green-700"}`}
                            >

                                {updating
                                    ? <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                      />
                                    : confirmation.action === "hide"
                                        ? "Hide Food"
                                        : "Restore Food"}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}