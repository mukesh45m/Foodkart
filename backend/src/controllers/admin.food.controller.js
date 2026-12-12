const mongoose = require("mongoose");

const foodModel = require("../models/fooditem.model");
const foodPartnerModel = require("../models/foodpartner.model");

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeFood(food) {
    return {
        ...food,
        isHidden: food.isHidden === true
    };
}

const FOOD_FIELDS =
    "_id name description price category photo foodPartner isHidden hiddenAt hiddenReason createdAt updatedAt";

async function getAllFoods(req, res) {
    try {
        const search = String(
            req.query.search || ""
        ).trim().slice(0, 100);

        const category = String(
            req.query.category || "all"
        );

        const restaurant = String(
            req.query.restaurant || "all"
        );

        const status = String(req.query.status || "all");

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

        const filter = {};
        const skip = (page - 1) * limit;

        if (!["all", "visible", "hidden"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food status"
            });
        }

        if (search) {
            const regex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { name: regex },
                { description: regex }
            ];
        }

        if (category !== "all") {
            filter.category = category;
        }

        if (restaurant !== "all") {
            if (!mongoose.isValidObjectId(restaurant)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid restaurant ID"
                });
            }

            filter.foodPartner = restaurant;
        }

        if (status === "visible") {
            filter.isHidden = { $ne: true };
        } else if (status === "hidden") {
            filter.isHidden = true;
        }

        const [
            foods,
            filteredCount,
            totalFoods,
            visibleFoods,
            hiddenFoods,
            categories
        ] = await Promise.all([
            foodModel.find(filter)
                .select(FOOD_FIELDS)
                .populate("foodPartner", "name email status")
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            foodModel.countDocuments(filter),
            foodModel.countDocuments(),
            foodModel.countDocuments({
                isHidden: { $ne: true }
            }),
            foodModel.countDocuments({ isHidden: true }),
            foodModel.distinct("category")
        ]);

        return res.status(200).json({
            success: true,
            message: "Food items fetched successfully",
            foods: foods.map(normalizeFood),
            stats: {
                totalFoods,
                visibleFoods,
                hiddenFoods,
                totalCategories: categories.filter(
                    (value) =>
                        typeof value === "string" &&
                        value.trim()
                ).length
            },
            pagination: {
                currentPage: page,
                limit,
                totalFoods: filteredCount,
                totalPages: Math.ceil(filteredCount / limit)
            }
        });
    } catch (error) {
        console.error(
            "Get foods error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch food items"
        });
    }
}

async function getFoodFilters(req, res) {
    try {
        const [categories, restaurants] = await Promise.all([
            foodModel.distinct("category"),
            foodPartnerModel.find()
                .select("_id name status")
                .sort({ name: 1 })
                .lean()
        ]);

        return res.status(200).json({
            success: true,
            categories: categories
                .filter(
                    (value) =>
                        typeof value === "string" &&
                        value.trim()
                )
                .sort(),
            restaurants
        });
    } catch (error) {
        console.error(
            "Food filters error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch food filters"
        });
    }
}

async function getFoodDetails(req, res) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food ID"
            });
        }

        const food = await foodModel.findById(id)
            .select(FOOD_FIELDS)
            .populate("foodPartner", "name email status")
            .lean();

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Food item not found"
            });
        }

        return res.status(200).json({
            success: true,
            food: normalizeFood(food)
        });
    } catch (error) {
        console.error(
            "Food details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch food details"
        });
    }
}

async function updateFoodVisibility(req, res) {
    try {
        const { id } = req.params;
        const { action, reason } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food ID"
            });
        }

        if (!["hide", "restore"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food action"
            });
        }

        if (
            action === "hide" &&
            (
                typeof reason !== "string" ||
                !reason.trim() ||
                reason.trim().length > 300
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "A valid hiding reason is required (maximum 300 characters)"
            });
        }

        const food = await foodModel.findById(id)
            .select("_id isHidden")
            .lean();

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Food item not found"
            });
        }

        const shouldHide = action === "hide";
        const currentlyHidden = food.isHidden === true;

        if (currentlyHidden === shouldHide) {
            return res.status(409).json({
                success: false,
                message: shouldHide
                    ? "Food item is already hidden"
                    : "Food item is already visible"
            });
        }

        const updatedFood = await foodModel.findOneAndUpdate(
            {
                _id: id,
                isHidden: shouldHide
                    ? { $ne: true }
                    : true
            },
            {
                $set: {
                    isHidden: shouldHide,
                    hiddenAt: shouldHide ? new Date() : null,
                    hiddenReason: shouldHide
                        ? reason.trim()
                        : null,
                    moderatedBy: req.admin._id
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select(FOOD_FIELDS);

        if (!updatedFood) {
            return res.status(409).json({
                success: false,
                message:
                    "Food status changed. Please refresh."
            });
        }

        return res.status(200).json({
            success: true,
            message: shouldHide
                ? "Food item hidden successfully"
                : "Food item restored successfully",
            food: updatedFood
        });
    } catch (error) {
        console.error(
            "Food visibility error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update food visibility"
        });
    }
}

module.exports = {
    getAllFoods,
    getFoodFilters,
    getFoodDetails,
    updateFoodVisibility
};
