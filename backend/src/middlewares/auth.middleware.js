const foodPartnerModel = require("../models/foodpartner.model");
const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");

const AUTH_TOKEN_MAX_AGE = "1d";

async function authFoodPartnerMiddleware(req, res, next) {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            maxAge: AUTH_TOKEN_MAX_AGE
        });

        const foodPartner = await foodPartnerModel.findById(decoded.id);

        if (!foodPartner) {
            return res.status(401).json({
                message: "Food partner not found"
            });
        }

        const partnerStatus =
            foodPartner.status || "approved";

        if (partnerStatus !== "approved") {
            return res.status(403).json({
                success: false,
                code: partnerStatus === "pending"
                    ? "PARTNER_PENDING"
                    : "PARTNER_SUSPENDED",
                message: partnerStatus === "pending"
                    ? "Your restaurant is waiting for approval."
                    : "Your restaurant account is restricted."
            });
        }

        req.foodPartner = foodPartner;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }
}

async function authUserMiddleware(req, res, next) {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            maxAge: AUTH_TOKEN_MAX_AGE
        });

        const user = await userModel.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        if (user.isBlocked === true) {
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_BLOCKED",
                message:
                    "Your account has been blocked. Please contact support."
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }
}

module.exports = {
    authFoodPartnerMiddleware,
    authUserMiddleware
};
