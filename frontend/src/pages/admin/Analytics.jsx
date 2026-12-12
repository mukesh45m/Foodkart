
import {
    useEffect,
    useState
} from "react";

import {

    IndianRupee,

    ShoppingBag,

    Users,

    PackageCheck,

    TrendingUp,

    Wallet,

    RefreshCw,

    Download,

    CalendarDays,

    BarChart3,

    AlertCircle,

    LoaderCircle

} from "lucide-react";

import {

    ResponsiveContainer,

    AreaChart,

    Area,

    BarChart,

    Bar,

    LineChart,

    Line,

    PieChart,

    Pie,

    Cell,

    XAxis,

    YAxis,

    CartesianGrid,

    Tooltip,

    Legend

} from "recharts";

import adminApi from "../../services/adminApi";

import AnalyticsCard from
    "../../components/admin/AnalyticsCard";


// ========================================
// CONSTANTS
// ========================================

const COLORS = [

    "#dc2626",

    "#2563eb",

    "#16a34a",

    "#f59e0b",

    "#9333ea",

    "#64748b",

    "#0891b2"

];

const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-4 py-3 text-sm outline-none " +
    "focus:border-red-500 focus:ring-2 focus:ring-red-100";


// ========================================
// HELPER FUNCTIONS
// ========================================

function formatCurrency(value) {

    if (value == null) return "—";

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        maximumFractionDigits: 2

    }).format(value);

}


function formatDate(value) {

    if (!value) return "";

    return new Date(
        `${value}T00:00:00+05:30`
    ).toLocaleDateString("en-IN", {

        day: "numeric",

        month: "short",

        timeZone: "Asia/Kolkata"

    });

}


function getIndianDate(date) {

    return new Intl.DateTimeFormat("en-CA", {

        timeZone: "Asia/Kolkata",

        year: "numeric",

        month: "2-digit",

        day: "2-digit"

    }).format(date);

}


function getDefaultFilters() {

    const today = new Date();

    const start = new Date(
        today.getTime() - 29 * 86400000
    );

    return {

        fromDate: getIndianDate(start),

        toDate: getIndianDate(today),

        interval: "day"

    };

}


function formatLabel(value) {

    return String(value || "unknown")

        .replaceAll("_", " ")

        .replace(/\b\w/g, char => char.toUpperCase());

}


// ========================================
// REUSABLE CHART CARD
// ========================================

function ChartCard({

    title,

    description,

    children

}) {

    return (

        <section className="min-w-0 rounded-2xl
                            border border-slate-200
                            bg-white p-5 shadow-sm">

            <h2 className="text-lg font-semibold
                           text-slate-900">

                {title}

            </h2>

            {description && (

                <p className="mt-1 text-sm
                              text-slate-500">

                    {description}

                </p>

            )}

            <div className="mt-6">

                {children}

            </div>

        </section>

    );

}


// ========================================
// EMPTY CHART
// ========================================

function EmptyChart() {

    return (

        <div className="flex h-[280px]
                        flex-col items-center
                        justify-center text-center">

            <BarChart3
                size={42}
                className="text-slate-300"
            />

            <p className="mt-3 text-sm
                          font-medium text-slate-500">

                No data available

            </p>

            <p className="mt-1 text-xs
                          text-slate-400">

                Try selecting another date range.

            </p>

        </div>

    );

}


// ========================================
// LOADING SKELETON
// ========================================

function AnalyticsSkeleton() {

    return (

        <div className="space-y-6">

            <div className="grid gap-4
                            sm:grid-cols-2
                            xl:grid-cols-3">

                {Array.from(
                    { length: 6 },
                    (_, index) => (

                        <div
                            key={index}
                            className="h-32 animate-pulse
                                       rounded-2xl
                                       bg-slate-200"
                        />

                    )
                )}

            </div>

            <div className="grid gap-5
                            xl:grid-cols-2">

                {Array.from(
                    { length: 4 },
                    (_, index) => (

                        <div
                            key={index}
                            className="h-80 animate-pulse
                                       rounded-2xl
                                       bg-slate-200"
                        />

                    )
                )}

            </div>

        </div>

    );

}


