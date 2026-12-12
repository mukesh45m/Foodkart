require("dotenv").config();
console.log("JWT_SECRET loaded:", Boolean(process.env.JWT_SECRET));

const app = require("./src/app");
const connectDB = require("./src/db/db");

async function startServer() {
    try {
        await connectDB();

        const port = process.env.PORT || 3000;

        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    } catch (error) {
        console.error("Server startup error:", error.message);
    }
}

startServer();
