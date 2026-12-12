import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell
} from "recharts";

import {
    ChartNoAxesCombined,
    ChartPie
} from "lucide-react";

// Status colors
const STATUS_COLORS = {
    pending: "#f59e0b",
    placed: "#dc2626",
    confirmed: "#2563eb",
    accepted: "#6366f1",
    preparing: "#f97316",
    ready: "#8b5cf6",
    out_for_delivery: "#0891b2",
    delivered: "#16a34a",
    cancelled: "#64748b",
    rejected: "#991b1b",
    payment_pending: "#eab308",
    payment_failed: "#ef4444"
};

// Format status labels
function formatStatus(status) {

    return String(status || "unknown")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) =>
            char.toUpperCase()
        );
}

export default function OrderChart({
    data = []
}) {

    // Prepare data for charts
    const chartData = data.map((item) => ({

        status: item.status,

        name: formatStatus(item.status),

        count: Number(item.count) || 0,

        color:
            STATUS_COLORS[item.status] ||
            "#94a3b8"

    }));

    // Calculate total orders
    const totalOrders = chartData.reduce(
        (total, item) => total + item.count,
        0
    );

    // Handle empty data
    if (totalOrders === 0) {

        return (

            <div className="rounded-2xl border
                            border-slate-200 bg-white
                            p-10 text-center shadow-sm">

                <ChartNoAxesCombined
                    className="mx-auto h-12 w-12
                               text-slate-300"
                />

                <h3 className="mt-4 font-semibold
                               text-slate-700">

                    No order data available

                </h3>

                <p className="mt-2 text-sm
                              text-slate-400">

                    Order analytics will appear
                    when orders are placed.

                </p>

            </div>
        );
    }

    return (

        <div className="grid min-w-0 grid-cols-1
                        gap-6 xl:grid-cols-5">

            {/* Bar Chart Card */}

            <section className="min-w-0 rounded-2xl
                                border border-slate-200
                                bg-white p-5 shadow-sm
                                sm:p-6 xl:col-span-3">

                <div className="mb-6 flex
                                items-center gap-3">

                    <div className="rounded-xl
                                    bg-red-50 p-3
                                    text-red-600">

                        <ChartNoAxesCombined
                            className="h-5 w-5"
                        />

                    </div>

                    <div>

                        <h3 className="text-lg font-bold
                                       text-slate-900">

                            Order Status Analytics

                        </h3>

                        <p className="text-xs
                                      text-slate-500">

                            Compare orders by status

                        </p>

                    </div>

                </div>

                <div className="h-[320px] w-full">

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >

                        <BarChart
                            data={chartData}
                            margin={{
                                top: 10,
                                right: 10,
                                left: -15,
                                bottom: 65
                            }}
                        >

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#e2e8f0"
                            />

                            <XAxis
                                dataKey="name"
                                tick={{
                                    fontSize: 11,
                                    fill: "#64748b"
                                }}
                                axisLine={false}
                                tickLine={false}
                                interval={0}
                                angle={-30}
                                textAnchor="end"
                            />

                            <YAxis
                                allowDecimals={false}
                                axisLine={false}
                                tickLine={false}
                                tick={{
                                    fontSize: 12,
                                    fill: "#64748b"
                                }}
                            />

                            <Tooltip
                                cursor={{
                                    fill: "#f8fafc"
                                }}
                                contentStyle={{
                                    borderRadius: "12px",
                                    border: "1px solid #e2e8f0"
                                }}
                                formatter={(value) => [
                                    value,
                                    "Orders"
                                ]}
                            />

                            <Bar
                                dataKey="count"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={55}
                            >

                                {chartData.map(
                                    (item, index) => (

                                        <Cell
                                            key={index}
                                            fill={item.color}
                                        />

                                    )
                                )}

                            </Bar>

                        </BarChart>

                    </ResponsiveContainer>

                </div>

            </section>

            {/* Donut Chart Card */}

            <section className="min-w-0 rounded-2xl
                                border border-slate-200
                                bg-white p-5 shadow-sm
                                sm:p-6 xl:col-span-2">

                <div className="mb-5 flex
                                items-center gap-3">

                    <div className="rounded-xl
                                    bg-purple-50 p-3
                                    text-purple-600">

                        <ChartPie className="h-5 w-5" />

                    </div>

                    <div>

                        <h3 className="text-lg font-bold
                                       text-slate-900">

                            Order Distribution

                        </h3>

                        <p className="text-xs
                                      text-slate-500">

                            Percentage by order status

                        </p>

                    </div>

                </div>

                {/* Donut Chart */}

                <div className="relative h-[240px]">

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >

                        <PieChart>

                            <Pie
                                data={chartData}
                                dataKey="count"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius="55%"
                                outerRadius="85%"
                                paddingAngle={3}
                                stroke="none"
                            >

                                {chartData.map(
                                    (item, index) => (

                                        <Cell
                                            key={index}
                                            fill={item.color}
                                        />

                                    )
                                )}

                            </Pie>

                            <Tooltip
                                formatter={(value) => [
                                    value,
                                    "Orders"
                                ]}
                            />

                        </PieChart>

                    </ResponsiveContainer>

                    {/* Donut Center Label */}

                    <div className="pointer-events-none
                                    absolute inset-0
                                    flex flex-col
                                    items-center
                                    justify-center">

                        <span className="text-3xl
                                         font-bold
                                         text-slate-900">

                            {totalOrders}

                        </span>

                        <span className="text-xs
                                         text-slate-500">

                            Total Orders

                        </span>

                    </div>

                </div>

                {/* Custom Chart Legend */}

                <div className="mt-4 space-y-3">

                    {chartData.map((item, index) => (

                        <div
                            key={index}
                            className="flex items-center
                                       justify-between
                                       gap-3 text-sm"
                        >

                            <div className="flex min-w-0
                                            items-center gap-2">

                                <span
                                    className="h-3 w-3
                                               shrink-0
                                               rounded-full"
                                    style={{
                                        backgroundColor:
                                            item.color
                                    }}
                                />

                                <span className="text-slate-600">

                                    {item.name}

                                </span>

                            </div>

                            <span className="shrink-0
                                             font-semibold
                                             text-slate-900">

                                {item.count}

                                <span className="ml-2
                                                 text-xs
                                                 font-normal
                                                 text-slate-400">

                                    (
                                    {(
                                        item.count /
                                        totalOrders *
                                        100
                                    ).toFixed(1)}
                                    %)

                                </span>

                            </span>

                        </div>

                    ))}

                </div>

            </section>

        </div>
    );
}