
const orderModel = require("../models/order.model");
const userModel = require("../models/user.model");

const TIMEZONE = "Asia/Kolkata";

const ALLOWED_INTERVALS = [
    "day",
    "week",
    "month"
];


// ========================================
// VALIDATE DATE
// ========================================

function parseDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new Error("Invalid date format");
    }

    const utcDate = new Date(
        `${value}T00:00:00.000Z`
    );

    if (
        Number.isNaN(utcDate.getTime()) ||
        utcDate.toISOString().slice(0, 10) !== value
    ) {
        throw new Error("Invalid date");
    }

    return new Date(
        `${value}T00:00:00+05:30`
    );

}


// ========================================
// GET INDIAN DATE
// ========================================

function getIndianDate(date) {

    return new Intl.DateTimeFormat("en-CA", {

        timeZone: TIMEZONE,

        year: "numeric",

        month: "2-digit",

        day: "2-digit"

    }).format(date);

}


// ========================================
// DATE RANGE FILTER
// ========================================

function getDateRange(query = {}) {

    const today = new Date();

    const previousDate = new Date(
        today.getTime() - 29 * 86400000
    );

    const fromDate =
        query.fromDate || getIndianDate(previousDate);

    const toDate =
        query.toDate || getIndianDate(today);

    const interval = query.interval || "day";

    if (!ALLOWED_INTERVALS.includes(interval)) {

        throw new Error("Invalid analytics interval");

    }

    const start = parseDate(fromDate);

    const end = new Date(
        parseDate(toDate).getTime() + 86400000
    );

    if (start >= end) {

        throw new Error("Invalid date range");

    }

    if (
        end.getTime() - start.getTime() >
        366 * 86400000
    ) {

        throw new Error(
            "Date range cannot exceed 366 days"
        );

    }

    return {

        fromDate,

        toDate,

        interval,

        start,

        end

    };

}


// ========================================
// DATE GROUPING EXPRESSION
// ========================================

function getDateGroup(interval, field = "$createdAt") {

    return {

        $dateTrunc: {

            date: field,

            unit: interval,

            timezone: TIMEZONE,

            ...(interval === "week"
                ? { startOfWeek: "monday" }
                : {})

        }

    };

}


function getPeriodLabels(range) {

    const [year, month, day] =
        range.fromDate.split("-").map(Number);

    const [endYear, endMonth, endDay] =
        range.toDate.split("-").map(Number);

    const cursor = new Date(
        Date.UTC(year, month - 1, day)
    );

    const lastDate = new Date(
        Date.UTC(endYear, endMonth - 1, endDay)
    );

    if (range.interval === "week") {

        cursor.setUTCDate(
            cursor.getUTCDate() -
            (cursor.getUTCDay() + 6) % 7
        );

    } else if (range.interval === "month") {

        cursor.setUTCDate(1);

    }

    const labels = [];

    while (cursor <= lastDate) {

        labels.push(
            cursor.toISOString().slice(0, 10)
        );

        if (range.interval === "day") {

            cursor.setUTCDate(cursor.getUTCDate() + 1);

        } else if (range.interval === "week") {

            cursor.setUTCDate(cursor.getUTCDate() + 7);

        } else {

            cursor.setUTCMonth(cursor.getUTCMonth() + 1);

        }

    }

    return labels;

}


function fillMissingPeriods(entries, range, zeroValues) {

    const entriesByDate = new Map(
        entries.map(entry => [entry.date, entry])
    );

    return getPeriodLabels(range).map(date => ({

        date,

        ...zeroValues,

        ...(entriesByDate.get(date) || {})

    }));

}


// ========================================
// DELIVERED ORDER VALUE
// ========================================

const deliveredValue = {

    $cond: [

        { $eq: ["$status", "delivered"] },

        { $ifNull: ["$grandTotal", 0] },

        0

    ]

};


// ========================================
// DELIVERED ORDER COUNT
// ========================================

const deliveredCount = {

    $cond: [

        { $eq: ["$status", "delivered"] },

        1,

        0

    ]

};


// ========================================
// MAIN ANALYTICS FUNCTION
// ========================================

