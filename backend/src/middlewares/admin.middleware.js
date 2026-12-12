const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const adminModel = require("../models/admin.model");

// Admin authentication middleware
async function authAdminMiddleware(req, res, next) {
    try {

        // Read admin token from cookies
        const token = req.cookies?.adminToken;

        // Check if token exists
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Admin authentication required"
            });
        }

        // Check JWT secret configuration
        if (!process.env.ADMIN_JWT_SECRET) {
            throw new Error("ADMIN_JWT_SECRET is missing");
        }

        // Verify admin JWT token
        const decoded = jwt.verify(
            token,
            process.env.ADMIN_JWT_SECRET,
            {
                algorithms: ["HS256"],
                issuer: "tastetown",
                audience: "tastetown-admin"
            }
        );

        // Validate token payload
        if (
            typeof decoded !== "object" ||
            decoded === null ||
            typeof decoded.id !== "string" ||
            !mongoose.isValidObjectId(decoded.id)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin token"
            });
        }

        // Verify admin role
        if (decoded.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access denied"
            });
        }

        // Find admin in database
        const admin = await adminModel
            .findById(decoded.id)
            .select("-password");

        // Check if admin exists
        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Admin account not found"
            });
        }

        // Check database role and account status
        if (admin.role !== "admin" || !admin.isActive) {
            return res.status(403).json({
                success: false,
                message: "Admin account is not authorized"
            });
        }

        // Reject outdated or legacy sessions
        if (
            !Number.isInteger(decoded.tokenVersion) ||
            decoded.tokenVersion !== (admin.tokenVersion ?? 0)
        ) {
            return res.status(401).json({
                success: false,
                code: "SESSION_REVOKED",
                message: "Session expired. Please login again."
            });
        }

        // Attach admin information to request
        req.admin = admin;

        // Continue to next middleware or controller
        return next();

    } catch (error) {

        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired admin session"
            });
        }

        // Handle unexpected server errors
        console.error("Admin authentication error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

// Export middleware
module.exports = {
    authAdminMiddleware
};