const adminModel = require("../models/admin.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Admin cookie configuration
function getAdminCookieOptions() {

    const isProduction =
        process.env.NODE_ENV === "production";

    const sameSite = (
        process.env.ADMIN_COOKIE_SAME_SITE ||
        "lax"
    ).toLowerCase();

    if (!["lax", "strict", "none"].includes(sameSite)) {

        throw new Error(
            "Invalid ADMIN_COOKIE_SAME_SITE value"
        );

    }

    if (sameSite === "none" && !isProduction) {

        throw new Error(
            "SameSite=None requires secure HTTPS cookies"
        );

    }

    return {

        httpOnly: true,

        secure: isProduction,

        sameSite: sameSite,

        path: "/"

    };

}

// Generate admin JWT token
function issueAdminToken(res, admin) {

    if (!process.env.ADMIN_JWT_SECRET) {
        throw new Error("ADMIN_JWT_SECRET is missing");
    }

    const token = jwt.sign(
        {
            id: admin._id.toString(),
            role: "admin",
            tokenVersion: admin.tokenVersion ?? 0
        },
        process.env.ADMIN_JWT_SECRET,
        {
            expiresIn: "8h",
            algorithm: "HS256",
            issuer: "tastetown",
            audience: "tastetown-admin"
        }
    );

    res.cookie("adminToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 8 * 60 * 60 * 1000
    });
}

// Admin Login
async function loginAdmin(req, res) {
    try {

        const { email, password } = req.body || {};

        // Validate input
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Validate bcrypt input limit
        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Invalid password"
            });
        }

        // Find admin by email
        const admin = await adminModel
            .findOne({
                email: email.trim().toLowerCase()
            })
            .select("+password");

        // Check admin account
        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Check admin role and account status
        if (admin.role !== "admin" || !admin.isActive) {
            return res.status(403).json({
                success: false,
                message: "Admin account is not authorized"
            });
        }

        // Update last login
        admin.lastLogin = new Date();

        await admin.save();

        // Generate JWT and set cookie
        issueAdminToken(res, admin);

        // Send successful response
        return res.status(200).json({
            success: true,
            message: "Admin login successful",
            admin: {
                id: admin._id,
                fullName: admin.fullName,
                email: admin.email,
                role: admin.role,
                isActive: admin.isActive,
                lastLogin: admin.lastLogin
            }
        });

    } catch (error) {

        console.error("Admin login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

// Admin Logout
function logoutAdmin(req, res) {
    try {

        res.clearCookie(
            "adminToken",
            getAdminCookieOptions()
        );

        return res.status(200).json({
            success: true,
            message: "Admin logout successful"
        });

    } catch (error) {

        console.error("Admin logout error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

// Export controllers
module.exports = {
    loginAdmin,
    logoutAdmin
};