
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../services/api";

function FoodPartnerDashboard() {
    const [foodItems, setFoodItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingFoodId, setEditingFoodId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editPrice, setEditPrice] = useState("");
    const [editCategory, setEditCategory] = useState("");
    const [savingFoodId, setSavingFoodId] = useState(null);
    const [deletingFoodId, setDeletingFoodId] = useState(null);
    const [notice, setNotice] = useState("");

    const isBusy = savingFoodId !== null || deletingFoodId !== null;

    useEffect(() => {
        let isMounted = true;

        const loadFoodItems = async () => {
            try {
                const response = await api.get(
                    "/food/partner/my-foods"
                );

                if (isMounted) {
                    setFoodItems(response.data.foodItems || []);
                    setError("");
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Unable to load your food items."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadFoodItems();

        return () => {
            isMounted = false;
        };
    }, []);

    // EDIT FOOD ITEM
    const beginEditing = (foodItem) => {
        setEditingFoodId(foodItem._id);
        setEditName(foodItem.name);
        setEditDescription(foodItem.description || "");
        setEditPrice(foodItem.price ?? "");
        setEditCategory(foodItem.category || "");
        setError("");
        setNotice("");
    };

    // SAVE UPDATED FOOD ITEM
    const saveFoodItem = async (event, foodId) => {
        event.preventDefault();

        if (isBusy) return;

        setSavingFoodId(foodId);
        setError("");
        setNotice("");

        try {
            const response = await api.patch(`/food/${foodId}`, {
                name: editName,
                description: editDescription,
                price: editPrice,
                category: editCategory,
            });

            setFoodItems((items) =>
                items.map((item) =>
                    item._id === foodId
                        ? response.data.foodItem
                        : item
                )
            );

            setEditingFoodId(null);
            setNotice("Food item updated successfully.");
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Unable to update this food item."
            );
        } finally {
            setSavingFoodId(null);
        }
    };

    // DELETE FOOD ITEM
    const deleteFoodItem = async (foodId) => {
        if (isBusy) return;

        if (
            !window.confirm(
                "Delete this food item? This cannot be undone."
            )
        ) {
            return;
        }

        setDeletingFoodId(foodId);
        setError("");
        setNotice("");

        try {
            await api.delete(`/food/${foodId}`);

            setFoodItems((items) =>
                items.filter((item) => item._id !== foodId)
            );

            setNotice("Food item deleted successfully.");
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Unable to delete this food item."
            );
        } finally {
            setDeletingFoodId(null);
        }
    };

    // DASHBOARD STATISTICS
    const totalFoods = foodItems.length;

    const pricedFoods = foodItems.filter(
        (item) =>
            Number.isFinite(Number(item.price)) &&
            Number(item.price) > 0
    ).length;

    const totalCategories = new Set(
        foodItems
            .map((item) => item.category?.trim().toLowerCase())
            .filter(Boolean)
    ).size;

    // COMMON INPUT STYLING
    const inputStyle =
        "mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 disabled:opacity-60";

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">

                {/* DASHBOARD HEADER */}
                <header className="relative mb-9 overflow-hidden rounded-3xl bg-gradient-to-r from-gray-950 via-gray-900 to-rose-950 p-7 text-white shadow-xl sm:p-10">

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl"
                    />

                    <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">

                        <div>
                            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-300">
                                🏪 Partner Dashboard
                            </span>

                            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
                                Welcome Back!
                            </h1>

                            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">
                                Manage your restaurant, update your menu
                                and grow your food business with FoodKart.
                            </p>
                        </div>

                        {/* QUICK ACTIONS */}
                        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">

                            <Link
                                to="/partner/add-food"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-7 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-rose-700"
                            >
                                + Add New Food
                            </Link>

                            <Link
                                to="/partner/orders"
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/20"
                            >
                                📦 Received Orders
                            </Link>

                        </div>
                    </div>
                </header>

                {/* DASHBOARD STATISTICS */}
                <section
                    aria-label="Food listing overview"
                    className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
                >

                    {/* TOTAL FOOD LISTINGS */}
                    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md">

                        <div className="flex items-center justify-between">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-3xl">
                                🍔
                            </span>

                            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600">
                                Menu
                            </span>
                        </div>

                        <p className="mt-5 text-4xl font-extrabold text-gray-900">
                            {loading ? "—" : totalFoods}
                        </p>

                        <p className="mt-2 text-sm font-medium text-gray-500">
                            Total Food Listings
                        </p>

                    </div>

                    {/* PRICED FOOD ITEMS */}
                    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md">

                        <div className="flex items-center justify-between">

                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-3xl">
                                💰
                            </span>

                            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-600">
                                Pricing
                            </span>

                        </div>

                        <p className="mt-5 text-4xl font-extrabold text-gray-900">
                            {loading ? "—" : pricedFoods}
                        </p>

                        <p className="mt-2 text-sm font-medium text-gray-500">
                            Items With Valid Prices
                        </p>

                    </div>

                    {/* TOTAL CATEGORIES */}
                    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md">

                        <div className="flex items-center justify-between">

                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-3xl">
                                🍽️
                            </span>

                            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
                                Categories
                            </span>

                        </div>

                        <p className="mt-5 text-4xl font-extrabold text-gray-900">
                            {loading ? "—" : totalCategories}
                        </p>

                        <p className="mt-2 text-sm font-medium text-gray-500">
                            Food Categories
                        </p>

                    </div>

                </section>

                {/* FOOD LISTINGS SECTION */}
                <section>

                    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">

                        <div>
                            <h2 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
                                My Food Listings
                            </h2>

                            <p className="mt-2 text-sm text-gray-500">
                                View, edit and manage your restaurant menu.
                            </p>
                        </div>

                        <span className="rounded-full bg-rose-100 px-4 py-2 text-xs font-bold text-rose-600">
                            {totalFoods} Food Items
                        </span>

                    </div>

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
                                Loading your food items...
                            </p>

                        </div>
                    )}

                    {/* EMPTY DASHBOARD */}
                    {!loading && !error && foodItems.length === 0 && (
                        <div className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-xl shadow-gray-200/50">

                            <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-rose-50 text-7xl">
                                🍽️
                            </div>

                            <h3 className="mt-7 text-3xl font-extrabold text-gray-900">
                                No Food Items Yet!
                            </h3>

                            <p className="mx-auto mt-4 max-w-sm leading-7 text-gray-500">
                                Start building your restaurant menu by
                                adding your first delicious food item.
                            </p>

                            <Link
                                to="/partner/add-food"
                                className="mt-8 inline-flex rounded-xl bg-rose-600 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700"
                            >
                                + Add Your First Food Item
                            </Link>

                        </div>
                    )}

                    {/* FOOD GRID */}
                    {!loading && foodItems.length > 0 && (
                        <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">

                            {foodItems.map((foodItem) => {
                                const hasPrice =
                                    Number.isFinite(
                                        Number(foodItem.price)
                                    ) &&
                                    Number(foodItem.price) > 0;

                                return (
                                    <article
                                        key={foodItem._id}
                                        className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:shadow-xl"
                                    >

                                        {/* FOOD IMAGE */}
                                        <div className="relative h-52 overflow-hidden bg-rose-50">

                                            {foodItem.photo ? (
                                                <img
                                                    src={foodItem.photo}
                                                    alt={foodItem.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-6xl">
                                                    🍽️
                                                </div>
                                            )}

                                            {/* CATEGORY BADGE */}
                                            <span className="absolute left-4 top-4 max-w-[75%] truncate rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-rose-600 shadow-sm">
                                                {foodItem.category ||
                                                    "Uncategorized"}
                                            </span>

                                            {/* PRICE STATUS */}
                                            <span
                                                className={`absolute bottom-4 right-4 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${
                                                    hasPrice
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-yellow-100 text-yellow-700"
                                                }`}
                                            >
                                                {hasPrice
                                                    ? "✓ Price Set"
                                                    : "Price Required"}
                                            </span>

                                        </div>

                                        {/* EDIT FOOD FORM */}
                                        {editingFoodId === foodItem._id ? (
                                            <form
                                                onSubmit={(event) =>
                                                    saveFoodItem(
                                                        event,
                                                        foodItem._id
                                                    )
                                                }
                                                className="space-y-4 p-5"
                                            >

                                                <div className="rounded-xl bg-rose-50 p-4">

                                                    <h3 className="font-extrabold text-rose-600">
                                                        ✏️ Edit Food Item
                                                    </h3>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        Update your food details.
                                                    </p>

                                                </div>

                                                {/* FOOD NAME */}
                                                <label className="block text-sm font-semibold text-gray-700">

                                                    Food Name

                                                    <input
                                                        type="text"
                                                        value={editName}
                                                        onChange={(event) =>
                                                            setEditName(
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Enter food name"
                                                        required
                                                        disabled={isBusy}
                                                        className={inputStyle}
                                                    />

                                                </label>

                                                {/* DESCRIPTION */}
                                                <label className="block text-sm font-semibold text-gray-700">

                                                    Description

                                                    <textarea
                                                        value={editDescription}
                                                        onChange={(event) =>
                                                            setEditDescription(
                                                                event.target.value
                                                            )
                                                        }
                                                        rows={4}
                                                        placeholder="Describe your food item"
                                                        disabled={isBusy}
                                                        className={`${inputStyle} resize-y`}
                                                    />

                                                </label>

                                                {/* PRICE */}
                                                <label className="block text-sm font-semibold text-gray-700">

                                                    Price (INR)

                                                    <input
                                                        type="number"
                                                        min="0.01"
                                                        step="0.01"
                                                        value={editPrice}
                                                        onChange={(event) =>
                                                            setEditPrice(
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Enter price"
                                                        required
                                                        disabled={isBusy}
                                                        className={inputStyle}
                                                    />

                                                </label>

                                                {/* CATEGORY */}
                                                <label className="block text-sm font-semibold text-gray-700">

                                                    Category

                                                    <input
                                                        type="text"
                                                        value={editCategory}
                                                        onChange={(event) =>
                                                            setEditCategory(
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Enter food category"
                                                        required
                                                        disabled={isBusy}
                                                        className={inputStyle}
                                                    />

                                                </label>

                                                {/* SAVE AND CANCEL */}
                                                <div className="grid grid-cols-2 gap-3 pt-2">

                                                    <button
                                                        type="submit"
                                                        disabled={isBusy}
                                                        className="rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {savingFoodId ===
                                                        foodItem._id
                                                            ? "Saving..."
                                                            : "Save Changes"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            setEditingFoodId(null)
                                                        }
                                                        className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-100 disabled:opacity-50"
                                                    >
                                                        Cancel
                                                    </button>

                                                </div>

                                            </form>
                                        ) : (
                                            /* FOOD INFORMATION */
                                            <div className="flex flex-1 flex-col p-5">

                                                <div className="flex flex-wrap items-start justify-between gap-3">

                                                    <h3 className="min-w-0 break-words text-xl font-extrabold text-gray-900">
                                                        {foodItem.name}
                                                    </h3>

                                                    {hasPrice && (
                                                        <strong className="shrink-0 text-xl font-extrabold text-rose-600">
                                                            ₹
                                                            {Number(
                                                                foodItem.price
                                                            ).toFixed(2)}
                                                        </strong>
                                                    )}

                                                </div>

                                                <p className="mt-2 text-xs font-semibold text-rose-500">
                                                    {foodItem.category ||
                                                        "Uncategorized"}
                                                </p>

                                                {!hasPrice && (
                                                    <p className="mt-3 rounded-lg bg-yellow-50 p-3 text-xs font-medium text-yellow-700">
                                                        Set a price to make
                                                        this item orderable.
                                                    </p>
                                                )}

                                                {/* DESCRIPTION */}
                                                <p className="mt-4 line-clamp-3 min-h-12 text-sm leading-6 text-gray-500">
                                                    {foodItem.description ||
                                                        "No description available."}
                                                </p>

                                                {/* CREATED DATE */}
                                                <time
                                                    dateTime={foodItem.createdAt}
                                                    className="mt-4 block text-xs text-gray-400"
                                                >
                                                    📅 Added{" "}
                                                    {foodItem.createdAt
                                                        ? new Date(
                                                              foodItem.createdAt
                                                          ).toLocaleDateString(
                                                              "en-IN"
                                                          )
                                                        : "date unavailable"}
                                                </time>

                                                {/* EDIT AND DELETE BUTTONS */}
                                                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5">

                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            beginEditing(foodItem)
                                                        }
                                                        className="rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        ✏️ Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            deleteFoodItem(
                                                                foodItem._id
                                                            )
                                                        }
                                                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {deletingFoodId ===
                                                        foodItem._id
                                                            ? "Deleting..."
                                                            : "🗑️ Delete"}
                                                    </button>

                                                </div>

                                            </div>
                                        )}

                                    </article>
                                );
                            })}

                        </div>
                    )}

                </section>

            </main>

            {/* DASHBOARD FOOTER */}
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

export default FoodPartnerDashboard;
