
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../services/api";

function AddFood() {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("");
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // IMAGE PREVIEW
    useEffect(() => {
        if (!photo) {
            setPreview("");
            return;
        }

        const imageUrl = URL.createObjectURL(photo);

        setPreview(imageUrl);

        return () => {
            URL.revokeObjectURL(imageUrl);
        };
    }, [photo]);

    // HANDLE IMAGE SELECTION
    const handlePhotoChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setMessage("Please select a valid image file.");
            event.target.value = "";
            return;
        }

        setPhoto(file);
        setMessage("");
    };

    // REMOVE SELECTED IMAGE
    const removePhoto = () => {
        setPhoto(null);
        setMessage("");
    };

    // UPLOAD FOOD ITEM
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        if (!photo) {
            setMessage("Please select a food photo.");
            return;
        }

        if (!name.trim() || !category.trim()) {
            setMessage("Please enter all required food details.");
            return;
        }

        if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
            setMessage("Please enter a valid food price.");
            return;
        }

        const formData = new FormData();

        formData.append("name", name.trim());
        formData.append("description", description.trim());
        formData.append("price", price);
        formData.append("category", category.trim());
        formData.append("photo", photo);

        try {
            setLoading(true);
            setMessage("");

            const response = await api.post("/food", formData);

            setMessage(
                response.data.message ||
                "Food added successfully"
            );

            navigate("/partner/dashboard");

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Food upload failed"
            );
        } finally {
            setLoading(false);
        }
    };

    // COMMON INPUT STYLE
    const inputStyle =
        "mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 disabled:opacity-60";

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">

            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">

                {/* BREADCRUMB */}
                <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-gray-500">

                    <Link
                        to="/partner/dashboard"
                        className="font-medium hover:text-rose-600"
                    >
                        Dashboard
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-rose-600">
                        Add Food
                    </span>

                </div>

                {/* PAGE HEADER */}
                <header className="relative mb-9 overflow-hidden rounded-3xl bg-gradient-to-r from-gray-950 via-gray-900 to-rose-950 p-7 text-white shadow-xl sm:p-10">

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl"
                    />

                    <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

                        <div>

                            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-rose-300">
                                🍽️ Restaurant Menu
                            </span>

                            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
                                Add New Food
                            </h1>

                            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">
                                Add delicious food items to your restaurant
                                menu and showcase them to your customers.
                            </p>

                        </div>

                        <Link
                            to="/partner/dashboard"
                            className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 py-4 text-sm font-bold text-white transition hover:bg-white/20"
                        >
                            ← Back to Dashboard
                        </Link>

                    </div>

                </header>

                {/* MAIN LAYOUT */}
                <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">

                    {/* ADD FOOD FORM */}
                    <form
                        onSubmit={handleSubmit}
                        className="min-w-0 space-y-6"
                    >

                        {/* IMAGE UPLOAD SECTION */}
                        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                            <div className="mb-6 flex items-center gap-4">

                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-2xl">
                                    📷
                                </span>

                                <div>
                                    <h2 className="text-xl font-extrabold text-gray-900">
                                        Food Photo
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-500">
                                        Upload a clear image of your food.
                                    </p>
                                </div>

                            </div>

                            {preview ? (

                                <div className="relative overflow-hidden rounded-2xl border border-gray-200">

                                    <img
                                        src={preview}
                                        alt="Selected food preview"
                                        className="h-72 w-full object-cover sm:h-80"
                                    />

                                    <button
                                        type="button"
                                        onClick={removePhoto}
                                        disabled={loading}
                                        aria-label="Remove selected photo"
                                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-xl font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
                                    >
                                        ×
                                    </button>

                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-12">

                                        <p className="break-all text-sm font-semibold text-white">
                                            {photo?.name}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-200">
                                            {photo
                                                ? `${(photo.size / 1024).toFixed(1)} KB`
                                                : ""}
                                        </p>

                                    </div>

                                </div>

                            ) : (

                                <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/50 p-8 text-center transition hover:border-rose-500 hover:bg-rose-50 focus-within:ring-2 focus-within:ring-rose-400">

                                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-rose-100 text-5xl">
                                        📸
                                    </span>

                                    <h3 className="mt-5 text-lg font-extrabold text-gray-900">
                                        Upload Food Image
                                    </h3>

                                    <p className="mt-2 text-sm text-gray-500">
                                        Click here to select a photo.
                                    </p>

                                    <span className="mt-5 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white">
                                        Browse Image
                                    </span>

                                    <p className="mt-4 text-xs text-gray-400">
                                        JPG, PNG, WEBP and other image formats
                                    </p>

                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoChange}
                                        disabled={loading}
                                        className="sr-only"
                                    />

                                </label>

                            )}

                        </section>

                        {/* FOOD DETAILS SECTION */}
                        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                            <div className="mb-7 flex items-center gap-4">

                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-2xl">
                                    📝
                                </span>

                                <div>
                                    <h2 className="text-xl font-extrabold text-gray-900">
                                        Food Details
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-500">
                                        Enter information about your food item.
                                    </p>
                                </div>

                            </div>

                            <div className="space-y-6">

                                {/* FOOD NAME */}
                                <label className="block text-sm font-semibold text-gray-700">

                                    Food Name
                                    <span className="ml-1 text-rose-600">*</span>

                                    <input
                                        type="text"
                                        placeholder="e.g. Cheese Burger"
                                        value={name}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        required
                                        disabled={loading}
                                        className={inputStyle}
                                    />

                                </label>

                                {/* FOOD DESCRIPTION */}
                                <label className="block text-sm font-semibold text-gray-700">

                                    Food Description

                                    <textarea
                                        placeholder="Describe your delicious food, ingredients and special flavors..."
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        rows={5}
                                        disabled={loading}
                                        className={`${inputStyle} resize-y leading-7`}
                                    />

                                    <span className="mt-2 block text-xs font-normal text-gray-400">
                                        A good description helps customers
                                        understand your food.
                                    </span>

                                </label>

                                <div className="grid gap-6 sm:grid-cols-2">

                                    {/* PRICE */}
                                    <label className="block text-sm font-semibold text-gray-700">

                                        Price (INR)
                                        <span className="ml-1 text-rose-600">*</span>

                                        <div className="relative">

                                            <span className="absolute left-4 top-1/2 mt-1 -translate-y-1/2 font-bold text-gray-500">
                                                ₹
                                            </span>

                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                placeholder="149.00"
                                                value={price}
                                                onChange={(e) =>
                                                    setPrice(e.target.value)
                                                }
                                                required
                                                disabled={loading}
                                                className={`${inputStyle} pl-9`}
                                            />

                                        </div>

                                    </label>

                                    {/* CATEGORY */}
                                    <label className="block text-sm font-semibold text-gray-700">

                                        Category
                                        <span className="ml-1 text-rose-600">*</span>

                                        <input
                                            type="text"
                                            placeholder="e.g. Pizza, Desserts"
                                            value={category}
                                            onChange={(e) =>
                                                setCategory(e.target.value)
                                            }
                                            required
                                            disabled={loading}
                                            className={inputStyle}
                                        />

                                    </label>

                                </div>

                                {/* QUICK CATEGORY OPTIONS */}
                                <div>

                                    <p className="mb-3 text-xs font-semibold text-gray-500">
                                        Popular Categories
                                    </p>

                                    <div className="flex flex-wrap gap-2">

                                        {[
                                            "Pizza",
                                            "Burger",
                                            "Biryani",
                                            "Chinese",
                                            "South Indian",
                                            "Desserts",
                                            "Beverages",
                                            "Fast Food",
                                        ].map((item) => (
                                            <button
                                                key={item}
                                                type="button"
                                                disabled={loading}
                                                aria-pressed={category === item}
                                                onClick={() =>
                                                    setCategory(item)
                                                }
                                                className={`rounded-full border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                                    category === item
                                                        ? "border-rose-600 bg-rose-600 text-white"
                                                        : "border-gray-200 bg-white text-gray-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                                                }`}
                                            >
                                                {item}
                                            </button>
                                        ))}

                                    </div>

                                </div>

                            </div>

                        </section>

                        {/* ERROR MESSAGE */}
                        {message && (
                            <div
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
                            >
                                ⚠️ {message}
                            </div>
                        )}

                        {/* SUBMIT BUTTON */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-rose-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            {loading ? (
                                <>
                                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                                    Uploading Food...
                                </>
                            ) : (
                                "＋ Publish Food Item"
                            )}

                        </button>

                        <p className="text-center text-xs leading-6 text-gray-400">
                            Your food item will be added to your restaurant
                            menu after a successful upload.
                        </p>

                    </form>

                    {/* RIGHT SIDE - LIVE PREVIEW */}
                    <aside className="space-y-6 lg:sticky lg:top-8">

                        <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-xl shadow-gray-200/50">

                            <div className="mb-5 flex items-center gap-3">

                                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-xl">
                                    👁️
                                </span>

                                <div>
                                    <h2 className="text-lg font-extrabold text-gray-900">
                                        Live Preview
                                    </h2>

                                    <p className="text-xs text-gray-500">
                                        Preview your food listing
                                    </p>
                                </div>

                            </div>

                            {/* PREVIEW FOOD CARD */}
                            <div className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm">

                                <div className="relative h-56 overflow-hidden bg-gradient-to-br from-rose-100 to-orange-100">

                                    {preview ? (
                                        <img
                                            src={preview}
                                            alt={name || "Food preview"}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full flex-col items-center justify-center">

                                            <span className="text-7xl">
                                                🍽️
                                            </span>

                                            <p className="mt-3 text-xs font-medium text-gray-500">
                                                Your food image
                                            </p>

                                        </div>
                                    )}

                                    <span className="absolute left-4 top-4 max-w-[85%] truncate rounded-full bg-white px-3 py-1.5 text-xs font-bold text-rose-600 shadow-sm">
                                        {category || "Category"}
                                    </span>

                                </div>

                                <div className="p-5">

                                    <div className="flex flex-wrap items-start justify-between gap-3">

                                        <h3 className="min-w-0 break-words text-xl font-extrabold text-gray-900">
                                            {name || "Your Food Name"}
                                        </h3>

                                        <strong className="shrink-0 text-xl font-extrabold text-rose-600">
                                            ₹
                                            {Number.isFinite(Number(price)) &&
                                            Number(price) > 0
                                                ? Number(price).toFixed(2)
                                                : "0.00"}
                                        </strong>

                                    </div>

                                    <p className="mt-4 min-h-16 whitespace-pre-wrap break-words text-sm leading-6 text-gray-500">
                                        {description ||
                                            "Your food description will appear here."}
                                    </p>

                                    <div className="mt-5 border-t border-gray-100 pt-5">

                                        <div className="rounded-xl bg-rose-600 px-4 py-3 text-center text-sm font-bold text-white">
                                            🛒 Add to Cart
                                        </div>

                                    </div>

                                </div>

                            </div>

                            <p className="mt-4 text-center text-xs text-gray-400">
                                Preview only — not yet published.
                            </p>

                        </section>

                        {/* UPLOAD TIPS */}
                        <section className="rounded-2xl border border-orange-100 bg-orange-50 p-6">

                            <h3 className="text-base font-extrabold text-gray-900">
                                💡 Tips for a Great Listing
                            </h3>

                            <ul className="mt-4 space-y-3 text-sm leading-6 text-gray-600">

                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-green-600">✓</span>
                                    Use clear, high-quality food photos.
                                </li>

                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-green-600">✓</span>
                                    Give your food a descriptive name.
                                </li>

                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-green-600">✓</span>
                                    Add an accurate food description.
                                </li>

                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-green-600">✓</span>
                                    Set the correct price and category.
                                </li>

                            </ul>

                        </section>

                    </aside>

                </div>

            </main>

            {/* FOOTER */}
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

export default AddFood;
