const mongoose = require("mongoose");
const cartModel = require("../models/cart.model");
const foodModel = require("../models/fooditem.model");
const foodPartnerModel = require("../models/foodpartner.model");
const { isFoodAvailable } = require("../utils/foodAvailability");

const MAX_QUANTITY = 99;

function emptyCart() {
    return {
        items: [],
        subtotal: 0,
        grandTotal: 0
    };
}

function validPrice(price) {
    const amount = Number(price);
    return Number.isFinite(amount) &&
        amount > 0 &&
        Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
}

async function serializeCart(cart) {
    if (!cart) {
        return emptyCart();
    }

    const foodIds = cart.items.map((item) =>
        String(item.foodItem?._id || item.foodItem)
    );
    await cart.populate({
        path: "items.foodItem",
        select: "name photo description price category foodPartner",
        populate: {
            path: "foodPartner",
            select: "name"
        }
    });

    const items = cart.items.map((cartItem, index) => {
        const food = cartItem.foodItem;
        const available = Boolean(food && food.foodPartner && validPrice(food.price));
        const price = available ? Number(food.price) : null;

        return {
            foodId: food ? food._id : foodIds[index],
            name: food ? food.name : "Unavailable food item",
            photo: food ? food.photo : "",
            category: food ? food.category : "",
            restaurant: food && food.foodPartner
                ? {
                    id: food.foodPartner._id,
                    name: food.foodPartner.name
                }
                : null,
            quantity: cartItem.quantity,
            price,
            lineTotal: available
                ? Math.round((price * cartItem.quantity + Number.EPSILON) * 100) / 100
                : null,
            available
        };
    });
    const rawSubtotal = items.reduce(
        (total, item) => total + (item.available ? item.lineTotal : 0),
        0
    );
    const subtotal = Math.round((rawSubtotal + Number.EPSILON) * 100) / 100;

    return {
        items,
        subtotal,
        grandTotal: subtotal,
        restaurant: items.find((item) => item.restaurant)?.restaurant || null
    };
}

async function getOrCreateCart(customerId) {
    let cart = await cartModel.findOne({ customer: customerId });
    if (!cart) {
        try {
            cart = await cartModel.create({ customer: customerId, items: [] });
        } catch (error) {
            if (error.code !== 11000) {
                throw error;
            }
            cart = await cartModel.findOne({ customer: customerId });
        }
    }
    return cart;
}

function validQuantity(quantity) {
    return Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_QUANTITY;
}

async function getCart(req, res) {
    try {
        const cart = await cartModel.findOne({ customer: req.user._id });
        return res.status(200).json({ cart: await serializeCart(cart) });
    } catch (error) {
        console.error("Get cart error:", error);
        return res.status(500).json({ message: "Unable to load your cart" });
    }
}

