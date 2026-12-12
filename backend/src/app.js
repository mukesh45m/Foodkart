const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const {
    corsOptions,
    verifyTrustedOrigin,
    preventAdminCaching
} = require("./middlewares/security.middleware");

const authRoutes = require("./routes/auth.routes");
const foodRoutes = require("./routes/food.routes");
const cartRoutes = require("./routes/cart.routes");
const orderRoutes = require("./routes/order.routes");
const adminRoutes = require("./routes/admin.routes");


const app = express();

app.use(cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

app.get("/health", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "FoodKart API is running"
    });
});


app.use("/api/auth", verifyTrustedOrigin, authRoutes);
app.use("/api/food", verifyTrustedOrigin, foodRoutes);
app.use("/api/cart", verifyTrustedOrigin, cartRoutes);
app.use("/api/orders", verifyTrustedOrigin, orderRoutes);
app.use(
    "/api/admin",
    preventAdminCaching,
    verifyTrustedOrigin,
    adminRoutes
);

console.log("Admin routes registered successfully");

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    console.error(
        "Application error:",
        error.message
    );

    const status =
        error.status >= 400 && error.status < 500
            ? error.status
            : 500;

    return res.status(status).json({
        success: false,
        message: status === 500
            ? "Internal server error"
            : "Request rejected"
    });
});

module.exports = app;
