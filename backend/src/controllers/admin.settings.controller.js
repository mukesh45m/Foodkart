
const adminModel = require("../models/admin.model");
const bcrypt = require("bcrypt");


// ========================================
// SAFE ADMIN RESPONSE
// ========================================

function safeAdmin(admin) {

    return {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive,
        lastLogin: admin.lastLogin,
        passwordChangedAt: admin.passwordChangedAt,
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt
    };

}


// ========================================
// COOKIE OPTIONS
// ========================================

function getCookieOptions() {

    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    };

}


// ========================================
// GET ADMIN PROFILE
// ========================================

async function getAdminProfile(req, res) {

    return res.status(200).json({
        success: true,
        admin: safeAdmin(req.admin)
    });

}


// ========================================
// UPDATE ADMIN PROFILE
// ========================================

async function updateAdminProfile(req, res) {

    try {

        const {
            fullName,
            email,
            currentPassword
        } = req.body || {};

        if (
            typeof fullName !== "string" ||
            typeof email !== "string"
        ) {

            return res.status(400).json({
                success: false,
                message: "Name and email are required"
            });

        }

        const name = fullName.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (name.length < 2 || name.length > 80) {

            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 80 characters"
            });

        }

        if (
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });

        }

        const admin = await adminModel
            .findById(req.admin._id)
            .select("+password");

        if (!admin || !admin.isActive) {

            return res.status(403).json({
                success: false,
                message: "Admin account is unavailable"
            });

        }

        const emailChanged =
            admin.email !== normalizedEmail;

        // Verify current password for email changes

        if (emailChanged) {

            if (
                typeof currentPassword !== "string" ||
                !currentPassword ||
                Buffer.byteLength(currentPassword, "utf8") > 72
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Current password is required to change email"
                });

            }

            const validPassword = await bcrypt.compare(
                currentPassword,
                admin.password
            );

            if (!validPassword) {

                return res.status(400).json({
                    success: false,
                    message: "Current password is incorrect"
                });

            }

        }

        const changes = {
            $set: {
                fullName: name,
                email: normalizedEmail
            }
        };

        if (emailChanged) {

            changes.$inc = {
                tokenVersion: 1
            };

        }

        const updatedAdmin =
            await adminModel.findOneAndUpdate(
                {
                    _id: admin._id,
                    isActive: true,
                    password: admin.password
                },
                changes,
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedAdmin) {

            return res.status(409).json({
                success: false,
                message: "Account changed. Please login again."
            });

        }

        if (emailChanged) {

            res.clearCookie(
                "adminToken",
                getCookieOptions()
            );

        }

        return res.status(200).json({
            success: true,
            message: emailChanged
                ? "Email updated. Please login again."
                : "Profile updated successfully",
            requiresLogin: emailChanged,
            admin: safeAdmin(updatedAdmin)
        });

    } catch (error) {

        if (error.code === 11000) {

            return res.status(409).json({
                success: false,
                message: "Email address already exists"
            });

        }

        console.error(
            "Admin profile update error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update profile"
        });

    }

}


// ========================================
// CHANGE ADMIN PASSWORD
// ========================================

async function changeAdminPassword(req, res) {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body || {};

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {

            return res.status(400).json({
                success: false,
                message: "All password fields are required"
            });

        }

        if (
            newPassword.length < 12 ||
            Buffer.byteLength(newPassword, "utf8") > 72 ||
            Buffer.byteLength(currentPassword, "utf8") > 72
        ) {

            return res.status(400).json({
                success: false,
                message: "Use at least 12 characters and at most 72 UTF-8 bytes"
            });

        }

        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                success: false,
                message: "New passwords do not match"
            });

        }

        const admin = await adminModel
            .findById(req.admin._id)
            .select("+password");

        if (!admin || !admin.isActive) {

            return res.status(403).json({
                success: false,
                message: "Admin account is unavailable"
            });

        }

        const isValid = await bcrypt.compare(
            currentPassword,
            admin.password
        );

        if (!isValid) {

            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });

        }

        const samePassword = await bcrypt.compare(
            newPassword,
            admin.password
        );

        if (samePassword) {

            return res.status(400).json({
                success: false,
                message: "New password must be different"
            });

        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        const result = await adminModel.updateOne(
            {
                _id: admin._id,
                password: admin.password,
                isActive: true
            },
            {
                $set: {
                    password: hashedPassword,
                    passwordChangedAt: new Date()
                },
                $inc: {
                    tokenVersion: 1
                }
            }
        );

        if (result.modifiedCount !== 1) {

            return res.status(409).json({
                success: false,
                message: "Account changed. Please login again."
            });

        }

        res.clearCookie(
            "adminToken",
            getCookieOptions()
        );

        return res.status(200).json({
            success: true,
            requiresLogin: true,
            message: "Password changed. Please login again."
        });

    } catch (error) {

        console.error(
            "Admin password change error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to change password"
        });

    }

}


// ========================================
// LOGOUT FROM ALL DEVICES
// ========================================

async function logoutAllDevices(req, res) {

    try {

        await adminModel.updateOne(
            { _id: req.admin._id },
            {
                $inc: {
                    tokenVersion: 1
                }
            }
        );

        res.clearCookie(
            "adminToken",
            getCookieOptions()
        );

        return res.status(200).json({
            success: true,
            requiresLogin: true,
            message: "Logged out from all devices"
        });

    } catch (error) {

        console.error(
            "Logout all devices error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to terminate sessions"
        });

    }

}


module.exports = {
    getAdminProfile,
    updateAdminProfile,
    changeAdminPassword,
    logoutAllDevices
};
