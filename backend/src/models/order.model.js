const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
    {
        foodItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "food",
            required: true
        },
        name: {
            type: String,
            required: true
        },
        photo: {
            type: String,
            default: ""
        },
        category: {
            type: String,
            default: ""
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0.01
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            max: 99
        }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
            index: true
        },
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "FoodPartner",
            required: true
        },
        restaurantName: {
            type: String,
            required: true
        },
        items: {
            type: [orderItemSchema],
            required: true,
            validate: (items) => items.length > 0
        },
        deliveryAddress: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },
        grandTotal: {
            type: Number,
            required: true,
            min: 0
        },
        paymentMethod: {
            type: String,
            enum: ["cod", "razorpay"],
            required: true,
            default: "cod"
        },
        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "refund_pending",
                "partially_refunded",
                "refunded"
            ],
            required: true,
            default: "pending"
        },
        razorpayOrderId: {
            type: String,
            default: null
        },
        razorpayPaymentId: {
            type: String,
            default: null
        },
        paymentVerifiedAt: {
            type: Date,
            default: null
        },
        paidAt: {
            type: Date,
            default: null
        },
        refundedAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        codCollectedAt: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ["payment_pending", "payment_failed", "placed", "confirmed", "preparing", "out_for_delivery", "delivered", "rejected", "cancelled"],
            default: "placed"
        },
        statusHistory: [
            {
                status: {
                    type: String,
                    required: true
                },
                previousStatus: {
                    type: String,
                    default: null
                },
                changedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    default: null
                },
                changedByRole: {
                    type: String,
                    enum: ["admin", "partner", "customer", "system"],
                    default: "system"
                },
                note: {
                    type: String,
                    trim: true,
                    maxlength: 300,
                    default: ""
                },
                changedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        statusUpdatedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

orderSchema.index({
    paymentStatus: 1,
    createdAt: -1
});

orderSchema.index({
    paymentMethod: 1,
    createdAt: -1
});

orderSchema.index({
    razorpayPaymentId: 1
});

orderSchema.index({
    createdAt: -1
});

orderSchema.index({
    paymentStatus: 1,
    paidAt: -1
});

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
