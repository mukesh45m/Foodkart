
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import AddToCartButton from "../components/AddToCartButton";
import api from "../services/api";
import formatCurrency from "../utils/formatCurrency";

function FoodDetails() {
    const { foodId } = useParams();

    const [food, setFood] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchFood = async () => {
            setLoading(true);
            setError("");
            setFood(null);

            try {
                const response = await api.get(`/food/${foodId}`);

                if (isMounted) {
                    setFood(response.data.foodItem);
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Unable to load this food item."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchFood();

        return () => {
            isMounted = false;
        };
    }, [foodId]);

    const hasPrice =
        food &&
        Number.isFinite(Number(food.price)) &&
        Number(food.price) > 0;

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-orange-50 text-gray-900">
            <Navbar />

            <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-16">

                {/* BREADCRUMB */}
                <div className="mb-8 flex flex-wrap items-center gap-2 text-sm text-gray-500">
                    <Link
                        to="/"
                        className="font-medium transition hover:text-rose-600"
                    >
                        Home
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-rose-600">
                        Food Details
                    </span>
                </div>

                {/* LOADING STATE */}
                {loading && (
                    <div className="flex min-h-80 flex-col items-center justify-center rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-sm">
                        <div className="mb-5 h-12 w-12 animate-spin rounded-full border-4 border-rose-100 border-t-rose-600" />

                        <h2 className="text-xl font-bold text-gray-800">
                            Loading food details...
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            Preparing something delicious for you.
                        </p>
                    </div>
                )}

                {/* ERROR STATE */}
                {!loading && error && (
                    <div
                        role="alert"
                        className="mx-auto max-w-xl rounded-3xl border border-red-100 bg-white p-10 text-center shadow-sm"
                    >
                        <div className="mb-4 text-5xl">⚠️</div>

                        <h2 className="text-xl font-bold text-gray-900">
                            Unable to load food
                        </h2>

                        <p className="mt-3 text-sm text-red-600">
                            {error}
                        </p>

                        <Link
                            to="/"
                            className="mt-6 inline-flex rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-rose-700"
                        >
                            Back to Home
                        </Link>
                    </div>
                )}

                {/* FOOD NOT FOUND */}
                {!loading && !error && !food && (
                    <div className="mx-auto max-w-xl rounded-3xl bg-white p-10 text-center shadow-sm">
                        <div className="mb-4 text-5xl">🍽️</div>

                        <h2 className="text-xl font-bold text-gray-900">
                            Food item not found
                        </h2>

                        <p className="mt-3 text-gray-500">
                            This food item may no longer be available.
                        </p>

                        <Link
                            to="/"
                            className="mt-6 inline-flex rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white"
                        >
                            Explore Food
                        </Link>
                    </div>
                )}

                {/* FOOD DETAILS CARD */}
                {!loading && !error && food && (
                    <article className="grid overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl shadow-gray-200/50 lg:grid-cols-2">

                        {/* LEFT SIDE - FOOD IMAGE */}
                        <div className="relative min-h-72 overflow-hidden bg-rose-50 sm:min-h-96 lg:min-h-[520px]">
                            {food.photo ? (
                                <img
                                    src={food.photo}
                                    alt={food.name || "Food item"}
                                    className="absolute inset-0 h-full w-full object-cover"
                                />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center text-8xl">
                                    🍽️
                                </div>
                            )}

                            {/* CATEGORY BADGE */}
                            <span className="absolute left-5 top-5 max-w-[80%] truncate rounded-full bg-white/95 px-5 py-2 text-sm font-bold text-rose-600 shadow-md">
                                {food.category || "Uncategorized"}
                            </span>
                        </div>

                        {/* RIGHT SIDE - FOOD INFORMATION */}
                        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">

                            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-600">
                                ✨ Fresh & Delicious
                            </span>

                            {/* FOOD NAME */}
                            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
                                {food.name || "Food Item"}
                            </h1>

                            {/* RESTAURANT NAME */}
                            <div className="mt-5 flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl">
                                    🏪
                                </span>

                                <div>
                                    <p className="text-xs font-medium text-gray-400">
                                        Prepared by
                                    </p>

                                    <p className="font-bold text-gray-800">
                                        {food.foodPartner?.name || "Restaurant"}
                                    </p>
                                </div>
                            </div>

                            <div className="my-7 h-px bg-gray-100" />

                            {/* DESCRIPTION */}
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    About this dish
                                </h2>

                                <p className="mt-3 text-sm leading-8 text-gray-600 sm:text-base">
                                    {food.description ||
                                        "No description available."}
                                </p>
                            </div>

                            {/* PRICE */}
                            <div className="mt-8 rounded-2xl border border-rose-100 bg-rose-50/60 p-5">
                                <p className="text-sm font-medium text-gray-500">
                                    Price
                                </p>

                                <p className="mt-1 text-3xl font-extrabold text-rose-600">
                                    {hasPrice
                                        ? formatCurrency(food.price)
                                        : "Price unavailable"}
                                </p>
                            </div>

                            {/* ADD TO CART */}
                            <div className="mt-7">
                                <AddToCartButton food={food} />
                            </div>

                            {/* BACK LINK */}
                            <Link
                                to="/"
                                className="mt-7 inline-flex w-fit items-center gap-2 text-sm font-bold text-gray-600 transition hover:text-rose-600"
                            >
                                ← Back to Food
                            </Link>
                        </div>
                    </article>
                )}

                {/* BOTTOM MESSAGE */}
                {!loading && !error && food && (
                    <div className="mt-10 text-center">
                        <p className="text-sm text-gray-500">
                            ❤️ Good Food, Good Mood — FoodKart
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}

export default FoodDetails;
