
const mongoose = require("mongoose");

const foodPartnerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: ["pending", "approved", "suspended"],
            default: "approved",
            index: true,
        },

        approvedAt: {
            type: Date,
            default: null,
        },

        suspendedAt: {
            type: Date,
            default: null,
        },

        statusUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "admin",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const FoodPartner =
    mongoose.models.FoodPartner ||
    mongoose.model("FoodPartner", foodPartnerSchema);

module.exports = FoodPartner;
