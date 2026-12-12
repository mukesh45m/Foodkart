const crypto = require("crypto");
const Razorpay = require("razorpay");

function getCredentials() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        const error = new Error("Razorpay credentials are not configured");
        error.code = "RAZORPAY_CONFIG_MISSING";
        throw error;
    }

    return { keyId, keySecret };
}

function getClient() {
    const { keyId, keySecret } = getCredentials();
    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret
    });
}

async function createPaymentOrder(amount, receipt) {
    const amountPaise = Math.round(amount * 100);
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
        throw new Error("Payment amount must be a positive whole number of paise");
    }

    const { keyId } = getCredentials();
    const razorpayOrder = await getClient().orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt
    });

    return {
        keyId,
        razorpayOrder
    };
}

async function fetchPaymentDetails(paymentId) {
    return getClient().payments.fetch(paymentId);
}

function toPaise(amount) {
    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
    ) {
        throw new Error("Amount must be a positive value with at most two decimals");
    }

    const amountPaise = Math.round(amount * 100);
    if (!Number.isSafeInteger(amountPaise)) {
        throw new Error("Amount exceeds the supported payment range");
    }

    return amountPaise;
}

async function fetchVerifiedPayment(order) {
    if (
        !order ||
        typeof order.razorpayOrderId !== "string" ||
        !order.razorpayOrderId ||
        typeof order.razorpayPaymentId !== "string" ||
        !order.razorpayPaymentId
    ) {
        throw new Error("Order is missing Razorpay payment identifiers");
    }

    const payment = await fetchPaymentDetails(
        order.razorpayPaymentId
    );

    if (
        payment.id !== order.razorpayPaymentId ||
        payment.order_id !== order.razorpayOrderId ||
        payment.amount !== toPaise(Number(order.grandTotal)) ||
        payment.currency !== "INR"
    ) {
        throw new Error("Gateway payment does not match the order");
    }

    return payment;
}

function verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, signature) {
    const { keySecret } = getCredentials();
    if (
        typeof razorpayOrderId !== "string" ||
        typeof razorpayPaymentId !== "string" ||
        typeof signature !== "string" ||
        !/^[a-f0-9]{64}$/i.test(signature)
    ) {
        return false;
    }

    const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest();
    const providedSignature = Buffer.from(signature, "hex");

    return crypto.timingSafeEqual(expectedSignature, providedSignature);
}

module.exports = {
    createPaymentOrder,
    fetchPaymentDetails,
    fetchVerifiedPayment,
    toPaise,
    verifyPaymentSignature
};
