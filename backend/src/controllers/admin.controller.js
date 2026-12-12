const userModel = require("../models/user.model");
const foodPartnerModel = require("../models/foodpartner.model");
const foodModel = require("../models/fooditem.model");
const orderModel = require("../models/order.model");

// Pending and in-progress order statuses
const PENDING_STATUSES = [
    "pending",
    "placed",
    "confirmed",
    "accepted",
    "preparing",
    "ready",
    "out_for_delivery"
];

// Get Admin Dashboard Statistics
async function getDashboardStats(req, res) {
    try {

        // Fetch dashboard data in parallel
        const [
            totalCustomers,
            totalFoodPartners,
            totalFoodItems,
            totalOrders,
            pendingOrders,
            deliveredOrders,
            cancelledOrders,
            revenueData,
            recentOrders,
            orderStatusData
        ] = await Promise.all([

            // Count total customers
            userModel.countDocuments(),

            // Count total food partners
            foodPartnerModel.countDocuments(),

            // Count total food items
            foodModel.countDocuments(),

            // Count total orders
            orderModel.countDocuments(),

            // Count pending and in-progress orders
            orderModel.countDocuments({
                status: {
                    $in: PENDING_STATUSES
                }
            }),

            // Count delivered orders
            orderModel.countDocuments({
                status: "delivered"
            }),

            // Count cancelled orders
            orderModel.countDocuments({
                status: "cancelled"
            }),

            // Calculate delivered order value
            orderModel.aggregate([
                {
                    $match: {
                        status: "delivered"
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: "$grandTotal"
                        }
                    }
                }
            ]),

            // Fetch latest 10 orders
            orderModel
                .find()
                .select(
                    "_id customer restaurantName grandTotal status paymentMethod createdAt"
                )
                .populate("customer", "fullName")
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .limit(10)
                .lean(),

            // Count orders according to status
            orderModel.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: {
                            $sum: 1
                        }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        status: "$_id",
                        count: 1
                    }
                },
                {
                    $sort: {
                        count: -1
                    }
                }
            ])
        ]);

        // Extract total delivered order value
        const totalRevenue =
            revenueData[0]?.totalRevenue ?? 0;

        // Send dashboard statistics
        return res.status(200).json({
            success: true,
            message: "Dashboard statistics fetched successfully",

            stats: {
                totalCustomers,
                totalFoodPartners,
                totalFoodItems,
                totalOrders,
                pendingOrders,
                deliveredOrders,
                cancelledOrders,
                totalRevenue
            },

            recentOrders,
            orderStatusData
        });

    } catch (error) {

        console.error(
            "Admin dashboard error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard statistics"
        });
    }
}

// Export admin controller
module.exports = {
    getDashboardStats
};