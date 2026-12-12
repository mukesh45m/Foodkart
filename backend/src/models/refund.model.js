const mongoose = require("mongoose");

const refundSchema = new mongoose.Schema({

    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "order",
        required: true
    },

    paymentId: {
        type: String,
        required: true
    },

    amountPaise: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isSafeInteger
    },

    reason: {
        type: String,
        required: true,
        trim: true,
        maxlength: 300
    },

    status: {
        type: String,
        enum: [
            "requested",
            "processing",
            "processed",
            "failed",
            "rejected"
        ],
        default: "requested"
    },

    razorpayRefundId: {
        type: String,
        default: null
    },

    requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        required: true
    },

    processedAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});

refundSchema.index({
    order: 1
}, {
    unique: true,
    partialFilterExpression: {
        status: {
            $in: ["requested", "processing"]
        }
    }
});

const refundModel = mongoose.model(
    "refund",
    refundSchema
);

module.exports = refundModel;