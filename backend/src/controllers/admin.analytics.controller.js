const {
    getDateRange,
    getAnalyticsData
} = require("../services/analytics.service");

const REPORT_SECTIONS = {
    sales: "sales",
    customers: "customerGrowth",
    foods: "topFoods",
    restaurants: "restaurants",
    payments: "paymentDistribution",
    orders: "orderDistribution"
};


function getAnalyticsRange(req, res) {

    try {

        return getDateRange(req.query);

    } catch (error) {

        res.status(400).json({

            success: false,

            message: error.message

        });

        return null;

    }

}


function escapeCsvCell(value) {

    let cell = value === null || value === undefined
        ? ""
        : String(value);

    if (
        typeof value === "string" &&
        /^[\u0000-\u0020]*[=+\-@]/.test(cell)
    ) {
        cell = `'${cell}`;
    }

    return `"${cell.replace(/"/g, '""')}"`;

}


function formatAnalyticsCsv(analytics, report) {

    const rows = [
        [
            "section",
            "period",
            "label",
            "value",
            "secondaryValue",
            "tertiaryValue",
            "rate"
        ]
    ];

    const selectedSection = REPORT_SECTIONS[report];
    const includeSection = section =>
        !selectedSection || selectedSection === section;

    if (!selectedSection) {

        for (const [label, value] of Object.entries(analytics.summary)) {

            rows.push([
                "summary",
                "",
                label,
                value,
                "",
                "",
                ""
            ]);

        }

    }

    if (includeSection("sales")) {

        for (const item of analytics.sales) {

            rows.push([
                "sales",
                item.date,
                "revenue",
                item.revenue,
                item.orders,
                item.deliveredOrders,
                ""
            ]);

        }

    }

    if (includeSection("customerGrowth")) {

        for (const item of analytics.customerGrowth) {

            rows.push([
                "customerGrowth",
                item.date,
                "customers",
                item.customers,
                "",
                "",
                ""
            ]);

        }

    }

    if (includeSection("topFoods")) {

        for (const item of analytics.topFoods) {

            rows.push([
                "topFoods",
                "",
                item.name,
                item.sales,
                item.quantitySold,
                item.foodId,
                ""
            ]);

        }

    }

    if (includeSection("restaurants")) {

        for (const item of analytics.restaurants) {

            rows.push([
                "restaurants",
                "",
                item.restaurantName,
                item.revenue,
                item.totalOrders,
                item.deliveredOrders,
                item.deliveryRate
            ]);

        }

    }

    if (includeSection("paymentDistribution")) {

        for (const item of analytics.paymentDistribution) {

            rows.push([
                "paymentDistribution",
                "",
                item.method,
                item.deliveredValue,
                item.count,
                "",
                ""
            ]);

        }

    }

    if (includeSection("orderDistribution")) {

        for (const item of analytics.orderDistribution) {

            rows.push([
                "orderDistribution",
                "",
                item.status,
                item.count,
                "",
                "",
                ""
            ]);

        }

    }

    return rows
        .map(row => row.map(escapeCsvCell).join(","))
        .join("\r\n");

}


async function getAnalytics(req, res) {

    const range = getAnalyticsRange(req, res);

    if (!range) {
        return;
    }

    try {

        const analytics = await getAnalyticsData(range);

        return res.status(200).json({

            success: true,

            ...analytics

        });

    } catch (error) {

        console.error(
            "Admin analytics error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch analytics"

        });

    }

}


async function exportAnalytics(req, res) {

    const range = getAnalyticsRange(req, res);

    if (!range) {
        return;
    }

    const report = req.query.report;

    if (
        report !== undefined &&
        (
            typeof report !== "string" ||
            !Object.prototype.hasOwnProperty.call(
                REPORT_SECTIONS,
                report
            )
        )
    ) {
        return res.status(400).json({

            success: false,

            message: "Invalid analytics report type"

        });
    }

    try {

        const analytics = await getAnalyticsData(range);
        const csv = formatAnalyticsCsv(analytics, report);
        const filename =
            `analytics-${report || "all"}-${range.fromDate}-to-${range.toDate}.csv`;

        res.set(
            "Content-Type",
            "text/csv; charset=utf-8"
        );

        res.set(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        return res.status(200).send(csv);

    } catch (error) {

        console.error(
            "Admin analytics export error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to export analytics"

        });

    }

}


module.exports = {
    getAnalytics,
    exportAnalytics
};