// ========================================
// MAIN ANALYTICS COMPONENT
// ========================================

export default function Analytics() {

    const [filters, setFilters] =
        useState(getDefaultFilters);

    const [appliedFilters, setAppliedFilters] =
        useState(getDefaultFilters);

    const [analytics, setAnalytics] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [filterError, setFilterError] =
        useState("");

    const [exportError, setExportError] =
        useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [exporting, setExporting] =
        useState(false);

    const [reportType, setReportType] =
        useState("sales");


// ========================================
// FETCH ANALYTICS
// ========================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchAnalytics() {

            try {

                setLoading(true);

                setError("");

                const response = await adminApi.get(

                    "/admin/analytics",

                    {

                        params: appliedFilters,

                        signal: controller.signal

                    }

                );

                if (!controller.signal.aborted) {

                    setAnalytics(response.data);

                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setAnalytics(null);

                    setError(

                        error.response?.data?.message ||

                        "Unable to fetch analytics"

                    );

                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }

        fetchAnalytics();

        return () => controller.abort();

    }, [appliedFilters, refreshKey]);


// ========================================
// APPLY DATE FILTERS
// ========================================

    function applyFilters(event) {

        event.preventDefault();

        setFilterError("");

        if (

            !filters.fromDate ||

            !filters.toDate ||

            filters.fromDate > filters.toDate

        ) {

            setFilterError(
                "Please select a valid date range"
            );

            return;

        }

        const days = (

            new Date(filters.toDate) -

            new Date(filters.fromDate)

        ) / 86400000 + 1;

        if (days > 366) {

            setFilterError(
                "Date range cannot exceed 366 days"
            );

            return;

        }

        setAppliedFilters({ ...filters });

    }


// ========================================
// QUICK DATE FILTERS
// ========================================

    function selectDateRange(days) {

        const today = new Date();

        const start = new Date(

            today.getTime() -
            (days - 1) * 86400000

        );

        const nextFilters = {

            ...filters,

            fromDate: getIndianDate(start),

            toDate: getIndianDate(today)

        };

        setFilterError("");

        setFilters(nextFilters);

        setAppliedFilters(nextFilters);

    }


// ========================================
// CHANGE GROUPING INTERVAL
// ========================================

    function changeInterval(interval) {

        setFilters(previous => ({

            ...previous,

            interval

        }));

        setAppliedFilters(previous => ({

            ...previous,

            interval

        }));

    }


// ========================================
// EXPORT CSV REPORT
// ========================================

    async function handleExport() {

        if (exporting || loading || !analytics) return;

        try {

            setExporting(true);

            setExportError("");

            const response = await adminApi.get(

                "/admin/analytics/export",

                {

                    params: {

                        ...appliedFilters,

                        report: reportType

                    },

                    responseType: "blob"

                }

            );

            const blob = new Blob(

                [response.data],

                {
                    type: "text/csv;charset=utf-8"
                }

            );

            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =

                `tastetown-${reportType}-` +

                `${appliedFilters.fromDate}-` +

                `${appliedFilters.toDate}.csv`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {

                window.URL.revokeObjectURL(url);

            }, 1000);

        } catch (error) {

            setExportError(
                "Unable to download report. Please try again."
            );

        } finally {

            setExporting(false);

        }

    }


// ========================================
// ANALYTICS DATA
// ========================================

    const summary = analytics?.summary || {};

    const sales = analytics?.sales || [];

    const customerGrowth =
        analytics?.customerGrowth || [];

    const topFoods =
        analytics?.topFoods || [];

    const restaurants =
        analytics?.restaurants || [];

    const paymentDistribution =

        (analytics?.paymentDistribution || [])

            .map(item => ({

                ...item,

                name: item.method === "cod"

                    ? "Cash on Delivery"

                    : formatLabel(item.method)

            }));

    const orderDistribution =

        (analytics?.orderDistribution || [])

            .map(item => ({

                ...item,

                name: formatLabel(item.status)

            }));


