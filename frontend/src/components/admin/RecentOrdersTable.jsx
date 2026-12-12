import { Link } from "react-router-dom";

import {
    ShoppingBag,
    ArrowUpRight,
    PackageOpen
} from "lucide-react";

// Status badge styles
const STATUS_STYLES = {
    pending: "bg-amber-50 text-amber-700",
    placed: "bg-blue-50 text-blue-700",
    confirmed: "bg-indigo-50 text-indigo-700",
    accepted: "bg-indigo-50 text-indigo-700",
    preparing: "bg-orange-50 text-orange-700",
    ready: "bg-purple-50 text-purple-700",
    out_for_delivery: "bg-cyan-50 text-cyan-700",
    delivered: "bg-green-50 text-green-700",
    cancelled: "bg-slate-100 text-slate-600",
    rejected: "bg-red-50 text-red-700",
    payment_pending: "bg-yellow-50 text-yellow-700",
    payment_failed: "bg-red-50 text-red-700"
};

// Format currency
function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        maximumFractionDigits: 2

    }).format(Number(amount) || 0);
}

// Format order status
function formatStatus(status) {

    return String(status || "unknown")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) =>
            char.toUpperCase()
        );
}

// Format order date
function formatDate(date) {

    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata"
        }
    );
}

// Format payment method
function formatPayment(method) {

    if (method === "cod") {
        return "COD";
    }

    if (method === "razorpay") {
        return "Razorpay";
    }

    return formatStatus(method);
}

export default function RecentOrdersTable({
    orders = []
}) {

    return (

        <section className="min-w-0 overflow-hidden
                            rounded-2xl border
                            border-slate-200 bg-white
                            shadow-sm">

            {/* Table Header */}

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-4 border-b
                            border-slate-100 p-5 sm:p-6">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl
                                    bg-red-50 p-3
                                    text-red-600">

                        <ShoppingBag
                            className="h-5 w-5"
                        />

                    </div>

                    <div>

                        <h3 className="text-lg font-bold
                                       text-slate-900">

                            Recent Orders

                        </h3>

                        <p className="text-xs
                                      text-slate-500">

                            Latest customer orders

                        </p>

                    </div>

                </div>

                <Link
                    to="/admin/orders"
                    className="inline-flex items-center
                               gap-2 rounded-lg
                               border border-red-100
                               bg-red-50 px-4 py-2
                               text-sm font-medium
                               text-red-600 transition
                               hover:bg-red-100"
                >

                    View All Orders

                    <ArrowUpRight
                        className="h-4 w-4"
                    />

                </Link>

            </div>

            {/* Empty State */}

            {orders.length === 0 ? (

                <div className="p-12 text-center">

                    <PackageOpen
                        className="mx-auto h-12 w-12
                                   text-slate-300"
                    />

                    <h4 className="mt-4 font-semibold
                                   text-slate-700">

                        No recent orders

                    </h4>

                    <p className="mt-2 text-sm
                                  text-slate-400">

                        New customer orders will
                        appear here.

                    </p>

                </div>

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full
                                      min-w-[900px]
                                      text-left text-sm">

                        {/* Table Head */}

                        <thead className="bg-slate-50
                                          text-xs
                                          uppercase
                                          tracking-wide
                                          text-slate-500">

                            <tr>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Order ID

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Customer

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Restaurant

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Amount

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Payment

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Status

                                </th>

                                <th scope="col"
                                    className="px-6 py-4">

                                    Date

                                </th>

                            </tr>

                        </thead>

                        {/* Table Body */}

                        <tbody className="divide-y
                                          divide-slate-100">

                            {orders.map((order) => (

                                <tr
                                    key={order._id}
                                    className="transition
                                               hover:bg-slate-50"
                                >

                                    {/* Order ID */}

                                    <td className="whitespace-nowrap
                                                   px-6 py-4
                                                   font-semibold
                                                   text-slate-900">

                                        <span title={order._id}>

                                            #
                                            {String(
                                                order._id || ""
                                            )
                                                .slice(-8)
                                                .toUpperCase()}

                                        </span>

                                    </td>

                                    {/* Customer Name */}

                                    <td className="px-6 py-4">

                                        <div className="flex
                                                        items-center
                                                        gap-3">

                                            <div className="flex
                                                            h-9 w-9
                                                            shrink-0
                                                            items-center
                                                            justify-center
                                                            rounded-full
                                                            bg-red-50
                                                            font-semibold
                                                            text-red-600">

                                                {(
                                                    order.customer
                                                        ?.fullName
                                                        ?.trim()
                                                        ?.charAt(0)
                                                    || "U"
                                                ).toUpperCase()}

                                            </div>

                                            <span className="font-medium
                                                             text-slate-700">

                                                {order.customer
                                                    ?.fullName
                                                    || "Unknown Customer"}

                                            </span>

                                        </div>

                                    </td>

                                    {/* Restaurant */}

                                    <td className="px-6 py-4
                                                   text-slate-600">

                                        {order.restaurantName
                                            || "Unknown Restaurant"}

                                    </td>

                                    {/* Order Amount */}

                                    <td className="whitespace-nowrap
                                                   px-6 py-4
                                                   font-semibold
                                                   text-slate-900">

                                        {formatCurrency(
                                            order.grandTotal
                                        )}

                                    </td>

                                    {/* Payment Method */}

                                    <td className="px-6 py-4
                                                   text-slate-600">

                                        {formatPayment(
                                            order.paymentMethod
                                        )}

                                    </td>

                                    {/* Order Status */}

                                    <td className="px-6 py-4">

                                        <span className={`
                                            inline-flex
                                            whitespace-nowrap
                                            rounded-full
                                            px-3 py-1.5
                                            text-xs font-medium

                                            ${STATUS_STYLES[
                                                order.status
                                            ] ||
                                            "bg-slate-100 text-slate-600"}
                                        `}>

                                            {formatStatus(
                                                order.status
                                            )}

                                        </span>

                                    </td>

                                    {/* Order Date */}

                                    <td className="whitespace-nowrap
                                                   px-6 py-4
                                                   text-slate-500">

                                        {formatDate(
                                            order.createdAt
                                        )}

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

            {/* Table Footer */}

            <div className="border-t
                            border-slate-100
                            px-6 py-4 text-xs
                            text-slate-500">

                Showing {orders.length} recent orders

            </div>

        </section>
    );
}