async function addItem(req, res) {
    const { foodId, quantity = 1, confirmReplace = false } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(foodId) || !validQuantity(quantity)) {
        return res.status(400).json({ message: "A valid food item and quantity are required" });
    }

    try {
        const food = await foodModel.findById(foodId);
        if (!food) {
            return res.status(404).json({ message: "Food item not found" });
        }
        if (!(await isFoodAvailable(food))) {
            return res.status(409).json({
                success: false,
                code: "FOOD_UNAVAILABLE",
                message: "This food item is currently unavailable"
            });
        }
        if (!food.foodPartner || !validPrice(food.price)) {
            return res.status(400).json({ message: "This food item is not available for ordering" });
        }

        const cart = await getOrCreateCart(req.user._id);
        const existingIds = cart.items.map((item) => item.foodItem);
        const existingFoods = existingIds.length
            ? await foodModel.find({ _id: { $in: existingIds } }).select("foodPartner")
            : [];
        const restaurantIds = new Set(
            existingFoods.map((item) => String(item.foodPartner))
        );
        const targetRestaurantId = String(food.foodPartner);
        const hasDifferentRestaurant = restaurantIds.size > 0 &&
            (restaurantIds.size !== 1 || !restaurantIds.has(targetRestaurantId));

        if (hasDifferentRestaurant && confirmReplace !== true) {
            const existingRestaurantId = existingFoods[0].foodPartner;
            const existingRestaurant = await foodPartnerModel
                .findById(existingRestaurantId)
                .select("name");

            return res.status(409).json({
                code: "CART_RESTAURANT_MISMATCH",
                message: "Your cart contains food from another restaurant.",
                existingRestaurant: existingRestaurant ? existingRestaurant.name : "another restaurant",
                newRestaurant: (await foodPartnerModel.findById(food.foodPartner).select("name"))?.name
            });
        }

        if (hasDifferentRestaurant) {
            cart.items = [];
        }

        const existingItem = cart.items.find(
            (item) => String(item.foodItem) === String(food._id)
        );
        if (existingItem) {
            if (!validQuantity(existingItem.quantity + quantity)) {
                return res.status(400).json({
                    message: `Maximum quantity per food item is ${MAX_QUANTITY}`
                });
            }
            existingItem.quantity += quantity;
        } else {
            cart.items.push({ foodItem: food._id, quantity });
        }

        await cart.save();
        return res.status(200).json({ cart: await serializeCart(cart) });
    } catch (error) {
        console.error("Add cart item error:", error);
        return res.status(500).json({ message: "Unable to add this item to your cart" });
    }
}

async function updateItemQuantity(req, res) {
    const { quantity } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.foodId) || !validQuantity(quantity)) {
        return res.status(400).json({
            message: `Quantity must be a whole number between 1 and ${MAX_QUANTITY}`
        });
    }

    try {
        const [cart, food] = await Promise.all([
            cartModel.findOne({ customer: req.user._id }),
            foodModel.findById(req.params.foodId)
                .select("price foodPartner isHidden")
        ]);
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }
        if (!(await isFoodAvailable(food))) {
            return res.status(409).json({
                success: false,
                code: "FOOD_UNAVAILABLE",
                message: "This food item is currently unavailable"
            });
        }
        if (!validPrice(food.price)) {
            return res.status(400).json({ message: "This food item is not available for ordering" });
        }

        const item = cart.items.find(
            (cartItem) => String(cartItem.foodItem) === req.params.foodId
        );
        if (!item) {
            return res.status(404).json({ message: "Food item is not in your cart" });
        }

        item.quantity = quantity;
        await cart.save();
        return res.status(200).json({ cart: await serializeCart(cart) });
    } catch (error) {
        console.error("Update cart item error:", error);
        return res.status(500).json({ message: "Unable to update cart quantity" });
    }
}

async function removeItem(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.foodId)) {
        return res.status(400).json({ message: "Invalid food item ID" });
    }

    try {
        const cart = await cartModel.findOne({ customer: req.user._id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const itemCount = cart.items.length;
        cart.items = cart.items.filter(
            (item) => String(item.foodItem) !== req.params.foodId
        );
        if (cart.items.length === itemCount) {
            return res.status(404).json({ message: "Food item is not in your cart" });
        }

        await cart.save();
        return res.status(200).json({ cart: await serializeCart(cart) });
    } catch (error) {
        console.error("Remove cart item error:", error);
        return res.status(500).json({ message: "Unable to remove cart item" });
    }
}

async function clearCart(req, res) {
    try {
        const cart = await cartModel.findOne({ customer: req.user._id });
        if (!cart) {
            return res.status(200).json({ cart: emptyCart() });
        }

        cart.items = [];
        await cart.save();
        return res.status(200).json({ cart: await serializeCart(cart) });
    } catch (error) {
        console.error("Clear cart error:", error);
        return res.status(500).json({ message: "Unable to clear your cart" });
    }
}

module.exports = {
    getCart,
    addItem,
    updateItemQuantity,
    removeItem,
    clearCart,
    serializeCart,
    validPrice
};
