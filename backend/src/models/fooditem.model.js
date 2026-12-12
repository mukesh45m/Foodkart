
const mongoose = require("mongoose");

const foodItemSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        photo: {
            type: String,
            required: true
        },

        description: {
            type: String,
            trim: true
        },

        price: {
            type: Number,
            min: 0.01
        },

        category: {
            type: String,
            trim: true
        },

        foodPartner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "FoodPartner",
            required: true
        },

        isHidden: {
            type: Boolean,
            default: false,
            index: true
        },

        hiddenAt: {
            type: Date,
            default: null
        },

        hiddenReason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: null
        },

        moderatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "admin",
            default: null
        }
    },
    {
        timestamps: true
    }
);

const foodModel = mongoose.model("food", foodItemSchema);

module.exports = foodModel;
