require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const pool = require("./db");
const session = require("express-session");

const authRouter = require("./middleware/auth");
const adminRouter = require("./routes/admin");
const requestsRouter = require("./routes/requests");
const categoriesRouter = require("./routes/categories");

const app = express();

const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true
}));

app.use(session({
    secret: process.env.SESSION_SECRET || "change-me",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 8 }
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

app.get("/", (req, res) => {
    res.send("RepairSense API is running");
});

app.get("/api/health/db", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.json({
            status: "success",
            message: "MySQL database connected"
        });
    } catch (error) {
        console.error("Database Error:", error);

        res.status(500).json({
            status: "error",
            message: "Database connection failed"
        });
    }
});

app.use("/api/requests", requestsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use((err, req, res, next) => {
    console.error("Server Error:", err);

    res.status(400).json({
        error: err.message || "Request failed"
    });
});

app.listen(PORT, () => {
    console.log(
        `RepairSense API running at http://localhost:${PORT}`
    );
});
