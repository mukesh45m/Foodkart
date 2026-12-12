// ========================================
// ORDER STATUS CONSTANTS
// ========================================

const ORDER_STATUSES = [
    "payment_pending",
    "payment_failed",
    "placed",
    "confirmed",
    "preparing",
    "out_for_delivery",
    "delivered",
    "rejected",
    "cancelled"
];


// ========================================
// ACTIVE ORDER STATUSES
// ========================================

const ACTIVE_STATUSES = [
    "placed",
    "confirmed",
    "preparing",
    "out_for_delivery"
];


// ========================================
// ADMIN STATUS TRANSITIONS
// ========================================

const ADMIN_TRANSITIONS = {

    payment_pending: [],

    payment_failed: [],

    placed: [
        "confirmed",
        "rejected"
    ],

    confirmed: [
        "preparing"
    ],

    preparing: [
        "out_for_delivery"
    ],

    out_for_delivery: [
        "delivered"
    ],

    delivered: [],

    rejected: [],

    cancelled: []

};


// ========================================
// GET ALLOWED STATUS TRANSITIONS
// ========================================

function getAllowedTransitions(currentStatus) {

    return ADMIN_TRANSITIONS[currentStatus] || [];

}


// ========================================
// VALIDATE STATUS TRANSITION
// ========================================

function isValidTransition(
    currentStatus,
    nextStatus
) {

    return getAllowedTransitions(
        currentStatus
    ).includes(nextStatus);

}


// ========================================
// EXPORT
// ========================================

module.exports = {

    ORDER_STATUSES,

    ACTIVE_STATUSES,

    getAllowedTransitions,

    isValidTransition

};