async function getAnalyticsData(range) {

    const {
        start,
        end,
        interval
    } = range;

    const dateFilter = {

        createdAt: {

            $gte: start,

            $lt: end

        }

    };


    const [

        orderAnalytics,

        customerGrowth,

        paymentCollections,

        newCustomers

    ] = await Promise.all([


        // ====================================
        // ORDER ANALYTICS
        // ====================================

        orderModel.aggregate([

            {
                $match: dateFilter
            },

            {
                $facet: {


                    // SUMMARY CARDS

                    summary: [

                        {
                            $group: {

                                _id: null,

                                totalOrders: {
                                    $sum: 1
                                },

                                deliveredOrders: {
                                    $sum: deliveredCount
                                },

                                deliveredOrderValue: {
                                    $sum: deliveredValue
                                },

                                cancelledOrders: {

                                    $sum: {

                                        $cond: [

                                            {
                                                $eq: [
                                                    "$status",
                                                    "cancelled"
                                                ]
                                            },

                                            1,

                                            0

                                        ]

                                    }

                                }

                            }

                        }

                    ],


                    // DAILY, WEEKLY, MONTHLY SALES

                    sales: [

                        {
                            $group: {

                                _id: getDateGroup(interval),

                                orders: {
                                    $sum: 1
                                },

                                deliveredOrders: {
                                    $sum: deliveredCount
                                },

                                revenue: {
                                    $sum: deliveredValue
                                }

                            }

                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        },

                        {
                            $project: {

                                _id: 0,

                                date: {

                                    $dateToString: {

                                        format: "%Y-%m-%d",

                                        date: "$_id",

                                        timezone: TIMEZONE

                                    }

                                },

                                orders: 1,

                                deliveredOrders: 1,

                                revenue: 1

                            }

                        }

                    ],


                    // TOP SELLING FOODS

                    topFoods: [

                        {
                            $match: {
                                status: "delivered"
                            }
                        },

                        {
                            $unwind: "$items"
                        },

                        {
                            $match: {

                                "items.foodItem": {
                                    $exists: true,
                                    $ne: null
                                },

                                "items.quantity": {
                                    $type: "number",
                                    $gt: 0
                                },

                                "items.unitPrice": {
                                    $type: "number",
                                    $gte: 0
                                }

                            }
                        },

                        {
                            $group: {

                                _id: "$items.foodItem",

                                name: {
                                    $first: "$items.name"
                                },

                                quantitySold: {
                                    $sum: "$items.quantity"
                                },

                                sales: {

                                    $sum: {

                                        $multiply: [

                                            "$items.unitPrice",

                                            "$items.quantity"

                                        ]

                                    }

                                }

                            }

                        },

                        {
                            $sort: {
                                quantitySold: -1,
                                _id: 1
                            }
                        },

                        {
                            $limit: 10
                        },

                        {
                            $project: {

                                _id: 0,

                                foodId: "$_id",

                                name: {
                                    $ifNull: [
                                        "$name",
                                        "Unknown Food"
                                    ]
                                },

                                quantitySold: 1,

                                sales: 1

                            }

                        }

                    ],


                    // RESTAURANT PERFORMANCE

                    restaurants: [

                        {
                            $group: {

                                _id: "$restaurant",

                                restaurantName: {
                                    $first: {
                                        $ifNull: [
                                            "$restaurantName",
                                            "Unknown Restaurant"
                                        ]
                                    }
                                },

                                totalOrders: {
                                    $sum: 1
                                },

                                deliveredOrders: {
                                    $sum: deliveredCount
                                },

                                revenue: {
                                    $sum: deliveredValue
                                }

                            }

                        },

                        {
                            $sort: {
                                revenue: -1,
                                restaurantName: 1,
                                _id: 1
                            }
                        },

                        {
                            $project: {

                                _id: 0,

                                restaurantId: "$_id",

                                restaurantName: 1,

                                totalOrders: 1,

                                deliveredOrders: 1,

                                revenue: 1,

                                deliveryRate: {

                                    $round: [

                                        {

                                            $multiply: [

                                                {

                                                    $divide: [

                                                        "$deliveredOrders",

                                                        "$totalOrders"

                                                    ]

                                                },

                                                100

                                            ]

                                        },

                                        2

                                    ]

                                }

                            }

                        }

                    ],


                    // PAYMENT METHOD DISTRIBUTION

                    paymentDistribution: [

                        {
                            $group: {

                                _id: {
                                    $ifNull: [
                                        "$paymentMethod",
                                        "unknown"
                                    ]
                                },

                                count: {
                                    $sum: 1
                                },

                                deliveredValue: {
                                    $sum: deliveredValue
                                }

                            }

                        },

                        {
                            $project: {

                                _id: 0,

                                method: "$_id",

                                count: 1,

                                deliveredValue: 1

                            }

                        },

                        {
                            $sort: {
                                count: -1
                            }
                        }

                    ],


                    // ORDER STATUS DISTRIBUTION

                    orderDistribution: [

                        {
                            $group: {

                                _id: "$status",

                                count: {
                                    $sum: 1
                                }

                            }

                        },

                        {
                            $project: {

                                _id: 0,

                                status: {
                                    $ifNull: [
                                        "$_id",
                                        "unknown"
                                    ]
                                },

                                count: 1

                            }

                        },

                        {
                            $sort: {
                                count: -1
                            }
                        }

                    ]

                }

            }

        ]),


        // ====================================
        // CUSTOMER GROWTH
        // ====================================

        userModel.aggregate([

            {
                $match: dateFilter
            },

            {
                $group: {

                    _id: getDateGroup(interval),

                    customers: {
                        $sum: 1
                    }

                }

            },

            {
                $sort: {
                    _id: 1
                }
            },

            {
                $project: {

                    _id: 0,

                    date: {

                        $dateToString: {

                            format: "%Y-%m-%d",

                            date: "$_id",

                            timezone: TIMEZONE

                        }

                    },

                    customers: 1

                }

            }

        ]),


        // ====================================
        // RECORDED PAYMENT COLLECTIONS
        // ====================================

        orderModel.aggregate([

            {
                $match: {

                    paidAt: {

                        $gte: start,

                        $lt: end

                    },

                    paymentStatus: {

                        $in: [

                            "paid",

                            "refund_pending",

                            "partially_refunded",

                            "refunded"

                        ]

                    }

                }

            },

            {
                $group: {

                    _id: null,

                    grossCollected: {
                        $sum: "$grandTotal"
                    },

                    paidOrders: {
                        $sum: 1
                    }

                }

            }

        ]),


        // NEW CUSTOMER COUNT

        userModel.countDocuments(dateFilter)

    ]);


    // ====================================
    // PREPARE FINAL RESPONSE
    // ====================================

    const data = orderAnalytics[0] || {};

    const summary = data.summary?.[0] || {};

    const totalOrders = summary.totalOrders || 0;

    const deliveredOrders =
        summary.deliveredOrders || 0;

    const revenue =
        summary.deliveredOrderValue || 0;

    const collections = paymentCollections[0];


    return {

        filters: {

            fromDate: range.fromDate,

            toDate: range.toDate,

            interval

        },

        summary: {

            totalOrders,

            deliveredOrders,

            cancelledOrders:
                summary.cancelledOrders || 0,

            totalRevenue: revenue,

            newCustomers,

            grossCollected:
                collections?.grossCollected ?? null,

            paidOrders:
                collections?.paidOrders ?? 0,

            averageOrderValue:

                deliveredOrders > 0

                    ? Number(
                        (revenue / deliveredOrders)
                            .toFixed(2)
                    )

                    : 0,

            deliveryRate:

                totalOrders > 0

                    ? Number(
                        (
                            deliveredOrders /
                            totalOrders * 100
                        ).toFixed(2)
                    )

                    : 0

        },

        sales: fillMissingPeriods(
            data.sales || [],
            range,
            {
                orders: 0,
                deliveredOrders: 0,
                revenue: 0
            }
        ),

        customerGrowth: fillMissingPeriods(
            customerGrowth,
            range,
            {
                customers: 0
            }
        ),

        topFoods: data.topFoods || [],

        restaurants: data.restaurants || [],

        paymentDistribution:
            data.paymentDistribution || [],

        orderDistribution:
            data.orderDistribution || []

    };

}


module.exports = {

    getDateRange,

    getAnalyticsData

};
