const foodModel = require('../models/fooditem.model');
const foodPartnerModel = require("../models/foodpartner.model");
const storageService = require('../services/storage.service');
const{v4:uuidv4} = require('uuid');

function parsePrice(value) {
    if (typeof value !== "number" && typeof value !== "string") {
        return null;
    }

    if (typeof value === "string" && !value.trim()) {
        return null;
    }

    const price = Number(value);
    const cents = Math.round(price * 100);
    return Number.isFinite(price) &&
        price > 0 &&
        Math.abs(price * 100 - cents) < 1e-8
        ? price
        : null;
}

async function createFood(req, res) {
    const body = req.body || {};
    const price = parsePrice(body.price);

    if (!req.file) {
        return res.status(400).json({ message: "A food photo is required" });
    }

    if (typeof body.name !== "string" || !body.name.trim()) {
        return res.status(400).json({ message: "Food name is required" });
    }

    if (body.description !== undefined && typeof body.description !== "string") {
        return res.status(400).json({ message: "Food description must be text" });
    }

    if (price === null) {
        return res.status(400).json({ message: "A valid food price is required" });
    }

    if (typeof body.category !== "string" || !body.category.trim()) {
        return res.status(400).json({ message: "Food category is required" });
    }

    try {
        const fileUploadResult = await storageService.uploadFile(req.file.buffer, uuidv4());
        const foodItem = await foodModel.create({
            name: body.name.trim(),
            description: body.description,
            photo: fileUploadResult.url,
            price,
            category: body.category.trim(),
            foodPartner: req.foodPartner._id
        });

        return res.status(201).json({
            message: "Food item created successfully",
            foodItem
        });
    } catch (error) {
        console.error("Create food item error:", error);
        return res.status(500).json({ message: "Unable to create food item" });
    }
}

async function getFoodItems(req, res) {
    try {
        const approvedPartnerIds =
            await foodPartnerModel.find({
                $or: [
                    { status: "approved" },
                    { status: { $exists: false } }
                ]
            }).distinct("_id");

        const visibilityFilter = {
            isHidden: { $ne: true },
            foodPartner: {
                $in: approvedPartnerIds
            }
        };

        const foodItems = await foodModel
            .find(visibilityFilter)
            .populate("foodPartner", "name")
            .sort({ createdAt: -1 });
        return res.status(200).json({
            message: "Food items fetched successfully",
            foodItems
        });
    } catch (error) {
        console.error("Get food items error:", error);
        return res.status(500).json({ message: "Unable to fetch food items" });
    }
}

async function getFoodItem(req, res) {
    try {
        const approvedPartnerIds =
            await foodPartnerModel.find({
                $or: [
                    { status: "approved" },
                    { status: { $exists: false } }
                ]
            }).distinct("_id");

        const foodItem = await foodModel
            .findOne({
                _id: req.params.foodId,
                isHidden: { $ne: true },
                foodPartner: {
                    $in: approvedPartnerIds
                }
            })
            .populate("foodPartner", "name");

        if (!foodItem) {
            return res.status(404).json({
                success: false,
                message: "Food item is currently unavailable"
            });
        }

        return res.status(200).json({ foodItem });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid food item ID" });
        }
        console.error("Get food item error:", error);
        return res.status(500).json({ message: "Unable to fetch food item" });
    }
}

async function getPartnerFoodItems(req, res) {
    try {
        const foodItems = await foodModel
            .find({ foodPartner: req.foodPartner._id })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Food items fetched successfully",
            foodItems
        });
    } catch (error) {
        console.error("Get partner food items error:", error);
        return res.status(500).json({ message: "Unable to fetch your food items" });
    }
}

async function updateFoodItem(req, res) {
    const body = req.body || {};
    const price = body.price === undefined ? undefined : parsePrice(body.price);

    if (body.name !== undefined && (typeof body.name !== "string" || !body.name.trim())) {
        return res.status(400).json({ message: "Food name cannot be empty" });
    }

    if (body.description !== undefined && typeof body.description !== "string") {
        return res.status(400).json({ message: "Food description must be text" });
    }

    if (price === null) {
        return res.status(400).json({ message: "Food price must be greater than zero" });
    }

    if (body.category !== undefined && (typeof body.category !== "string" || !body.category.trim())) {
        return res.status(400).json({ message: "Food category cannot be empty" });
    }

    if (
        body.name === undefined &&
        body.description === undefined &&
        body.price === undefined &&
        body.category === undefined &&
        !req.file
    ) {
        return res.status(400).json({ message: "No food item changes provided" });
    }

    try {
        const foodItem = await foodModel.findOne({
            _id: req.params.foodId,
            foodPartner: req.foodPartner._id
        });

        if (!foodItem) {
            return res.status(404).json({ message: "Food item not found" });
        }

        if (body.name !== undefined) {
            foodItem.name = body.name.trim();
        }
        if (body.description !== undefined) {
            foodItem.description = body.description;
        }
        if (price !== undefined) {
            foodItem.price = price;
        }
        if (body.category !== undefined) {
            foodItem.category = body.category.trim();
        }
        if (req.file) {
            const fileUploadResult = await storageService.uploadFile(req.file.buffer, uuidv4());
            foodItem.photo = fileUploadResult.url;
        }

        await foodItem.save();
        return res.status(200).json({
            message: "Food item updated successfully",
            foodItem
        });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid food item ID" });
        }
        console.error("Update food item error:", error);
        return res.status(500).json({ message: "Unable to update food item" });
    }
}

async function deleteFoodItem(req, res) {
    try {
        const foodItem = await foodModel.findOneAndDelete({
            _id: req.params.foodId,
            foodPartner: req.foodPartner._id
        });

        if (!foodItem) {
            return res.status(404).json({ message: "Food item not found" });
        }

        return res.status(200).json({
            message: "Food item deleted successfully"
        });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid food item ID" });
        }
        console.error("Delete food item error:", error);
        return res.status(500).json({ message: "Unable to delete food item" });
    }
}

module.exports = {
    createFood,
    getFoodItems,
    getFoodItem,
    getPartnerFoodItems,
    updateFoodItem,
    deleteFoodItem
};