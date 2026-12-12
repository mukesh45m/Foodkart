const mongoose = require("mongoose");

const orderModel = require("../models/order.model");

const userModel = require("../models/user.model");

const refundModel = require("../models/refund.model");

const {
    toPaise,
    fetchVerifiedPayment
} = require("../services/payment.service");


const PAYMENT_STATUSES = [
    "pending",
    "paid",
    "failed",
    "refund_pending",
    "partially_refunded",
    "refunded"
];


const PAYMENT_FIELDS =
    "_id customer restaurantName grandTotal " +
    "paymentMethod paymentStatus status " +
    "razorpayOrderId razorpayPaymentId " +
    "paidAt paymentVerifiedAt refundedAmount " +
    "codCollectedAt createdAt";


// ESCAPE SEARCH TEXT

function escapeRegex(value) {

    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

}


// VALIDATE ORDER ID

function validId(id) {

    return /^[a-fA-F0-9]{24}$/.test(id);

}


// FORMAT PAYMENT RESPONSE

function formatPayment(order) {

    return {

        ...order,

        paymentStatus:
            order.paymentStatus || "unverified"

    };

}


// PARSE DATE IN INDIAN TIMEZONE

function parseDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new Error("Invalid date");
    }

    const utc = new Date(
        `${value}T00:00:00.000Z`
    );

    if (
        Number.isNaN(utc.getTime()) ||
        utc.toISOString().slice(0, 10) !== value
    ) {
        throw new Error("Invalid date");
    }

    return new Date(
        `${value}T00:00:00+05:30`
    );

}


// ========================================
// GET ALL PAYMENTS
// ========================================

async function getPayments(req, res) {

    try {

        const search = String(
            req.query.search || ""
        ).trim().slice(0, 100);

        const paymentMethod = String(
            req.query.paymentMethod || "all"
        );

        const paymentStatus = String(
            req.query.paymentStatus || "all"
        );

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


        // SEARCH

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
                    customer: {
                        $in: customerIds
                    }
                },

                { restaurantName: regex },

                { razorpayOrderId: regex },

                { razorpayPaymentId: regex }

            ];

            if (validId(search)) {

                searchConditions.push({
                    _id: search
                });

            }

            conditions.push({
                $or: searchConditions
            });

        }


        // PAYMENT METHOD FILTER

        if (paymentMethod !== "all") {

            if (
                !["cod", "razorpay"]
                    .includes(paymentMethod)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment method"
                });
            }

            filter.paymentMethod = paymentMethod;

        }


        // PAYMENT STATUS FILTER

        if (paymentStatus === "unverified") {

            filter.paymentStatus = null;

        } else if (paymentStatus !== "all") {

            if (
                !PAYMENT_STATUSES.includes(
                    paymentStatus
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment status"
                });
            }

            filter.paymentStatus = paymentStatus;

        }


        // DATE FILTER

        const { fromDate, toDate } = req.query;

        if (fromDate || toDate) {

            try {

                filter.createdAt = {};

                if (fromDate) {

                    filter.createdAt.$gte =
                        parseDate(fromDate);

                }

                if (toDate) {

                    const end = parseDate(toDate);

                    filter.createdAt.$lt = new Date(
                        end.getTime() + 86400000
                    );

                }

                if (
                    filter.createdAt.$gte &&
                    filter.createdAt.$lt &&
                    filter.createdAt.$gte >=
                        filter.createdAt.$lt
                ) {
                    throw new Error(
                        "Invalid date range"
                    );
                }

            } catch (error) {

                return res.status(400).json({
                    success: false,
                    message: error.message
                });

            }

        }


        if (conditions.length) {

            filter.$and = conditions;

        }


        // FETCH PAYMENTS

        const [payments, totalPayments] =
            await Promise.all([

                orderModel.find(filter)

                    .select(PAYMENT_FIELDS)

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

            payments: payments.map(formatPayment),

            pagination: {

                currentPage: page,

                limit,

                totalPayments,

                totalPages: Math.ceil(
                    totalPayments / limit
                )

            }

        });

    } catch (error) {

        console.error(
            "Get payments error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch payments"

        });

    }

}


// ========================================
// GET PAYMENT STATISTICS
// ========================================

