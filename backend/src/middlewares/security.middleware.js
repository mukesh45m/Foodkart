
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

const safeMethods = new Set([
    "GET",
    "HEAD",
    "OPTIONS"
]);


// ========================================
// CORS CONFIGURATION
// ========================================

const corsOptions = {

    origin(origin, callback) {

        const normalizedOrigin = origin ? normalizeOrigin(origin) : "";

        if (!origin || allowedOrigins.has(normalizedOrigin)) {

            return callback(null, true);

        }

        const error = new Error("Origin not allowed");

        error.status = 403;

        return callback(error);

    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    exposedHeaders: [
        "Content-Disposition"
    ]

};


// ========================================
// CSRF ORIGIN VALIDATION
// ========================================

function verifyTrustedOrigin(req, res, next) {

    if (safeMethods.has(req.method)) {

        return next();

    }

    let origin = req.get("Origin");

    if (!origin) {

        const referer = req.get("Referer");

        if (referer) {

            try {

                origin = new URL(referer).origin;

            } catch {

                return res.status(403).json({
                    success: false,
                    message: "Invalid request origin"
                });

            }

        }

    }

    const normalizedOrigin = origin ? normalizeOrigin(origin) : "";

    if (!normalizedOrigin || !allowedOrigins.has(normalizedOrigin)) {

        return res.status(403).json({
            success: false,
            message: "Untrusted request origin"
        });

    }

    return next();

}


// ========================================
// PRIVATE RESPONSE HEADERS
// ========================================

function preventAdminCaching(req, res, next) {

    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    return next();

}


module.exports = {
    corsOptions,
    verifyTrustedOrigin,
    preventAdminCaching
};
