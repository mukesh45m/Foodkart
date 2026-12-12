const cartModel = require("../models/cart.model");
const orderModel = require("../models/order.model");
const { validPrice } = require("./cart.controller");
const mongoose = require("mongoose");
const crypto = require("crypto");
const paymentService = require("../services/payment.service");
const { isFoodAvailable } = require("../utils/foodAvailability");

function paymentMatchesOrder(payment, order) {
    return Boolean(payment) &&
        payment.order_id === order.razorpayOrderId &&
        payment.amount === Math.round(order.grandTotal * 100) &&
        payment.currency === "INR";
}

const allowedTransitions = {
    placed: ["confirmed", "rejected"],
    confirmed: ["preparing"],
    preparing: ["out_for_delivery"],
    out_for_delivery: ["delivered"]
};

async function clearCustomerCart(customerId) {
    const cart = await cartModel.findOne({ customer: customerId });
    if (cart) {
        cart.items = [];
        await cart.save();
    }
}

async function createOrder(req, res) {
    const body = req.body || {};
    const deliveryAddress = typeof body.deliveryAddress === "string"
        ? body.deliveryAddress.trim()
        : "";
    const paymentMethod = body.paymentMethod;

    if (!deliveryAddress || deliveryAddress.length > 500) {
        return res.status(400).json({
            message: "A delivery address between 1 and 500 characters is required"
        });
    }
    if (!["cod", "razorpay"].includes(paymentMethod)) {
        return res.status(400).json({ message: "Choose cash on delivery or Razorpay" });
    }

    try {
        const cart = await cartModel.findOne({ customer: req.user._id }).populate({
            path: "items.foodItem",
            select: "name photo category price foodPartner isHidden",
            populate: {
                path: "foodPartner",
                select: "name"
            }
        });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: "Your cart is empty" });
        }

        const foods = cart.items.map((cartItem) => cartItem.foodItem);

        if (foods.some((food) => !food)) {
            return res.status(409).json({
                success: false,
                code: "FOOD_UNAVAILABLE",
                message:
                    "One or more food items are unavailable. Please update your cart."
            });
        }

        for (const food of foods) {
            if (!(await isFoodAvailable(food))) {
                return res.status(409).json({
                    success: false,
                    code: "FOOD_UNAVAILABLE",
                    message:
                        "One or more food items are unavailable. Please update your cart."
                });
            }
        }

        const firstFood = cart.items[0].foodItem;
        if (!firstFood || !firstFood.foodPartner || !firstFood.foodPartner.name) {
            return res.status(400).json({
                message: "Your cart contains unavailable food items. Remove them before checkout."
            });
        }

        const restaurantId = String(firstFood.foodPartner._id);
        let subtotal = 0;
        const items = [];

        for (const cartItem of cart.items) {
            const food = cartItem.foodItem;
            if (!food || !food.foodPartner || !validPrice(food.price)) {
                return res.status(400).json({
                    message: "Your cart contains unavailable or unpriced food items"
                });
            }
            if (String(food.foodPartner._id) !== restaurantId) {
                return res.status(400).json({
                    message: "A cart can only contain food from one restaurant"
                });
            }

            const unitPrice = Number(food.price);
            subtotal += unitPrice * cartItem.quantity;
            items.push({
                foodItem: food._id,
                name: food.name,
                photo: food.photo,
                category: food.category || "",
                unitPrice,
                quantity: cartItem.quantity
            });
        }

        subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
        let razorpayOrder;
        let razorpayKeyId;
        if (paymentMethod === "razorpay") {
            const receipt = `food-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
            try {
                const paymentOrder = await paymentService.createPaymentOrder(subtotal, receipt);
                razorpayOrder = paymentOrder.razorpayOrder;
                razorpayKeyId = paymentOrder.keyId;
            } catch (error) {
                if (error.code === "RAZORPAY_CONFIG_MISSING") {
                    return res.status(503).json({
                        message: "Online payment is not configured. Choose cash on delivery or contact support."
                    });
                }
                console.error("Create Razorpay order error:", error);
                return res.status(502).json({ message: "Unable to start online payment" });
            }
        }

        const order = await orderModel.create({
            customer: req.user._id,
            restaurant: firstFood.foodPartner._id,
            restaurantName: firstFood.foodPartner.name,
            items,
            deliveryAddress,
            subtotal,
            grandTotal: subtotal,
            paymentMethod,
            paymentStatus: "pending",
            status: paymentMethod === "cod" ? "placed" : "payment_pending",
            razorpayOrderId: razorpayOrder?.id
        });

        if (paymentMethod === "cod") {
            await clearCustomerCart(req.user._id);
        }

        return res.status(201).json({
            message: paymentMethod === "cod"
                ? "Order placed successfully"
                : "Payment order created",
            order,
            ...(paymentMethod === "razorpay" && {
                payment: {
                    keyId: razorpayKeyId,
                    razorpayOrderId: razorpayOrder.id,
                    amount: razorpayOrder.amount,
                    currency: razorpayOrder.currency
                }
            })
        });
    } catch (error) {
        console.error("Create order error:", error);
        return res.status(500).json({ message: "Unable to place your order" });
    }
}

async function verifyRazorpayPayment(req, res) {
    const body = req.body || {};
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (
        typeof razorpay_order_id !== "string" ||
        typeof razorpay_payment_id !== "string" ||
        typeof razorpay_signature !== "string"
    ) {
        return res.status(400).json({ message: "Razorpay payment verification data is required" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    try {
        const order = await orderModel.findOne({
            _id: req.params.orderId,
            customer: req.user._id
        });
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }
        if (
            order.paymentMethod !== "razorpay" ||
            order.razorpayOrderId !== razorpay_order_id
        ) {
            return res.status(400).json({ message: "Payment does not match this order" });
        }

        if (!paymentService.verifyPaymentSignature(
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        )) {
            return res.status(400).json({ message: "Invalid Razorpay payment signature" });
        }

        let payment;
        try {
            payment = await paymentService.fetchPaymentDetails(razorpay_payment_id);
        } catch (error) {
            if (error.code === "RAZORPAY_CONFIG_MISSING") {
                return res.status(503).json({ message: "Razorpay verification is not configured" });
            }
            console.error("Fetch Razorpay payment error:", error);
            return res.status(502).json({ message: "Unable to confirm payment with Razorpay" });
        }
        if (!paymentMatchesOrder(payment, order)) {
            return res.status(400).json({ message: "Razorpay payment does not match this order" });
        }
        if (payment.status !== "captured") {
            return res.status(409).json({ message: "Razorpay has not captured this payment yet" });
        }

        if (order.paymentStatus === "paid") {
            if (order.razorpayPaymentId !== razorpay_payment_id) {
                return res.status(409).json({ message: "This order has already been paid" });
            }
            try {
                await clearCustomerCart(req.user._id);
            } catch (cartError) {
                console.error("Clear cart after verified Razorpay payment error:", cartError);
            }
            return res.status(200).json({
                message: "Payment already verified",
                order
            });
        }
        if (
            !["payment_pending", "payment_failed"].includes(order.status) ||
            !["pending", "failed"].includes(order.paymentStatus)
        ) {
            return res.status(409).json({ message: "This order is not awaiting payment" });
        }

        const verifiedAt = new Date();

        const paidOrder = await orderModel.findOneAndUpdate(
            {
                _id: order._id,
                customer: req.user._id,
                status: { $in: ["payment_pending", "payment_failed"] },
                paymentStatus: { $in: ["pending", "failed"] },
                razorpayOrderId: razorpay_order_id
            },
            {
                $set: {
                    status: "placed",
                    paymentStatus: "paid",
                    razorpayPaymentId: razorpay_payment_id,
                    paymentVerifiedAt: verifiedAt,
                    paidAt: verifiedAt
                }
            },
            { returnDocument: "after", runValidators: true }
        );

        if (!paidOrder) {
            return res.status(409).json({ message: "Payment status changed. Refresh your orders." });
        }

        try {
            await clearCustomerCart(req.user._id);
        } catch (cartError) {
            console.error("Clear cart after Razorpay payment error:", cartError);
        }

        return res.status(200).json({
            message: "Payment verified successfully",
            order: paidOrder
        });
    } catch (error) {
        if (error.code === "RAZORPAY_CONFIG_MISSING") {
            return res.status(503).json({ message: "Razorpay verification is not configured" });
        }
        console.error("Verify Razorpay payment error:", error);
        return res.status(500).json({ message: "Unable to verify payment" });
    }
}

async function markRazorpayPaymentFailed(req, res) {
    const body = req.body || {};
    const paymentId = body.razorpay_payment_id;
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }
    if (typeof paymentId !== "string" || !paymentId) {
        return res.status(400).json({ message: "Razorpay payment ID is required" });
    }

    try {
        const existingOrder = await orderModel.findOne({
            _id: req.params.orderId,
            customer: req.user._id
        });
        if (!existingOrder) {
            return res.status(404).json({ message: "Order not found" });
        }
        if (existingOrder.paymentMethod !== "razorpay") {
            return res.status(400).json({ message: "This is not a Razorpay order" });
        }
        if (existingOrder.paymentStatus === "paid") {
            return res.status(409).json({ message: "This order has already been paid" });
        }
        if (!["payment_pending", "payment_failed"].includes(existingOrder.status)) {
            return res.status(409).json({ message: "This order is no longer awaiting payment" });
        }

        let payment;
        try {
            payment = await paymentService.fetchPaymentDetails(paymentId);
        } catch (error) {
            if (error.code === "RAZORPAY_CONFIG_MISSING") {
                return res.status(503).json({ message: "Razorpay verification is not configured" });
            }
            console.error("Fetch failed Razorpay payment error:", error);
            return res.status(502).json({ message: "Unable to confirm payment status with Razorpay" });
        }
        if (!paymentMatchesOrder(payment, existingOrder) || payment.status !== "failed") {
            return res.status(400).json({ message: "Razorpay has not confirmed a failed payment for this order" });
        }

        const order = await orderModel.findOneAndUpdate(
            {
                _id: req.params.orderId,
                customer: req.user._id,
                paymentMethod: "razorpay",
                paymentStatus: { $in: ["pending", "failed"] },
                status: { $in: ["payment_pending", "payment_failed"] }
            },
            {
                $set: {
                    paymentStatus: "failed",
                    status: "payment_failed"
                }
            },
            { returnDocument: "after", runValidators: true }
        );

        if (!order) {
            const latestOrder = await orderModel.findOne({
                _id: req.params.orderId,
                customer: req.user._id
            });
            if (latestOrder?.paymentStatus === "failed") {
                return res.status(200).json({
                    message: "Payment failure was already recorded",
                    order: latestOrder
                });
            }
            return res.status(409).json({ message: "This order is no longer awaiting payment" });
        }

        return res.status(200).json({
            message: "Payment failure recorded",
            order
        });
    } catch (error) {
        console.error("Record Razorpay payment failure error:", error);
        return res.status(500).json({ message: "Unable to update payment status" });
    }
}

async function getCustomerOrders(req, res) {
    try {
        const orders = await orderModel
            .find({ customer: req.user._id })
            .sort({ createdAt: -1 });
        return res.status(200).json({ orders });
    } catch (error) {
        console.error("Get customer orders error:", error);
        return res.status(500).json({ message: "Unable to load your order history" });
    }
}

async function getCustomerOrder(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    try {
        const order = await orderModel.findOne({
            _id: req.params.orderId,
            customer: req.user._id
        });
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }
        return res.status(200).json({ order });
    } catch (error) {
        console.error("Get customer order error:", error);
        return res.status(500).json({ message: "Unable to load this order" });
    }
}

async function getPartnerOrders(req, res) {
    try {
        const orders = await orderModel
            .find({
                restaurant: req.foodPartner._id,
                status: { $nin: ["payment_pending", "payment_failed"] }
            })
            .populate("customer", "fullName")
            .sort({ createdAt: -1 });
        return res.status(200).json({ orders });
    } catch (error) {
        console.error("Get food partner orders error:", error);
        return res.status(500).json({ message: "Unable to load received orders" });
    }
}

async function getPartnerOrder(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    try {
        const order = await orderModel
            .findOne({
                _id: req.params.orderId,
                restaurant: req.foodPartner._id,
                status: { $nin: ["payment_pending", "payment_failed"] }
            })
            .populate("customer", "fullName");
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }
        return res.status(200).json({ order });
    } catch (error) {
        console.error("Get food partner order error:", error);
        return res.status(500).json({ message: "Unable to load this order" });
    }
}

async function updatePartnerOrderStatus(req, res) {
    const { status } = req.body || {};
    const validStatuses = ["confirmed", "rejected", "preparing", "out_for_delivery", "delivered"];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid order status" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    try {
        const order = await orderModel.findOne({
            _id: req.params.orderId,
            restaurant: req.foodPartner._id
        });
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!(allowedTransitions[order.status] || []).includes(status)) {
            return res.status(409).json({
                message: `Cannot change order status from ${order.status} to ${status}`
            });
        }

        const updatedOrder = await orderModel.findOneAndUpdate(
            {
                _id: req.params.orderId,
                restaurant: req.foodPartner._id,
                status: order.status
            },
            { $set: { status } },
            { returnDocument: "after", runValidators: true }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                message: "Order status changed. Refresh and try again."
            });
        }

        return res.status(200).json({
            message: "Order status updated successfully",
            order: updatedOrder
        });
    } catch (error) {
        console.error("Update order status error:", error);
        return res.status(500).json({ message: "Unable to update order status" });
    }
}

module.exports = {
    createOrder,
    verifyRazorpayPayment,
    markRazorpayPaymentFailed,
    getCustomerOrders,
    getCustomerOrder,
    getPartnerOrders,
    getPartnerOrder,
    updatePartnerOrderStatus
};
