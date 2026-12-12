const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const path = require("path");

const adminModel = require("../src/models/admin.model");

// Load environment variables
dotenv.config({
    path: path.join(__dirname, "../.env")
});

async function createAdmin() {
    try {
        // Read credentials from .env
        const {
            MONGODB_URI,
            ADMIN_NAME,
            ADMIN_EMAIL,
            ADMIN_PASSWORD
        } = process.env;

        // Check required environment variables
        if (
            !MONGODB_URI ||
            !ADMIN_NAME?.trim() ||
            !ADMIN_EMAIL ||
            !ADMIN_PASSWORD
        ) {
            throw new Error("Required environment variables are missing");
        }

        // Password validation
        if (
            ADMIN_PASSWORD.length < 12 ||
            Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72
        ) {
            throw new Error("Password must be at least 12 characters and at most 72 bytes");
        }

        // Normalize email
        const email = ADMIN_EMAIL.trim().toLowerCase();

        // Validate email
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Invalid admin email");
        }

        // Connect to MongoDB
        await mongoose.connect(MONGODB_URI);

        console.log("MongoDB connected successfully");

        // Initialize admin model
        await adminModel.init();

        // Check if admin already exists
        const existingAdmin = await adminModel.findOne({ email });

        if (existingAdmin) {
            console.log("Admin account already exists");
            return;
        }

        // Hash password from .env
        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

        // Create admin account
        const admin = await adminModel.create({
            fullName: ADMIN_NAME.trim(),
            email,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });

        console.log("Admin created successfully");
        console.log("Admin ID:", admin._id);
        console.log("Admin Email:", admin.email);

    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
        console.log("Database connection closed");
    }
}

createAdmin();