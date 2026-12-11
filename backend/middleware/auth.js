const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const SIGNUP_ROLES = ["Student", "Faculty"]; // admin can never be chosen at signup

router.post("/signup", async (req, res) => {
    try {
        const full_name = (req.body.name || "").trim();
        const email = (req.body.email || "").trim().toLowerCase();
        const password = req.body.password || "";
        const role = req.body.role;
        const department = (req.body.department || "").trim();

        if (!full_name || !email) {
            return res.status(400).json({ error: "Name and email are required" });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: "Password must be at least 8 characters" });
        }
        if (!SIGNUP_ROLES.includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        const [exists] = await pool.query("SELECT user_id FROM user WHERE email = ?", [email]);
        if (exists.length > 0) {
            return res.status(409).json({ error: "Email already registered" });
        }

        const hash = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            "INSERT INTO user (full_name, email, password_hash, role, department) VALUES (?, ?, ?, ?, ?)",
            [full_name, email, hash, role, department]
        );

        req.session.userId = result.insertId;
        res.status(201).json({ user_id: result.insertId, full_name, email, role, department });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ error: "Could not create account" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = (req.body.email || "").trim().toLowerCase();
        const password = req.body.password || "";

        const [rows] = await pool.query(
            "SELECT user_id, full_name, email, role, department, password_hash FROM user WHERE email = ?",
            [email]
        );

        const user = rows[0];
        if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: "Incorrect email or password" });
        }

        req.session.userId = user.user_id;
        delete user.password_hash;
        res.json(user);
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ error: "Could not log in" });
    }
});

router.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.status(204).end();
    });
});

router.get("/me", requireAuth, (req, res) => {
    res.json(req.user);
});

module.exports = router;