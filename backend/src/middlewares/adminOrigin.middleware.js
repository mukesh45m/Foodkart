function verifyAdminOrigin(req, res, next) {

    const safeMethods = [
        "GET",
        "HEAD",
        "OPTIONS"
    ];

    // Allow read-only requests
    if (safeMethods.includes(req.method)) {

        return next();

    }

    const normalizeOrigin = (origin) => {
        try {
            return new URL(origin.trim()).origin;
        } catch {
            return "";
        }
    };

    const allowedOrigins = new Set(
        (
            `${process.env.FRONTEND_URLS || ""},${process.env.FRONTEND_URL || ""},http://localhost:5173,https://foodkart-lemon.vercel.app`
        )
            .split(",")
            .map(normalizeOrigin)
            .filter(Boolean)
    );

    const requestOrigin = req.get("Origin");

    // Allow origin-less API testing locally
    if (
        !requestOrigin &&
        process.env.NODE_ENV !== "production"
    ) {

        return next();

    }

    // Verify request origin
    if (
        !requestOrigin ||
        !allowedOrigins.has(normalizeOrigin(requestOrigin))
    ) {

        return res.status(403).json({

            success: false,

            message: "Request origin is not allowed"

        });

    }

    return next();

}

module.exports = {
    verifyAdminOrigin
};