// ========================================
// PAGE UI
// ========================================

    return (

        <div className="min-w-0 space-y-6">


            {/* PAGE HEADER */}

            <div className="flex flex-col gap-4
                            lg:flex-row
                            lg:items-center
                            lg:justify-between">

                <div>

                    <p className="text-sm font-medium
                                  text-red-600">

                        Business Intelligence

                    </p>

                    <h1 className="mt-1 text-2xl
                                   font-bold
                                   text-slate-900
                                   md:text-3xl">

                        Analytics & Reports

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-500">

                        Monitor sales, customers and
                        restaurant performance.

                    </p>

                </div>

                <button
                    type="button"
                    disabled={loading || exporting}
                    onClick={() =>
                        setRefreshKey(previous => previous + 1)
                    }
                    className="flex items-center
                               justify-center gap-2
                               rounded-xl border
                               border-slate-200
                               bg-white px-5 py-3
                               text-sm font-semibold
                               hover:bg-slate-50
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


            {/* DATE FILTERS */}

            <section className="rounded-2xl border
                                border-slate-200
                                bg-white p-5 shadow-sm">

                <div className="flex items-center gap-2">

                    <CalendarDays
                        size={20}
                        className="text-red-600"
                    />

                    <h2 className="font-semibold">

                        Report Period

                    </h2>

                </div>

                <div className="mt-4 flex flex-wrap gap-2">

                    {[
                        [7, "Last 7 Days"],
                        [30, "Last 30 Days"],
                        [90, "Last 90 Days"]
                    ].map(([days, label]) => (

                        <button
                            key={days}
                            type="button"
                            onClick={() =>
                                selectDateRange(days)
                            }
                            className="rounded-lg border
                                       border-slate-200
                                       px-3 py-2 text-xs
                                       font-medium
                                       hover:border-red-300
                                       hover:bg-red-50
                                       hover:text-red-600"
                        >

                            {label}

                        </button>

                    ))}

                </div>

                <form
                    onSubmit={applyFilters}
                    className="mt-5 grid items-end
                               gap-4 sm:grid-cols-2
                               xl:grid-cols-3"
                >

                    <div>

                        <label
                            htmlFor="analytics-from"
                            className="mb-2 block
                                       text-sm text-slate-600"
                        >

                            From Date

                        </label>

                        <input
                            id="analytics-from"
                            type="date"
                            required
                            value={filters.fromDate}
                            max={filters.toDate}
                            onChange={event =>

                                setFilters(previous => ({

                                    ...previous,

                                    fromDate: event.target.value

                                }))

                            }
                            className={inputClass}
                        />

                    </div>

                    <div>

                        <label
                            htmlFor="analytics-to"
                            className="mb-2 block
                                       text-sm text-slate-600"
                        >

                            To Date

                        </label>

                        <input
                            id="analytics-to"
                            type="date"
                            required
                            value={filters.toDate}
                            min={filters.fromDate}
                            onChange={event =>

                                setFilters(previous => ({

                                    ...previous,

                                    toDate: event.target.value

                                }))

                            }
                            className={inputClass}
                        />

                    </div>

                    <button
                        type="submit"
                        className="rounded-xl bg-red-600
                                   px-5 py-3 text-sm
                                   font-semibold text-white
                                   hover:bg-red-700"
                    >

                        Apply Filters

                    </button>

                </form>

                <div className="mt-5 flex flex-wrap
                                items-center gap-2">

                    <span className="mr-2 text-sm
                                     text-slate-500">

                        Group By:

                    </span>

                    {[
                        ["day", "Daily"],
                        ["week", "Weekly"],
                        ["month", "Monthly"]
                    ].map(([value, label]) => (

                        <button
                            key={value}
                            type="button"
                            onClick={() =>
                                changeInterval(value)
                            }
                            className={`rounded-lg px-4
                                py-2 text-sm font-medium
                                ${
                                    appliedFilters.interval === value

                                        ? "bg-red-600 text-white"

                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                        >

                            {label}

                        </button>

                    ))}

                </div>

                <p className="mt-4 text-xs
                              text-slate-500">

                    Reporting period:
                    {" "}{appliedFilters.fromDate}
                    {" to "}{appliedFilters.toDate}
                    {" · IST"}

                </p>

                {filterError && (

                    <p role="alert"
                       className="mt-3 text-sm text-red-600">

                        {filterError}

                    </p>

                )}

            </section>


            {/* EXPORT REPORT */}

            <section className="flex flex-col
                                gap-4 rounded-2xl
                                border border-slate-200
                                bg-white p-5
                                sm:flex-row
                                sm:items-center
                                sm:justify-between">

                <div>

                    <h2 className="font-semibold">

                        Export Reports

                    </h2>

                    <p className="mt-1 text-xs
                                  text-slate-500">

                        Download the selected report as CSV.

                    </p>

                </div>

                <div className="flex flex-col
                                gap-3 sm:flex-row">

                    <select
                        aria-label="Report type"
                        value={reportType}
                        onChange={event =>
                            setReportType(event.target.value)
                        }
                        className={inputClass}
                    >

                        <option value="sales">
                            Sales Report
                        </option>

                        <option value="customers">
                            Customer Growth
                        </option>

                        <option value="foods">
                            Top Selling Foods
                        </option>

                        <option value="restaurants">
                            Restaurant Performance
                        </option>

                        <option value="payments">
                            Payment Distribution
                        </option>

                        <option value="orders">
                            Order Status Report
                        </option>

                    </select>

                    <button
                        type="button"
                        disabled={
                            exporting || loading || !analytics
                        }
                        onClick={handleExport}
                        className="flex shrink-0
                                   items-center
                                   justify-center gap-2
                                   rounded-xl bg-red-600
                                   px-5 py-3 text-sm
                                   font-semibold text-white
                                   hover:bg-red-700
                                   disabled:opacity-50"
                    >

                        {exporting

                            ? <LoaderCircle
                                size={18}
                                className="animate-spin"
                              />

                            : <Download size={18} />

                        }

                        {exporting
                            ? "Exporting..."
                            : "Export CSV"}

                    </button>

                </div>

            </section>

            {exportError && (

                <p role="alert"
                   className="rounded-xl bg-red-50
                              p-4 text-sm text-red-700">

                    {exportError}

                </p>

            )}


            {/* LOADING AND ERROR HANDLING */}

            {loading ? (

                <AnalyticsSkeleton />

            ) : error ? (

                <div role="alert"
                     className="rounded-2xl
                                border border-red-200
                                bg-red-50 p-8 text-center">

                    <AlertCircle
                        size={40}
                        className="mx-auto text-red-500"
                    />

                    <h2 className="mt-4 font-semibold
                                   text-red-700">

                        Unable to load analytics

                    </h2>

                    <p className="mt-2 text-sm
                                  text-red-600">

                        {error}

                    </p>

                    <button
                        onClick={() =>
                            setRefreshKey(previous => previous + 1)
                        }
                        className="mt-4 rounded-lg
                                   bg-red-600 px-5 py-2
                                   text-sm text-white"
                    >

                        Try Again

                    </button>

                </div>

            ) : analytics && (

                <>


                    {/* STATISTICS CARDS */}

                    <div className="grid gap-4
                                    sm:grid-cols-2
                                    xl:grid-cols-3">

                        <AnalyticsCard
                            title="Delivered Order Value"
                            value={formatCurrency(
                                summary.totalRevenue
                            )}
                            icon={IndianRupee}
                            color="bg-green-50 text-green-600"
                            description="Delivered orders in selected order period"
                        />

                        <AnalyticsCard
                            title="Total Orders"
                            value={summary.totalOrders}
                            icon={ShoppingBag}
                            color="bg-blue-50 text-blue-600"
                            description="Includes all order statuses"
                        />

                        <AnalyticsCard
                            title="New Customers"
                            value={summary.newCustomers}
                            icon={Users}
                            color="bg-purple-50 text-purple-600"
                            description="Registrations during selected period"
                        />

                        <AnalyticsCard
                            title="Delivered Orders"
                            value={summary.deliveredOrders}
                            icon={PackageCheck}
                            color="bg-emerald-50 text-emerald-600"
                            description={
                                `Delivery rate: ${summary.deliveryRate}%`
                            }
                        />

                        <AnalyticsCard
                            title="Average Delivered Order"
                            value={formatCurrency(
                                summary.averageOrderValue
                            )}
                            icon={TrendingUp}
                            color="bg-orange-50 text-orange-600"
                            description="Average value per delivered order"
                        />

                        <AnalyticsCard
                            title="Recorded Gross Collections"
                            value={formatCurrency(
                                summary.grossCollected
                            )}
                            icon={Wallet}
                            color="bg-red-50 text-red-600"
                            description={
                                summary.grossCollected == null

                                    ? "No confirmed payment records in period"

                                    : "Based on recorded payment dates, before refunds"
                            }
                        />

                    </div>


                    {/* REVENUE AREA CHART */}

                    <ChartCard
                        title="Sales & Revenue Trend"
                        description="Delivered order value grouped by order creation date"
                    >

                        {sales.length ? (

                            <ResponsiveContainer
                                width="100%"
                                height={320}
                            >

                                <AreaChart data={sales}>

                                    <defs>

                                        <linearGradient
                                            id="revenueGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >

                                            <stop
                                                offset="5%"
                                                stopColor="#dc2626"
                                                stopOpacity={0.3}
                                            />

                                            <stop
                                                offset="95%"
                                                stopColor="#dc2626"
                                                stopOpacity={0}
                                            />

                                        </linearGradient>

                                    </defs>

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="#e2e8f0"
                                    />

                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={formatDate}
                                        tick={{ fontSize: 12 }}
                                    />

                                    <YAxis
                                        tickFormatter={value =>
                                            `₹${value}`
                                        }
                                        tick={{ fontSize: 12 }}
                                        width={85}
                                    />

                                    <Tooltip
                                        labelFormatter={formatDate}
                                        formatter={value => [
                                            formatCurrency(value),
                                            "Delivered Order Value"
                                        ]}
                                    />

                                    <Area
                                        type="monotone"
                                        dataKey="revenue"
                                        stroke="#dc2626"
                                        strokeWidth={3}
                                        fill="url(#revenueGradient)"
                                        dot={{ r: 3 }}
                                    />

                                </AreaChart>

                            </ResponsiveContainer>

                        ) : <EmptyChart />}

                    </ChartCard>


                    <div className="grid min-w-0
                                    gap-6 xl:grid-cols-2">


                        {/* ORDER SALES CHART */}

                        <ChartCard
                            title="Order Analytics"
                            description="Total and delivered orders by period"
                        >

                            {sales.length ? (

                                <ResponsiveContainer
                                    width="100%"
                                    height={300}
                                >

                                    <BarChart data={sales}>

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                        />

                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={formatDate}
                                            tick={{ fontSize: 11 }}
                                        />

                                        <YAxis
                                            allowDecimals={false}
                                        />

                                        <Tooltip
                                            labelFormatter={formatDate}
                                        />

                                        <Legend />

                                        <Bar
                                            dataKey="orders"
                                            name="Total Orders"
                                            fill="#dc2626"
                                            radius={[5, 5, 0, 0]}
                                        />

                                        <Bar
                                            dataKey="deliveredOrders"
                                            name="Delivered Orders"
                                            fill="#16a34a"
                                            radius={[5, 5, 0, 0]}
                                        />

                                    </BarChart>

                                </ResponsiveContainer>

                            ) : <EmptyChart />}

                        </ChartCard>


                        {/* CUSTOMER GROWTH */}

                        <ChartCard
                            title="Customer Growth"
                            description="New customer registrations"
                        >

                            {customerGrowth.length ? (

                                <ResponsiveContainer
                                    width="100%"
                                    height={300}
                                >

                                    <LineChart
                                        data={customerGrowth}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                        />

                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={formatDate}
                                            tick={{ fontSize: 11 }}
                                        />

                                        <YAxis
                                            allowDecimals={false}
                                        />

                                        <Tooltip
                                            labelFormatter={formatDate}
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="customers"
                                            name="New Customers"
                                            stroke="#2563eb"
                                            strokeWidth={3}
                                            dot={{ r: 4 }}
                                            activeDot={{ r: 6 }}
                                        />

                                    </LineChart>

                                </ResponsiveContainer>

                            ) : <EmptyChart />}

                        </ChartCard>


                        {/* PAYMENT DISTRIBUTION */}

                        <ChartCard
                            title="Payment Distribution"
                            description="Order count by payment method, not successful payments"
                        >

                            {paymentDistribution.length ? (

                                <ResponsiveContainer
                                    width="100%"
                                    height={300}
                                >

                                    <PieChart>

                                        <Pie
                                            data={paymentDistribution}
                                            dataKey="count"
                                            nameKey="name"
                                            cx="50%"
                                            cy="45%"
                                            innerRadius={55}
                                            outerRadius={90}
                                            paddingAngle={4}
                                        >

                                            {paymentDistribution.map(
                                                (item, index) => (

                                                    <Cell
                                                        key={item.method}
                                                        fill={
                                                            COLORS[
                                                                index %
                                                                COLORS.length
                                                            ]
                                                        }
                                                    />

                                                )
                                            )}

                                        </Pie>

                                        <Tooltip />

                                        <Legend />

                                    </PieChart>

                                </ResponsiveContainer>

                            ) : <EmptyChart />}

                        </ChartCard>


                        {/* ORDER STATUS CHART */}

                        <ChartCard
                            title="Order Status Distribution"
                            description="Current status of orders created in selected period"
                        >

                            {orderDistribution.length ? (

                                <ResponsiveContainer
                                    width="100%"
                                    height={300}
                                >

                                    <BarChart
                                        data={orderDistribution}
                                        layout="vertical"
                                        margin={{ left: 10 }}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            horizontal={false}
                                        />

                                        <XAxis
                                            type="number"
                                            allowDecimals={false}
                                        />

                                        <YAxis
                                            type="category"
                                            dataKey="name"
                                            width={115}
                                            tick={{ fontSize: 11 }}
                                        />

                                        <Tooltip />

                                        <Bar
                                            dataKey="count"
                                            name="Orders"
                                            radius={[0, 6, 6, 0]}
                                        >

                                            {orderDistribution.map(
                                                (item, index) => (

                                                    <Cell
                                                        key={item.status}
                                                        fill={
                                                            COLORS[
                                                                index %
                                                                COLORS.length
                                                            ]
                                                        }
                                                    />

                                                )
                                            )}

                                        </Bar>

                                    </BarChart>

                                </ResponsiveContainer>

                            ) : <EmptyChart />}

                        </ChartCard>

                    </div>


                    {/* TOP SELLING FOODS */}

                    <ChartCard
                        title="Top Selling Foods"
                        description="Top 10 foods by delivered quantity"
                    >

                        {topFoods.length ? (

                            <>

                                <ResponsiveContainer
                                    width="100%"
                                    height={Math.max(
                                        280,
                                        topFoods.length * 42
                                    )}
                                >

                                    <BarChart
                                        data={topFoods}
                                        layout="vertical"
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            horizontal={false}
                                        />

                                        <XAxis
                                            type="number"
                                            allowDecimals={false}
                                        />

                                        <YAxis
                                            type="category"
                                            dataKey="name"
                                            width={120}
                                            tick={{ fontSize: 11 }}
                                        />

                                        <Tooltip />

                                        <Bar
                                            dataKey="quantitySold"
                                            name="Quantity Sold"
                                            fill="#dc2626"
                                            radius={[0, 6, 6, 0]}
                                        />

                                    </BarChart>

                                </ResponsiveContainer>

                                <div className="mt-5
                                                overflow-x-auto">

                                    <table className="w-full
                                                      min-w-[480px]
                                                      text-left text-sm">

                                        <thead className="bg-slate-50
                                                          text-slate-500">

                                            <tr>

                                                <th className="p-3">
                                                    Rank
                                                </th>

                                                <th className="p-3">
                                                    Food Name
                                                </th>

                                                <th className="p-3">
                                                    Quantity Sold
                                                </th>

                                                <th className="p-3">
                                                    Item Sales
                                                </th>

                                            </tr>

                                        </thead>

                                        <tbody className="divide-y">

                                            {topFoods.map(
                                                (food, index) => (

                                                    <tr key={food.foodId}>

                                                        <td className="p-3
                                                                       font-semibold
                                                                       text-red-600">

                                                            #{index + 1}

                                                        </td>

                                                        <td className="p-3
                                                                       font-medium">

                                                            {food.name}

                                                        </td>

                                                        <td className="p-3">

                                                            {food.quantitySold}

                                                        </td>

                                                        <td className="p-3
                                                                       font-semibold">

                                                            {formatCurrency(
                                                                food.sales
                                                            )}

                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            </>

                        ) : <EmptyChart />}

                    </ChartCard>


                    {/* RESTAURANT PERFORMANCE */}

                    <ChartCard
                        title="Restaurant Performance"
                        description="Restaurant name-based order and sales analysis"
                    >

                        {restaurants.length ? (

                            <div className="overflow-x-auto">

                                <table className="w-full
                                                  min-w-[750px]
                                                  text-left text-sm">

                                    <thead className="bg-slate-50
                                                      text-xs uppercase
                                                      text-slate-500">

                                        <tr>

                                            {[
                                                "Restaurant",
                                                "Total Orders",
                                                "Delivered",
                                                "Delivered Value",
                                                "Delivery Rate"
                                            ].map(heading => (

                                                <th
                                                    key={heading}
                                                    className="p-4"
                                                >

                                                    {heading}

                                                </th>

                                            ))}

                                        </tr>

                                    </thead>

                                    <tbody className="divide-y
                                                      divide-slate-100">

                                        {restaurants.map(item => (

                                            <tr
                                                key={
                                                    item.restaurantId ||
                                                    item.restaurantName
                                                }
                                                className="hover:bg-slate-50"
                                            >

                                                <td className="p-4
                                                               font-semibold">

                                                    {item.restaurantName}

                                                </td>

                                                <td className="p-4">

                                                    {item.totalOrders}

                                                </td>

                                                <td className="p-4">

                                                    {item.deliveredOrders}

                                                </td>

                                                <td className="p-4
                                                               font-semibold
                                                               text-green-700">

                                                    {formatCurrency(
                                                        item.revenue
                                                    )}

                                                </td>

                                                <td className="p-4">

                                                    <div className="flex
                                                                    items-center
                                                                    gap-3">

                                                        <div className="h-2
                                                                        w-24
                                                                        overflow-hidden
                                                                        rounded-full
                                                                        bg-slate-100">

                                                            <div
                                                                className="h-full
                                                                           rounded-full
                                                                           bg-red-500"
                                                                style={{
                                                                    width:
                                                                        `${item.deliveryRate}%`
                                                                }}
                                                            />

                                                        </div>

                                                        <span className="text-xs">

                                                            {item.deliveryRate}%

                                                        </span>

                                                    </div>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        ) : <EmptyChart />}

                    </ChartCard>


                    <p className="pb-4 text-center
                                  text-xs text-slate-500">

                        FoodKart Analytics · All dates in IST.
                        Sales charts represent delivered order
                        value, not net profit.

                    </p>

                </>

            )}

        </div>

    );

}
