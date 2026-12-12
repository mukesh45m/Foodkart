const mongoose = require("mongoose");

const userModel = require("../models/user.model");

const orderModel = require("../models/order.model");

// Escape special regex characters
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ======================================
// GET ALL CUSTOMERS
// ======================================

async function getAllUsers(req, res) {

    try {

        const search = String(
            req.query.search || ""
        ).trim().slice(0, 100);

        const status = req.query.status || "all";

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

        const skip = (page - 1) * limit;

        const filter = {};

        // Validate status filter
        if (!["all", "active", "blocked"].includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid customer status"
            });

        }

        // Search by name or email
        if (search) {

            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { fullName: searchRegex },
                { email: searchRegex }
            ];

        }

        // Filter active customers
        if (status === "active") {

            filter.isBlocked = { $ne: true };

        }

        // Filter blocked customers
        if (status === "blocked") {

            filter.isBlocked = true;

        }

        const [
            users,
            filteredCount,
            totalCustomers,
            activeCustomers,
            blockedCustomers
        ] = await Promise.all([

            userModel.find(filter)
                .select(
                    "_id fullName email isBlocked blockedAt createdAt"
                )
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            userModel.countDocuments(filter),

            userModel.countDocuments(),

            userModel.countDocuments({
                isBlocked: { $ne: true }
            }),

            userModel.countDocuments({
                isBlocked: true
            })

        ]);

        return res.status(200).json({

            success: true,

            message: "Customers fetched successfully",

            users: users.map((user) => ({
                ...user,
                isBlocked: user.isBlocked === true
            })),

            stats: {
                totalCustomers,
                activeCustomers,
                blockedCustomers
            },

            pagination: {
                currentPage: page,
                limit,
                totalUsers: filteredCount,
                totalPages: Math.ceil(
                    filteredCount / limit
                )
            }

        });

    } catch (error) {

        console.error(
            "Get customers error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customers"
        });

    }

}

// ======================================
// GET CUSTOMER DETAILS
// ======================================

async function getUserDetails(req, res) {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });

        }

        const user = await userModel.findById(id)
            .select(
                "_id fullName email isBlocked blockedAt createdAt updatedAt"
            )
            .lean();

        if (!user) {

            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });

        }

        const [
            totalOrders,
            deliveredOrders,
            spendingData,
            recentOrders
        ] = await Promise.all([

            orderModel.countDocuments({
                customer: user._id
            }),

            orderModel.countDocuments({
                customer: user._id,
                status: "delivered"
            }),

            orderModel.aggregate([

                {
                    $match: {
                        customer: user._id,
                        status: "delivered"
                    }
                },

                {
                    $group: {
                        _id: null,
                        totalSpent: {
                            $sum: "$grandTotal"
                        }
                    }
                }

            ]),

            orderModel.find({
                customer: user._id
            })
                .select(
                    "_id restaurantName grandTotal status paymentMethod createdAt"
                )
                .sort({ createdAt: -1, _id: -1 })
                .limit(5)
                .lean()

        ]);

        return res.status(200).json({

            success: true,

            user: {
                ...user,
                isBlocked: user.isBlocked === true
            },

            orderStats: {

                totalOrders,

                deliveredOrders,

                totalSpent:
                    spendingData[0]?.totalSpent || 0

            },

            recentOrders

        });

    } catch (error) {

        console.error(
            "Customer details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customer details"
        });

    }

}

// ======================================
// BLOCK OR UNBLOCK CUSTOMER
// ======================================

async function updateUserStatus(req, res) {

    try {

        const { id } = req.params;

        const { isBlocked } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });

        }

        if (typeof isBlocked !== "boolean") {

            return res.status(400).json({
                success: false,
                message: "isBlocked must be true or false"
            });

        }

        const updatedUser =
            await userModel.findByIdAndUpdate(

                id,

                {
                    $set: {
                        isBlocked,

                        blockedAt: isBlocked
                            ? new Date()
                            : null,

                        blockedBy: isBlocked
                            ? req.admin._id
                            : null
                    }
                },

                {
                    new: true,
                    runValidators: true
                }

            ).select(
                "_id fullName email isBlocked blockedAt createdAt"
            );

        if (!updatedUser) {

            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });

        }

        return res.status(200).json({

            success: true,

            message: isBlocked
                ? "Customer blocked successfully"
                : "Customer unblocked successfully",

            user: updatedUser

        });

    } catch (error) {

        console.error(
            "Update customer status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update customer status"
        });

    }

}

module.exports = {

    getAllUsers,

    getUserDetails,

    updateUserStatus

};