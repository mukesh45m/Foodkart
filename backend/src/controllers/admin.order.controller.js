const mongoose = require("mongoose");

const orderModel = require("../models/order.model");

const userModel = require("../models/user.model");

const {
    ORDER_STATUSES,
    ACTIVE_STATUSES,
    getAllowedTransitions,
    isValidTransition
} = require("../services/orderStatus.service");


// ========================================
// HELPER FUNCTIONS
// ========================================

function escapeRegex(value) {

    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

}


function formatOrder(order) {

    return {

        ...order,

        allowedTransitions:
            getAllowedTransitions(order.status)

    };

}


function parseIndianDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const utcDate = new Date(
        `${value}T00:00:00.000Z`
    );

    if (
        Number.isNaN(utcDate.getTime()) ||
        utcDate.toISOString().slice(0, 10) !== value
    ) {
        return null;
    }

    return new Date(
        `${value}T00:00:00+05:30`
    );

}


const ORDER_LIST_FIELDS =
    "_id customer restaurantName grandTotal paymentMethod status createdAt updatedAt";


// ========================================
// GET ALL ORDERS
// ========================================

async function getAllOrders(req, res) {

    try {

        const search = String(
            req.query.search || ""
        ).trim().slice(0, 100);

        const status = String(
            req.query.status || "all"
        );

        const restaurant = String(
            req.query.restaurant || "all"
        );

        const paymentMethod = String(
            req.query.paymentMethod || "all"
        );

        const fromDate = req.query.fromDate;

        const toDate = req.query.toDate;


        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(
                1,
                parseInt(req.query.limit, 10) || 10
            )
        );

        const skip = (page - 1) * limit;

        const filter = {};

        const conditions = [];


        // ========================================
        // SEARCH FILTER
        // ========================================

        if (search) {

            const regex = new RegExp(
                escapeRegex(search),
                "i"
            );

            const customerIds =
                await userModel.find({

                    $or: [
                        { fullName: regex },
                        { email: regex }
                    ]

                }).distinct("_id");


            const searchConditions = [

                {
                    restaurantName: regex
                },

                {
                    customer: {
                        $in: customerIds
                    }
                }

            ];


            if (/^[a-fA-F0-9]{24}$/.test(search)) {

                searchConditions.push({
                    _id: search
                });

            }


            conditions.push({

                $or: searchConditions

            });

        }


        // ========================================
        // STATUS FILTER
        // ========================================

        if (status !== "all") {

            if (!ORDER_STATUSES.includes(status)) {

                return res.status(400).json({

                    success: false,

                    message: "Invalid order status"

                });

            }

            filter.status = status;

        }


        // ========================================
        // RESTAURANT FILTER
        // ========================================

        if (restaurant !== "all") {

            filter.restaurantName = restaurant;

        }


        // ========================================
        // PAYMENT METHOD FILTER
        // ========================================

        if (paymentMethod !== "all") {

            if (
                !["cod", "razorpay"].includes(
                    paymentMethod
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message: "Invalid payment method"

                });

            }

            filter.paymentMethod = paymentMethod;

        }


        // ========================================
        // DATE RANGE FILTER
        // ========================================

        if (fromDate || toDate) {

            filter.createdAt = {};

            if (fromDate) {

                const startDate =
                    parseIndianDate(fromDate);

                if (!startDate) {

                    return res.status(400).json({

                        success: false,

                        message: "Invalid start date"

                    });

                }

                filter.createdAt.$gte = startDate;

            }


            if (toDate) {

                const endDate =
                    parseIndianDate(toDate);

                if (!endDate) {

                    return res.status(400).json({

                        success: false,

                        message: "Invalid end date"

                    });

                }


                const nextDay = new Date(

                    endDate.getTime() +
                    24 * 60 * 60 * 1000

                );

                filter.createdAt.$lt = nextDay;

            }


            if (
                filter.createdAt.$gte &&
                filter.createdAt.$lt &&
                filter.createdAt.$gte >=
                    filter.createdAt.$lt
            ) {

                return res.status(400).json({

                    success: false,

                    message: "Invalid date range"

                });

            }

        }


        if (conditions.length) {

            filter.$and = conditions;

        }


        // ========================================
        // FETCH ORDERS
        // ========================================

        const [orders, totalOrders] =
            await Promise.all([

                orderModel.find(filter)

                    .select(ORDER_LIST_FIELDS)

                    .populate(
                        "customer",
                        "fullName email"
                    )

                    .sort({
                        createdAt: -1,
                        _id: -1
                    })

                    .skip(skip)

                    .limit(limit)

                    .lean(),


                orderModel.countDocuments(filter)

            ]);


        return res.status(200).json({

            success: true,

            message: "Orders fetched successfully",

            orders: orders.map(formatOrder),

            pagination: {

                currentPage: page,

                limit,

                totalOrders,

                totalPages: Math.ceil(
                    totalOrders / limit
                )

            }

        });

    } catch (error) {

        console.error(
            "Get orders error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch orders"

        });

    }

}


// ========================================
// GET ORDER STATISTICS
// ========================================

