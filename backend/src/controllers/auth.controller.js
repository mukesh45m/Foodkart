const userModel = require("../models/user.model");
const foodPartnerModel = require("../models/foodpartner.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const AUTH_TOKEN_EXPIRY = "1d";
const AUTH_COOKIE_MAX_AGE = 24 * 60 * 60 * 1000;
const AUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/"
};

function issueAuthToken(res, id) {
    const token = jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: AUTH_TOKEN_EXPIRY }
    );

    res.cookie("token", token, {
        ...AUTH_COOKIE_OPTIONS,
        maxAge: AUTH_COOKIE_MAX_AGE
    });
}

function clearAuthCookie(res) {
    res.clearCookie("token", AUTH_COOKIE_OPTIONS);
}

async function registerUser(req, res) {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const existingUser = await userModel.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            fullName,
            email,
            password: hashedPassword
        });

        issueAuthToken(res, user._id);

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email
            }
        });
    } catch (error) {
        console.error("Register Error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
}

async function loginUser(req, res) {
    const { email, password } = req.body;
    const user = await userModel.findOne({
        email
    })
    if (!user) {
        return res.status(200).json({
            success: false,
            code: "USER_NOT_FOUND",
            message: "You are not a FoodKart user. Please register first."
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    if (user.isBlocked === true) {
        return res.status(403).json({
            success: false,
            code: "ACCOUNT_BLOCKED",
            message:
                "Your account has been blocked. Please contact support."
        });
    }

    issueAuthToken(res, user._id);

    res.status(200).json({
        message: "Login successful",
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email
        }
    });
}

function logoutUser(req, res) {
    clearAuthCookie(res);

    return res.status(200).json({
        success: true,
        message: "Logout successful"
    });
}

async function registerFoodPartner(req, res) {
    const { name, email, password } = req.body;

    const isAccontAlreadyExist = await foodPartnerModel.findOne({ email });
    if (isAccontAlreadyExist) {
        return res.status(400).json({
            message: "Food Partner already exists"
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const foodPartner = await foodPartnerModel.create({
        name,
        email,
        password: hashedPassword,
        status: "pending"
    });

    issueAuthToken(res, foodPartner._id);

    res.status(201).json({
        message: "Food Partner registered successfully",
        foodPartner: {
            _id: foodPartner._id,
            name: foodPartner.name,
            email: foodPartner.email
        }
    });
}

async function loginFoodPartner(req, res) {
    const { email, password } = req.body;
    const foodPartner = await foodPartnerModel.findOne({ email });
    if (!foodPartner) {
        return res.status(200).json({
            success: false,
            code: "PARTNER_NOT_FOUND",
            message: "You are not registered as a FoodKart food partner. Please register first."
        });
    }
    const isPasswordValid = await bcrypt.compare(password, foodPartner.password);
    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        });
    }

    const partnerStatus =
        foodPartner.status || "approved";

    if (partnerStatus === "pending") {
        return res.status(403).json({
            success: false,
            code: "PARTNER_PENDING",
            message:
                "Your restaurant is waiting for admin approval."
        });
    }

    if (partnerStatus !== "approved") {
        return res.status(403).json({
            success: false,
            code: "PARTNER_SUSPENDED",
            message:
                "Your restaurant account is restricted. Please contact support."
        });
    }

    issueAuthToken(res, foodPartner._id);
    res.status(200).json({
        message: "Login successful",
        foodPartner: {
            _id: foodPartner._id,
            name: foodPartner.name,
            email: foodPartner.email
        }
    });
}

function logoutFoodPartner(req, res) {
    clearAuthCookie(res);
    res.status(200).json({
        message: "Logout successful"
    });

}

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    registerFoodPartner,
    loginFoodPartner,
    logoutFoodPartner
}