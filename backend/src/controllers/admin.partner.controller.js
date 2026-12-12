const mongoose = require("mongoose");

const foodPartnerModel = require("../models/foodpartner.model");
const foodModel = require("../models/fooditem.model");
const orderModel = require("../models/order.model");

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePartner(partner) {
    return {
        ...partner,
        status: partner.status || "approved"
    };
}

async function getAllPartners(req, res) {
    try {
        const search = String(
            req.query.search || ""
        ).trim().slice(0, 100);

        const status = String(req.query.status || "all");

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
        const conditions = [];

        const approvedFilter = {
            $or: [
                { status: "approved" },
                { status: { $exists: false } }
            ]
        };

        if (
            !["all", "approved", "pending", "suspended"]
                .includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid partner status"
            });
        }

        if (search) {
            const regex = new RegExp(
                escapeRegex(search),
                "i"
            );

            conditions.push({
                $or: [
                    { name: regex },
                    { email: regex }
                ]
            });
        }

        if (status === "approved") {
            conditions.push(approvedFilter);
        } else if (status !== "all") {
            conditions.push({ status });
        }

        const filter = conditions.length > 0
            ? { $and: conditions }
            : {};

        const [
            partners,
            filteredCount,
            totalPartners,
            approvedPartners,
            pendingPartners,
            suspendedPartners
        ] = await Promise.all([
            foodPartnerModel.find(filter)
                .select(
                    "_id name email status approvedAt suspendedAt createdAt"
                )
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            foodPartnerModel.countDocuments(filter),
            foodPartnerModel.countDocuments(),
            foodPartnerModel.countDocuments(approvedFilter),
            foodPartnerModel.countDocuments({ status: "pending" }),
            foodPartnerModel.countDocuments({ status: "suspended" })
        ]);

        return res.status(200).json({
            success: true,
            message: "Food partners fetched successfully",
            partners: partners.map(normalizePartner),
            stats: {
                totalPartners,
                approvedPartners,
                pendingPartners,
                suspendedPartners
            },
            pagination: {
                currentPage: page,
                limit,
                totalPartners: filteredCount,
                totalPages: Math.ceil(filteredCount / limit)
            }
        });
    } catch (error) {
        console.error(
            "Get food partners error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch food partners"
        });
    }
}

async function getPartnerDetails(req, res) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid partner ID"
            });
        }

        const partner = await foodPartnerModel
            .findById(id)
            .select(
                "_id name email status approvedAt suspendedAt createdAt"
            )
            .lean();

        if (!partner) {
            return res.status(404).json({
                success: false,
                message: "Food partner not found"
            });
        }

        const foodFilter = {
            foodPartner: partner._id
        };

        const orderFilter = {
            restaurant: partner._id
        };

        const [
            totalFoodItems,
            totalOrders,
            deliveredOrders,
            revenueData,
            recentFoods,
            recentOrders
        ] = await Promise.all([
            foodModel.countDocuments(foodFilter),
            orderModel.countDocuments(orderFilter),
            orderModel.countDocuments({
                ...orderFilter,
                status: "delivered"
            }),
            orderModel.aggregate([
                {
                    $match: {
                        ...orderFilter,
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
            foodModel.find(foodFilter)
                .select("_id name price category createdAt")
                .sort({ createdAt: -1, _id: -1 })
                .limit(5)
                .lean(),
            orderModel.find(orderFilter)
                .select(
                    "_id grandTotal status paymentMethod createdAt"
                )
                .sort({ createdAt: -1, _id: -1 })
                .limit(5)
                .lean()
        ]);

        return res.status(200).json({
            success: true,
            partner: normalizePartner(partner),
            stats: {
                totalFoodItems,
                totalOrders,
                deliveredOrders,
                totalRevenue: revenueData[0]?.totalRevenue || 0
            },
            recentFoods,
            recentOrders
        });
    } catch (error) {
        console.error(
            "Partner details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch partner details"
        });
    }
}

async function updatePartnerStatus(req, res) {
    try {
        const { id } = req.params;
        const { action } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid partner ID"
            });
        }

        if (!["approve", "suspend", "restore"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid partner action"
            });
        }

        const partner = await foodPartnerModel.findById(id);

        if (!partner) {
            return res.status(404).json({
                success: false,
                message: "Food partner not found"
            });
        }

        const currentStatus = partner.status || "approved";

        const transitions = {
            approve: {
                from: "pending",
                to: "approved"
            },
            suspend: {
                from: "approved",
                to: "suspended"
            },
            restore: {
                from: "suspended",
                to: "approved"
            }
        };

        const transition = transitions[action];

        if (currentStatus !== transition.from) {
            return res.status(409).json({
                success: false,
                message: `Cannot ${action} a ${currentStatus} partner`
            });
        }

        const updates = {
            status: transition.to,
            statusUpdatedBy: req.admin._id
        };

        if (action === "approve") {
            updates.approvedAt = new Date();
        }

        if (action === "suspend") {
            updates.suspendedAt = new Date();
        }

        if (action === "restore") {
            updates.suspendedAt = null;
        }

        const statusCondition = currentStatus === "approved"
            ? {
                $or: [
                    { status: "approved" },
                    { status: { $exists: false } }
                ]
            }
            : { status: currentStatus };

        const updatedPartner = await foodPartnerModel
            .findOneAndUpdate(
                {
                    _id: id,
                    ...statusCondition
                },
                {
                    $set: updates
                },
                {
                    new: true,
                    runValidators: true
                }
            )
            .select("_id name email status approvedAt suspendedAt");

        if (!updatedPartner) {
            return res.status(409).json({
                success: false,
                message: "Partner status changed. Please refresh."
            });
        }

        const messages = {
            approve: "Food partner approved successfully",
            suspend: "Food partner suspended successfully",
            restore: "Food partner restored successfully"
        };

        return res.status(200).json({
            success: true,
            message: messages[action],
            partner: updatedPartner
        });
    } catch (error) {
        console.error(
            "Update partner status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update partner status"
        });
    }
}

module.exports = {
    getAllPartners,
    getPartnerDetails,
    updatePartnerStatus
};
