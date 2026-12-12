const express = require("express");

const {
    rateLimit
} = require("express-rate-limit");

const {
    loginAdmin,
    logoutAdmin
} = require("../controllers/admin.auth.controller");

const {
    getDashboardStats
} = require("../controllers/admin.controller");

const {
    getAllUsers,
    getUserDetails,
    updateUserStatus
} = require("../controllers/admin.user.controller");

const {
    getAllPartners,
    getPartnerDetails,
    updatePartnerStatus
} = require("../controllers/admin.partner.controller");

const {
    getAllFoods,
    getFoodFilters,
    getFoodDetails,
    updateFoodVisibility
} = require("../controllers/admin.food.controller");

const {
    getAllOrders,
    getOrderStats,
    getOrderFilters,
    getOrderDetails,
    updateOrderStatus
} = require("../controllers/admin.order.controller");

const {
    getPayments,
    getPaymentStats,
    getPaymentDetails,
    verifyPayment,
    requestRefund
} = require("../controllers/admin.payment.controller");

const {
    getAnalytics,
    exportAnalytics
} = require("../controllers/admin.analytics.controller");

const {
    getAdminProfile,
    updateAdminProfile,
    changeAdminPassword,
    logoutAllDevices
} = require("../controllers/admin.settings.controller");

const {
    authAdminMiddleware
} = require("../middlewares/admin.middleware");

const router = express.Router();

// Admin login rate limiter
const adminLoginLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    standardHeaders: true,

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {

        success: false,

        message:
            "Too many login attempts. Please try again later."

    }

});

// Admin login
router.post(
    "/login",
    adminLoginLimiter,
    loginAdmin
);

// Admin logout
router.post(
    "/logout",
    logoutAdmin
);

// Protected admin settings
router.get(
    "/profile",
    authAdminMiddleware,
    getAdminProfile
);

router.patch(
    "/profile",
    authAdminMiddleware,
    updateAdminProfile
);

router.patch(
    "/change-password",
    authAdminMiddleware,
    changeAdminPassword
);

router.post(
    "/logout-all",
    authAdminMiddleware,
    logoutAllDevices
);

// Protected admin profile
router.get(
    "/me",
    authAdminMiddleware,
    (req, res) => {

        return res.status(200).json({

            success: true,

            admin: {

                id: req.admin._id,

                fullName: req.admin.fullName,

                email: req.admin.email,

                role: req.admin.role,

                isActive: req.admin.isActive,

                lastLogin: req.admin.lastLogin,

                createdAt: req.admin.createdAt

            }

        });

    }
);

// Protected dashboard statistics
router.get(
    "/stats",
    authAdminMiddleware,
    getDashboardStats
);

// Get all registered customers
router.get(
    "/users",
    authAdminMiddleware,
    getAllUsers
);

// Get individual customer details
router.get(
    "/users/:id",
    authAdminMiddleware,
    getUserDetails
);

// Block or unblock customer
router.patch(
    "/users/:id/status",
    authAdminMiddleware,
    updateUserStatus
);

// Get all registered food partners
router.get(
    "/partners",
    authAdminMiddleware,
    getAllPartners
);

// Get individual food partner details
router.get(
    "/partners/:id",
    authAdminMiddleware,
    getPartnerDetails
);

// Approve, suspend, or restore a food partner
router.patch(
    "/partners/:id/status",
    authAdminMiddleware,
    updatePartnerStatus
);

// Get food categories and restaurants for filters
router.get(
    "/foods/filters",
    authAdminMiddleware,
    getFoodFilters
);

// Get all food items
router.get(
    "/foods",
    authAdminMiddleware,
    getAllFoods
);

// Get individual food item details
router.get(
    "/foods/:id",
    authAdminMiddleware,
    getFoodDetails
);

// Hide or restore a food item
router.patch(
    "/foods/:id/visibility",
    authAdminMiddleware,
    updateFoodVisibility
);

// Get all orders
router.get(
    "/orders",
    authAdminMiddleware,
    getAllOrders
);

// Get order statistics
router.get(
    "/orders/stats",
    authAdminMiddleware,
    getOrderStats
);

// Get order filter options
router.get(
    "/orders/filters",
    authAdminMiddleware,
    getOrderFilters
);

// Get individual order details
router.get(
    "/orders/:id",
    authAdminMiddleware,
    getOrderDetails
);

// Update an order status
router.patch(
    "/orders/:id/status",
    authAdminMiddleware,
    updateOrderStatus
);

// Get payment statistics
router.get(
    "/payments/stats",
    authAdminMiddleware,
    getPaymentStats
);

// Get all payments
router.get(
    "/payments",
    authAdminMiddleware,
    getPayments
);

// Verify payment details with the gateway (read-only)
router.post(
    "/payments/:id/verify",
    authAdminMiddleware,
    verifyPayment
);

// Get individual payment details
router.get(
    "/payments/:id",
    authAdminMiddleware,
    getPaymentDetails
);

// Create an internal refund request
router.post(
    "/payments/:id/refund",
    authAdminMiddleware,
    requestRefund
);

// Get business analytics
router.get(
    "/analytics",
    authAdminMiddleware,
    getAnalytics
);

// Export business analytics as CSV
router.get(
    "/analytics/export",
    authAdminMiddleware,
    exportAnalytics
);

module.exports = router;