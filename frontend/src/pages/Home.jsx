
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import FoodCard from "../components/FoodCard";
import api from "../services/api";

const categoryIcons = {
  Pizza: "🍕",
  Burger: "🍔",
  Biryani: "🍛",
  Chinese: "🍜",
  Pasta: "🍝",
  Sandwich: "🥪",
  Cake: "🍰",
  Drinks: "🥤",
  Desserts: "🍨",
  Healthy: "🥗",
};

function Home() {
  const [foods, setFoods] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const response = await api.get("/food");
        setFoods(response.data.foodItems || []);
        setMessage("");
      } catch (error) {
        setMessage(
          error.response?.data?.message ||
          "Unable to load food items."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFoods();
  }, []);

  const categories = [
    ...new Set(
      foods.map((food) => food.category || "Uncategorized")
    ),
  ].sort((a, b) => a.localeCompare(b));

  const normalizedSearch = search.trim().toLowerCase();

  const filteredFoods = foods.filter((food) => {
    const foodName = (food.name || "").toLowerCase();
    const restaurantName = (
      food.foodPartner?.name || ""
    ).toLowerCase();

    const matchesSearch =
      foodName.includes(normalizedSearch) ||
      restaurantName.includes(normalizedSearch);

    const matchesCategory =
      category === "all" ||
      (food.category || "Uncategorized") === category;

    return matchesSearch && matchesCategory;
  });

  const scrollToFood = () => {
    document.getElementById("explore-food")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Navbar />

      {/* HERO SECTION */}
      <section className="w-full bg-gradient-to-br from-rose-50 via-white to-orange-50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:px-10 lg:py-20">

          {/* LEFT CONTENT */}
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-rose-100 px-5 py-2 text-sm font-semibold text-rose-600">
              ⚡ Fast • Fresh • Delicious
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              Delicious Food
              <br />
              Delivered{" "}
              <span className="text-rose-600">
                to You.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-8 text-gray-600">
              Discover delicious meals from your favorite
              restaurants. Fresh food, amazing flavors and
              a delightful ordering experience.
            </p>

            {/* SEARCH BAR */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                scrollToFood();
              }}
              className="mt-8 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-rose-100 bg-white p-2 shadow-xl shadow-rose-100/50"
            >
              <span className="pl-3 text-xl">🔍</span>

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search food or restaurant..."
                aria-label="Search food or restaurant"
                className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400"
              />

              <button
                type="submit"
                className="shrink-0 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
              >
                Search
              </button>
            </form>

            {/* FEATURES */}
            <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                ["🛵", "Fast Delivery", "Fresh & delicious"],
                ["🛡️", "Easy Ordering", "Simple & secure"],
                ["❤️", "Made with Love", "Quality meals"],
              ].map(([icon, title, subtitle]) => (
                <div
                  key={title}
                  className="flex items-center gap-3"
                >
                  <span className="text-3xl">{icon}</span>
                  <div>
                    <p className="text-sm font-bold text-gray-900">
                      {title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT IMAGE */}
          <div className="relative min-w-0">
            <div className="absolute -inset-4 rounded-full bg-rose-200/30 blur-3xl" />

            <img
              src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=85"
              alt="Delicious burger"
              className="relative h-72 w-full rounded-3xl object-cover shadow-2xl sm:h-96 lg:h-[430px]"
            />

            <div className="absolute bottom-5 left-4 rounded-2xl bg-white px-5 py-4 shadow-xl sm:-left-4">
              <p className="text-sm font-bold text-rose-600">
                ❤️ Good Food
              </p>
              <p className="text-xs text-gray-500">
                Good Mood!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-sm font-bold uppercase tracking-widest text-rose-600">
              What are you craving?
            </span>

            <h2 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Popular Categories
            </h2>
          </div>

          <button
            onClick={() => {
              setCategory("all");
              scrollToFood();
            }}
            className="text-sm font-semibold text-rose-600 hover:text-rose-800"
          >
            View All →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          <button
            onClick={() => {
              setCategory("all");
              scrollToFood();
            }}
            className={`flex min-h-32 flex-col items-center justify-center gap-3 rounded-2xl border p-4 transition hover:-translate-y-1 hover:shadow-lg ${
              category === "all"
                ? "border-rose-400 bg-rose-50 shadow-md"
                : "border-gray-100 bg-white shadow-sm"
            }`}
          >
            <span className="text-5xl">🍽️</span>
            <span className="font-semibold text-gray-800">
              All Food
            </span>
          </button>

          {categories.map((item) => (
            <button
              key={item}
              onClick={() => {
                setCategory(item);
                scrollToFood();
              }}
              className={`flex min-h-32 flex-col items-center justify-center gap-3 rounded-2xl border p-4 transition hover:-translate-y-1 hover:shadow-lg ${
                category === item
                  ? "border-rose-400 bg-rose-50 shadow-md"
                  : "border-gray-100 bg-white shadow-sm"
              }`}
            >
              <span className="text-5xl">
                {categoryIcons[item] || "🍴"}
              </span>

              <span className="text-center text-sm font-semibold text-gray-800">
                {item}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* FOOD LISTING */}
      <section
        id="explore-food"
        className="scroll-mt-24 bg-rose-50/40 py-16"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-sm font-bold uppercase tracking-widest text-rose-600">
                Fresh & Delicious
              </span>

              <h2 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
                Explore Our Food
              </h2>

              <p className="mt-2 text-gray-500">
                Find your next favorite meal.
              </p>
            </div>

            <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm">
              {filteredFoods.length} Food Items
            </span>
          </div>

          {/* FILTERS */}
          <div className="mb-9 grid grid-cols-1 gap-4 md:grid-cols-[1fr_240px]">
            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search food or restaurant..."
              aria-label="Filter food by name or restaurant"
              className="w-full rounded-xl border border-gray-200 bg-white px-5 py-4 text-gray-800 outline-none focus:border-rose-400"
            />

            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
              aria-label="Filter by category"
              className="w-full rounded-xl border border-gray-200 bg-white px-5 py-4 text-gray-800 outline-none focus:border-rose-400"
            >
              <option value="all">All Categories</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="rounded-2xl bg-white p-12 text-center text-gray-600">
              🍽️ Loading delicious food...
            </div>
          )}

          {/* ERROR */}
          {!loading && message && (
            <div className="rounded-2xl bg-white p-10 text-center text-red-600">
              {message}
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !message && foods.length === 0 && (
            <div className="rounded-2xl bg-white p-12 text-center">
              <h3 className="text-xl font-bold text-gray-800">
                No food available yet!
              </h3>
              <p className="mt-2 text-gray-500">
                Please check again later.
              </p>
            </div>
          )}

          {!loading &&
            !message &&
            foods.length > 0 &&
            filteredFoods.length === 0 && (
              <div className="rounded-2xl bg-white p-12 text-center">
                <h3 className="text-xl font-bold text-gray-800">
                  No matching food found!
                </h3>
                <p className="mt-2 text-gray-500">
                  Try another food name or category.
                </p>
              </div>
            )}

          {/* EXISTING FOOD CARDS */}
          {!loading &&
            !message &&
            filteredFoods.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredFoods.map((food) => (
                  <div key={food._id} className="min-w-0">
                    <FoodCard food={food} />
                  </div>
                ))}
              </div>
            )}
        </div>
      </section>

      {/* PROMOTIONAL BANNER */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center justify-between gap-8 overflow-hidden rounded-3xl bg-gradient-to-r from-rose-600 to-orange-500 p-8 text-white shadow-xl sm:p-12 md:flex-row">
          <div>
            <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold uppercase tracking-widest">
              Discover More
            </span>

            <h2 className="mt-5 text-3xl font-extrabold sm:text-4xl">
              Hungry? We've Got You!
            </h2>

            <p className="mt-3 max-w-md text-white/90">
              Explore tasty dishes and discover something
              amazing for your next meal.
            </p>

            <button
              onClick={scrollToFood}
              className="mt-6 rounded-full bg-white px-7 py-3 font-bold text-rose-600 transition hover:bg-rose-50"
            >
              Order Now →
            </button>
          </div>

          <div className="text-8xl sm:text-9xl">
            🍕
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-950 px-5 py-10 text-center text-white">
        <h2 className="text-2xl font-extrabold">
          FoodKart<span className="text-rose-500">.</span>
        </h2>

        <p className="mt-3 text-sm text-gray-400">
          Good food brings people together.
        </p>

        <p className="mt-5 text-xs text-gray-500">
          © {new Date().getFullYear()} FoodKart.
          All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default Home;