async function getOrderStats(req, res) {

    try {

        const [

            totalOrders,

            activeOrders,

            deliveredOrders,

            cancelledOrders,

            rejectedOrders,

            paymentPendingOrders,

            paymentFailedOrders,

            deliveredValue

        ] = await Promise.all([

            orderModel.countDocuments(),

            orderModel.countDocuments({

                status: {
                    $in: ACTIVE_STATUSES
                }

            }),

            orderModel.countDocuments({
                status: "delivered"
            }),

            orderModel.countDocuments({
                status: "cancelled"
            }),

            orderModel.countDocuments({
                status: "rejected"
            }),

            orderModel.countDocuments({
                status: "payment_pending"
            }),

            orderModel.countDocuments({
                status: "payment_failed"
            }),

            orderModel.aggregate([

                {
                    $match: {
                        status: "delivered"
                    }
                },

                {
                    $group: {

                        _id: null,

                        total: {
                            $sum: "$grandTotal"
                        }

                    }
                }

            ])

        ]);


        return res.status(200).json({

            success: true,

            stats: {

                totalOrders,

                activeOrders,

                deliveredOrders,

                cancelledOrders,

                rejectedOrders,

                paymentPendingOrders,

                paymentFailedOrders,

                deliveredOrderValue:
                    deliveredValue[0]?.total || 0

            }

        });

    } catch (error) {

        console.error(
            "Order statistics error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch order statistics"

        });

    }

}


// ========================================
// GET FILTER OPTIONS
// ========================================

async function getOrderFilters(req, res) {

    try {

        const restaurants =
            await orderModel.distinct(
                "restaurantName"
            );


        return res.status(200).json({

            success: true,

            restaurants: restaurants
                .filter(
                    value =>
                        typeof value === "string" &&
                        value.trim()
                )
                .sort(),

            statuses: ORDER_STATUSES,

            paymentMethods: [
                "cod",
                "razorpay"
            ]

        });

    } catch (error) {

        console.error(
            "Order filters error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch order filters"

        });

    }

}


// ========================================
// GET SINGLE ORDER DETAILS
// ========================================

async function getOrderDetails(req, res) {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({

                success: false,

                message: "Invalid order ID"

            });

        }


        const order = await orderModel.findById(id)

            .select(
                "_id customer restaurantName items grandTotal subtotal deliveryFee paymentMethod paymentStatus status deliveryAddress statusHistory statusUpdatedAt createdAt updatedAt"
            )

            .populate(
                "customer",
                "fullName email"
            )

            .lean();


        if (!order) {

            return res.status(404).json({

                success: false,

                message: "Order not found"

            });

        }


        return res.status(200).json({

            success: true,

            order: formatOrder(order)

        });

    } catch (error) {

        console.error(
            "Order details error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch order details"

        });

    }

}


// ========================================
// UPDATE ORDER STATUS
// ========================================

async function updateOrderStatus(req, res) {

    try {

        const { id } = req.params;

        const {
            status,
            expectedStatus,
            note
        } = req.body || {};


        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({

                success: false,

                message: "Invalid order ID"

            });

        }


        if (
            !ORDER_STATUSES.includes(status) ||
            !ORDER_STATUSES.includes(expectedStatus)
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid order status"

            });

        }


        if (
            typeof note !== "string" ||
            !note.trim() ||
            note.trim().length > 300
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "A status update note is required"

            });

        }


        const order = await orderModel.findById(id)

            .select(
                "_id status paymentMethod paymentStatus"
            )

            .lean();


        if (!order) {

            return res.status(404).json({

                success: false,

                message: "Order not found"

            });

        }


        if (order.status !== expectedStatus) {

            return res.status(409).json({

                success: false,

                message:
                    "Order status changed. Please refresh."

            });

        }


        if (!isValidTransition(order.status, status)) {

            return res.status(409).json({

                success: false,

                message:
                    `Cannot change order from ${order.status} to ${status}`,

                allowedTransitions:
                    getAllowedTransitions(order.status)

            });

        }


        // Online payment safety check.
        // Verify "paid" against your actual payment schema.

        if (
            order.paymentMethod === "razorpay" &&
            order.paymentStatus !== "paid"
        ) {

            return res.status(409).json({

                success: false,

                message:
                    "Verified online payment is required"

            });

        }


        const now = new Date();


        const updateFilter = {

            _id: id,

            status: expectedStatus,

            paymentMethod: order.paymentMethod

        };


        if (order.paymentMethod === "razorpay") {

            updateFilter.paymentStatus = "paid";

        }


        const updatedOrder =
            await orderModel.findOneAndUpdate(

                updateFilter,

                {

                    $set: {

                        status,

                        statusUpdatedAt: now

                    },

                    $push: {

                        statusHistory: {

                            previousStatus:
                                expectedStatus,

                            status,

                            changedBy: req.admin._id,

                            changedByRole: "admin",

                            note: note.trim(),

                            changedAt: now

                        }

                    }

                },

                {

                    new: true,

                    runValidators: true

                }

            )

            .select(
                "_id status statusHistory statusUpdatedAt"
            )

            .lean();


        if (!updatedOrder) {

            return res.status(409).json({

                success: false,

                message:
                    "Order changed during update. Please refresh."

            });

        }


        return res.status(200).json({

            success: true,

            message: "Order status updated successfully",

            order: formatOrder(updatedOrder)

        });

    } catch (error) {

        console.error(
            "Update order status error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to update order status"

        });

    }

}


// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {

    getAllOrders,

    getOrderStats,

    getOrderFilters,

    getOrderDetails,

    updateOrderStatus

};