import { NavLink } from "react-router-dom";

import {
    UtensilsCrossed,
    LayoutDashboard,
    Users,
    Store,
    Utensils,
    ShoppingBag,
    CreditCard,
    ChartNoAxesCombined,
    Settings,
    ShieldCheck,
    X
} from "lucide-react";

// Sidebar navigation items
const menuItems = [
    {
        name: "Overview",
        path: "/admin/dashboard",
        icon: LayoutDashboard
    },
    {
        name: "Customers",
        path: "/admin/users",
        icon: Users
    },
    {
        name: "Food Partners",
        path: "/admin/partners",
        icon: Store
    },
    {
        name: "Food Items",
        path: "/admin/foods",
        icon: Utensils
    },
    {
        name: "Orders",
        path: "/admin/orders",
        icon: ShoppingBag
    },
    {
        name: "Payments",
        path: "/admin/payments",
        icon: CreditCard
    },
    {
        name: "Analytics",
        path: "/admin/analytics",
        icon: ChartNoAxesCombined
    },
    {
        name: "Settings",
        path: "/admin/settings",
        icon: Settings
    }
];

export default function AdminSidebar({
    collapsed,
    mobileOpen,
    onClose
}) {

    return (
        <>
            {/* Mobile Background Overlay */}

            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={onClose}
                    className="fixed inset-0 z-40
                               bg-black/50 backdrop-blur-sm
                               lg:hidden"
                />
            )}

            {/* Main Sidebar */}

            <aside
                id="admin-sidebar"
                aria-label="Admin sidebar"
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex w-72 flex-col
                    bg-[#111827] text-white
                    shadow-xl
                    transition-all duration-300
                    lg:translate-x-0

                    ${collapsed
                        ? "lg:w-20"
                        : "lg:w-64"}

                    ${mobileOpen
                        ? "translate-x-0"
                        : "-translate-x-full"}
                `}
            >

                {/* Sidebar Logo */}

                <div
                    className={`
                        flex h-20 shrink-0
                        items-center gap-3
                        border-b border-slate-700/60
                        px-5

                        ${collapsed
                            ? "lg:justify-center lg:px-0"
                            : ""}
                    `}
                >

                    <div className="flex h-11 w-11
                                    shrink-0 items-center
                                    justify-center rounded-xl
                                    bg-red-600 shadow-lg
                                    shadow-red-600/20">

                        <UtensilsCrossed
                            className="h-6 w-6"
                        />

                    </div>

                    <div className={
                        collapsed ? "lg:hidden" : ""
                    }>

                        <h1 className="text-xl font-bold
                                       tracking-tight">

                            FoodKart

                        </h1>

                        <p className="text-xs text-slate-400">

                            Admin Portal

                        </p>

                    </div>

                    {/* Mobile Close Button */}

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="ml-auto rounded-lg p-2
                                   text-slate-400
                                   hover:bg-slate-800
                                   hover:text-white
                                   lg:hidden"
                    >

                        <X className="h-5 w-5" />

                    </button>

                </div>

                {/* Navigation Section */}

                <nav
                    aria-label="Admin navigation"
                    className="flex-1 overflow-y-auto
                               px-3 py-6"
                >

                    <p className={`
                        mb-4 px-3 text-xs font-semibold
                        uppercase tracking-widest
                        text-slate-500

                        ${collapsed ? "lg:hidden" : ""}
                    `}>

                        Workspace

                    </p>

                    <div className="space-y-2">

                        {menuItems.map(
                            ({ name, path, icon: Icon }) => (

                                <NavLink
                                    key={path}
                                    to={path}
                                    onClick={onClose}
                                    aria-label={name}
                                    title={name}

                                    className={({ isActive }) =>
                                        `
                                        group flex items-center
                                        gap-3 rounded-xl
                                        px-3 py-3 text-sm
                                        font-medium
                                        transition-colors
                                        duration-200

                                        ${collapsed
                                            ? "lg:justify-center"
                                            : ""}

                                        ${isActive
                                            ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                                            : "text-slate-400 hover:bg-slate-800 hover:text-white"}
                                        `
                                    }
                                >

                                    <Icon
                                        className="h-5 w-5
                                                   shrink-0"
                                    />

                                    <span className={
                                        collapsed
                                            ? "lg:hidden"
                                            : ""
                                    }>

                                        {name}

                                    </span>

                                </NavLink>

                            )
                        )}

                    </div>

                </nav>

                {/* Sidebar Footer */}

                <div className="shrink-0 border-t
                                border-slate-700/60 p-4">

                    <div className={`
                        flex items-center gap-3
                        rounded-xl bg-slate-800/80 p-3

                        ${collapsed
                            ? "lg:justify-center lg:p-2"
                            : ""}
                    `}>

                        <ShieldCheck
                            className="h-6 w-6 shrink-0
                                       text-green-400"
                        />

                        <div className={
                            collapsed ? "lg:hidden" : ""
                        }>

                            <p className="text-xs font-semibold">

                                Admin Workspace

                            </p>

                            <p className="mt-1 text-xs
                                          text-slate-400">

                                Authorized access

                            </p>

                        </div>

                    </div>

                </div>

            </aside>
        </>
    );
}