async function getPaymentStats(req, res) {

    try {

        const [

            totalPayments,

            codPayments,

            onlinePayments,

            pendingPayments,

            failedPayments,

            unverifiedPayments,

            collectionData,

            refundData,

            pendingRefunds

        ] = await Promise.all([

            orderModel.countDocuments(),

            orderModel.countDocuments({
                paymentMethod: "cod"
            }),

            orderModel.countDocuments({
                paymentMethod: "razorpay"
            }),

            orderModel.countDocuments({
                paymentStatus: "pending"
            }),

            orderModel.countDocuments({
                paymentStatus: "failed"
            }),

            orderModel.countDocuments({
                paymentStatus: null
            }),

            orderModel.aggregate([

                {
                    $match: {

                        paymentStatus: {
                            $in: [
                                "paid",
                                "refund_pending",
                                "partially_refunded",
                                "refunded"
                            ]
                        },

                        paidAt: {
                            $type: "date"
                        }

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

            ]),

            orderModel.aggregate([

                {
                    $group: {

                        _id: null,

                        total: {
                            $sum: "$refundedAmount"
                        }

                    }
                }

            ]),

            refundModel.countDocuments({
                status: {
                    $in: ["requested", "processing"]
                }
            })

        ]);


        const grossCollected =
            collectionData[0]?.total || 0;

        const refundedAmount =
            refundData[0]?.total || 0;


        return res.status(200).json({

            success: true,

            stats: {

                totalPayments,

                codPayments,

                onlinePayments,

                pendingPayments,

                failedPayments,

                unverifiedPayments,

                grossCollected,

                refundedAmount,

                pendingRefunds

            }

        });

    } catch (error) {

        console.error(
            "Payment statistics error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch payment statistics"

        });

    }

}


// ========================================
// GET SINGLE PAYMENT DETAILS
// ========================================

async function getPaymentDetails(req, res) {

    try {

        const { id } = req.params;

        if (!validId(id)) {

            return res.status(400).json({

                success: false,

                message: "Invalid order ID"

            });

        }


        const order = await orderModel.findById(id)

            .select(PAYMENT_FIELDS)

            .populate(
                "customer",
                "fullName email"
            )

            .lean();


        if (!order) {

            return res.status(404).json({

                success: false,

                message: "Payment record not found"

            });

        }


        const refunds = await refundModel.find({
            order: id
        })

            .select(
                "amountPaise reason status " +
                "razorpayRefundId createdAt processedAt"
            )

            .sort({
                createdAt: -1
            })

            .lean();


        return res.status(200).json({

            success: true,

            payment: formatPayment(order),

            refunds

        });

    } catch (error) {

        console.error(
            "Payment details error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to fetch payment details"

        });

    }

}


// ========================================
// VERIFY PAYMENT WITH GATEWAY
// ========================================

async function verifyPayment(req, res) {

    try {

        const { id } = req.params;

        if (!validId(id)) {

            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });

        }

        const order = await orderModel.findById(id)
            .lean();

        if (!order) {

            return res.status(404).json({
                success: false,
                message: "Order not found"
            });

        }

        if (order.paymentMethod !== "razorpay") {

            return res.status(400).json({

                success: false,

                message:
                    "Gateway verification is only for Razorpay"

            });

        }


        const payment =
            await fetchVerifiedPayment(order);


        // Verification is read-only.
        // Do not bypass existing checkout logic.

        return res.status(200).json({

            success: true,

            message: "Gateway payment information verified",

            gateway: {

                paymentId: payment.id,

                orderId: payment.order_id,

                status: payment.status,

                captured: payment.captured,

                amount: payment.amount / 100,

                refundedAmount:
                    (payment.amount_refunded || 0) / 100,

                currency: payment.currency

            }

        });

    } catch (error) {

        console.error(
            "Payment verification error:",
            error.message
        );

        return res.status(502).json({

            success: false,

            message:
                "Unable to verify payment with Razorpay"

        });

    }

}


// ========================================
// REQUEST REFUND
// ========================================

async function requestRefund(req, res) {

    try {

        const { id } = req.params;

        const { amount, reason } = req.body || {};

        if (!validId(id)) {

            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });

        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            Math.abs(
                amount * 100 -
                Math.round(amount * 100)
            ) > 0.000001 ||

            typeof reason !== "string" ||
            !reason.trim() ||
            reason.trim().length > 300
        ) {

            return res.status(400).json({

                success: false,

                message: "Valid amount and reason are required"

            });

        }


        const order = await orderModel.findById(id)
            .lean();

        if (!order) {

            return res.status(404).json({
                success: false,
                message: "Order not found"
            });

        }


        if (
            order.paymentMethod !== "razorpay" ||

            !["paid", "partially_refunded"]
                .includes(order.paymentStatus) ||

            !["cancelled", "rejected"]
                .includes(order.status)
        ) {

            return res.status(409).json({

                success: false,

                message:
                    "Order is not eligible for this refund workflow"

            });

        }


        const payment =
            await fetchVerifiedPayment(order);

        if (
            payment.status !== "captured" ||
            payment.captured !== true
        ) {

            return res.status(409).json({

                success: false,

                message:
                    "Only captured payments can be refunded"

            });

        }


        const amountPaise = toPaise(amount);

        const availableAmount =
            payment.amount -
            (payment.amount_refunded || 0);


        if (amountPaise > availableAmount) {

            return res.status(400).json({

                success: false,

                message:
                    "Refund exceeds the available payment amount"

            });

        }


        await refundModel.init();

        const refund = await refundModel.create({

            order: order._id,

            paymentId: payment.id,

            amountPaise,

            reason: reason.trim(),

            status: "requested",

            requestedBy: req.admin._id

        });


        return res.status(201).json({

            success: true,

            message:
                "Refund request created for review",

            refund: {

                id: refund._id,

                amount: refund.amountPaise / 100,

                status: refund.status

            }

        });

    } catch (error) {

        if (error.code === 11000) {

            return res.status(409).json({

                success: false,

                message:
                    "An active refund request already exists"

            });

        }

        console.error(
            "Refund request error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Failed to create refund request"

        });

    }

}


module.exports = {

    getPayments,

    getPaymentStats,

    getPaymentDetails,

    verifyPayment,

    requestRefund

};