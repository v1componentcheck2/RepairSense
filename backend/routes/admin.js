const express = require("express");
const pool = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const ROLES = ["Student", "Faculty", "admin"];

router.use(requireAuth, requireAdmin);

// All users with their ticket counts
router.get("/users", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT u.user_id, u.full_name, u.email, u.role, u.department,
                    COUNT(t.ticket_id) AS tickets
             FROM user AS u
             LEFT JOIN ticket AS t ON t.user_id = u.user_id
             GROUP BY u.user_id, u.full_name, u.email, u.role, u.department
             ORDER BY u.user_id`
        );
        res.json(rows);
    } catch (err) {
        console.error("Users Error:", err);
        res.status(500).json({ error: "Could not load users" });
    }
});

// Change a user's name, role or department
router.put("/users/:id", async (req, res) => {
    try {
        const full_name = (req.body.full_name || "").trim();
        const department = (req.body.department || "").trim();
        const role = req.body.role;

        if (!full_name) return res.status(400).json({ error: "Name is required" });
        if (!ROLES.includes(role)) return res.status(400).json({ error: "Invalid role" });

        if (Number(req.params.id) === req.user.user_id && role !== "admin") {
            return res.status(400).json({ error: "You cannot remove your own admin role" });
        }

        const [result] = await pool.query(
            "UPDATE user SET full_name = ?, role = ?, department = ? WHERE user_id = ?",
            [full_name, role, department, req.params.id]
        );

        if (result.affectedRows === 0) return res.status(404).json({ error: "User not found" });
        res.json({ ok: true });
    } catch (err) {
        console.error("Update User Error:", err);
        res.status(500).json({ error: "Could not update user" });
    }
});

// Delete a user (blocked if they own tickets or history)
router.delete("/users/:id", async (req, res) => {
    try {
        if (Number(req.params.id) === req.user.user_id) {
            return res.status(400).json({ error: "You cannot delete your own account" });
        }

        const [[t]] = await pool.query("SELECT COUNT(*) AS n FROM ticket WHERE user_id = ?", [req.params.id]);
        const [[h]] = await pool.query("SELECT COUNT(*) AS n FROM ticket_history WHERE user_id = ?", [req.params.id]);

        if (t.n > 0 || h.n > 0) {
            return res.status(409).json({ error: "This user has tickets or history and cannot be deleted" });
        }

        const [result] = await pool.query("DELETE FROM user WHERE user_id = ?", [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: "User not found" });

        res.status(204).end();
    } catch (err) {
        console.error("Delete User Error:", err);
        res.status(500).json({ error: "Could not delete user" });
    }
});

// Activity log = ticket_history
router.get("/history", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT h.history_id, h.ticket_id, t.title, h.old_status, h.new_status,
                    h.remarks, h.created_at, u.full_name AS changed_by
             FROM ticket_history AS h
             JOIN user AS u ON u.user_id = h.user_id
             LEFT JOIN ticket AS t ON t.ticket_id = h.ticket_id
             ORDER BY h.created_at DESC, h.history_id DESC
             LIMIT 200`
        );
        res.json(rows);
    } catch (err) {
        console.error("History Error:", err);
        res.status(500).json({ error: "Could not load history" });
    }
});

module.exports = router;