const express = require("express");
const path = require("path");
const fs = require("fs");
const pool = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const upload = require("../uploads/upload");

const router = express.Router();

const STATUSES = ["Pending", "In Progress", "Resolved"];
const PRIORITIES = [1, 2, 3];

const SELECT_REQUEST = `
    SELECT
        t.ticket_id,
        t.title,
        t.description,
        t.location,
        t.status,
        t.priority_id,
        t.category_id,
        t.user_id,
        u.full_name,
        u.role,
        u.department,
        c.category_name AS category,
        p.photo_name AS photo,
        t.created_at
    FROM ticket AS t
    JOIN category AS c ON c.category_id = t.category_id
    JOIN user AS u ON u.user_id = t.user_id
    LEFT JOIN photo AS p ON p.photo_id = t.photo_id
`;

function isAdmin(user) {
    return String(user.role).toLowerCase() === "admin";
}

function removeUpload(req) {
    if (req.file) fs.unlink(req.file.path, () => {});
}

function validate(body = {}) {
    const title = (body.title || "").trim();
    const location = (body.location || "").trim();
    const description = (body.description || "").trim();
    const priority_id = Number(body.priority_id || 1);
    const category_id = Number(body.category_id);

    if (!title || !location) return { error: "Title and location are required" };
    if (title.length > 100) return { error: "Title is too long (max 100)" };
    if (location.length > 200) return { error: "Location is too long (max 200)" };
    if (!PRIORITIES.includes(priority_id)) return { error: "Invalid priority" };
    if (!Number.isInteger(category_id) || category_id < 1) return { error: "Choose a category" };

    return { data: { title, location, description, priority_id, category_id } };
}

// CREATE
router.post("/", requireAuth, upload.single("photo"), async (req, res) => {
    const { error, data } = validate(req.body);
    if (error) {
        removeUpload(req);
        return res.status(400).json({ error });
    }

    try {
        let photoId = null;

        if (req.file) {
            const [photoResult] = await pool.query(
                "INSERT INTO photo (photo_name) VALUES (?)",
                [req.file.filename]
            );
            photoId = photoResult.insertId;
        }

        const [result] = await pool.query(
            "INSERT INTO ticket (title, description, location, status, priority_id, category_id, user_id, photo_id) VALUES (?, ?, ?, 'Pending', ?, ?, ?, ?)",
            [data.title, data.description, data.location, data.priority_id, data.category_id, req.user.user_id, photoId]
        );

        await pool.query(
            "INSERT INTO ticket_history (ticket_id, user_id, old_status, new_status, remarks, created_at) VALUES (?, ?, NULL, 'Pending', 'Request submitted', NOW())",
            [result.insertId, req.user.user_id]
        );

        const [rows] = await pool.query(SELECT_REQUEST + " WHERE t.ticket_id = ?", [result.insertId]);
        res.status(201).json(rows[0]);
    } catch (err) {
        removeUpload(req);
        console.error("Create Ticket Error:", err);
        res.status(500).json({ error: "Could not create ticket" });
    }
});

// LIST: admin sees all, everyone else sees only their own
router.get("/", requireAuth, async (req, res) => {
    try {
        let sql = SELECT_REQUEST;
        const params = [];

        if (!isAdmin(req.user)) {
            sql += " WHERE t.user_id = ?";
            params.push(req.user.user_id);
        }

        sql += " ORDER BY t.ticket_id DESC";
        const [rows] = await pool.query(sql, params);
        res.json(rows);
    } catch (err) {
        console.error("Get Tickets Error:", err);
        res.status(500).json({ error: "Could not load tickets" });
    }
});

// ONE TICKET
router.get("/:id", requireAuth, async (req, res) => {
    try {
        const [rows] = await pool.query(SELECT_REQUEST + " WHERE t.ticket_id = ?", [req.params.id]);

        if (rows.length === 0) return res.status(404).json({ error: "Ticket not found" });
        if (!isAdmin(req.user) && rows[0].user_id !== req.user.user_id) {
            return res.status(403).json({ error: "Not allowed" });
        }

        res.json(rows[0]);
    } catch (err) {
        console.error("Get Ticket Error:", err);
        res.status(500).json({ error: "Could not load ticket" });
    }
});

// EDIT DETAILS: owner (only while Pending) or admin. Status is NOT changed here.
router.put("/:id", requireAuth, upload.single("photo"), async (req, res) => {
    try {
        const [existing] = await pool.query(
            "SELECT user_id, status FROM ticket WHERE ticket_id = ?",
            [req.params.id]
        );

        if (existing.length === 0) {
            removeUpload(req);
            return res.status(404).json({ error: "Ticket not found" });
        }

        const ticket = existing[0];

        if (!isAdmin(req.user) && (ticket.user_id !== req.user.user_id || ticket.status !== "Pending")) {
            removeUpload(req);
            return res.status(403).json({ error: "You can only edit your own pending requests" });
        }

        const { error, data } = validate(req.body);
        if (error) {
            removeUpload(req);
            return res.status(400).json({ error });
        }

        const fields = [data.title, data.description, data.location, data.priority_id, data.category_id];
        let sql = "UPDATE ticket SET title = ?, description = ?, location = ?, priority_id = ?, category_id = ?";

        if (req.file) {
            const [photoResult] = await pool.query(
                "INSERT INTO photo (photo_name) VALUES (?)",
                [req.file.filename]
            );
            sql += ", photo_id = ?";
            fields.push(photoResult.insertId);
        }

        sql += " WHERE ticket_id = ?";
        fields.push(req.params.id);
        await pool.query(sql, fields);

        const [rows] = await pool.query(SELECT_REQUEST + " WHERE t.ticket_id = ?", [req.params.id]);
        res.json(rows[0]);
    } catch (err) {
        removeUpload(req);
        console.error("Update Ticket Error:", err);
        res.status(500).json({ error: "Could not update ticket" });
    }
});

// CHANGE STATUS (admin only) and write ticket_history
router.patch("/:id/status", requireAuth, requireAdmin, async (req, res) => {
    const status = req.body.status;
    const remarks = (req.body.remarks || "").trim() || null;

    if (!STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
    }

    const conn = await pool.getConnection();
    try {
        const [found] = await conn.query("SELECT status FROM ticket WHERE ticket_id = ?", [req.params.id]);
        if (found.length === 0) {
            return res.status(404).json({ error: "Ticket not found" });
        }

        const oldStatus = found[0].status;

        if (oldStatus !== status) {
            await conn.beginTransaction();
            await conn.query("UPDATE ticket SET status = ? WHERE ticket_id = ?", [status, req.params.id]);
            await conn.query(
                "INSERT INTO ticket_history (ticket_id, user_id, old_status, new_status, remarks, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
                [req.params.id, req.user.user_id, oldStatus, status, remarks]
            );
            await conn.commit();
        }

        const [rows] = await pool.query(SELECT_REQUEST + " WHERE t.ticket_id = ?", [req.params.id]);
        res.json(rows[0]);
    } catch (err) {
        await conn.rollback().catch(() => {});
        console.error("Status Error:", err);
        res.status(500).json({ error: "Could not update status" });
    } finally {
        conn.release();
    }
});

// DELETE: owner or admin. Removes history, ticket, photo row and image file.
router.delete("/:id", requireAuth, async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const [found] = await conn.query(
            `SELECT t.user_id, t.photo_id, p.photo_name
             FROM ticket AS t
             LEFT JOIN photo AS p ON p.photo_id = t.photo_id
             WHERE t.ticket_id = ?`,
            [req.params.id]
        );

        if (found.length === 0) return res.status(404).json({ error: "Ticket not found" });

        const ticket = found[0];
        if (!isAdmin(req.user) && ticket.user_id !== req.user.user_id) {
            return res.status(403).json({ error: "Not allowed" });
        }

        await conn.beginTransaction();
        await conn.query("DELETE FROM ticket_history WHERE ticket_id = ?", [req.params.id]);
        await conn.query("DELETE FROM ticket WHERE ticket_id = ?", [req.params.id]);
        if (ticket.photo_id) {
            await conn.query("DELETE FROM photo WHERE photo_id = ?", [ticket.photo_id]);
        }
        await conn.commit();

        if (ticket.photo_name) {
            fs.unlink(path.join(__dirname, "..", "uploads", ticket.photo_name), () => {});
        }

        res.status(204).end();
    } catch (err) {
        await conn.rollback().catch(() => {});
        console.error("Delete Ticket Error:", err);
        res.status(500).json({ error: "Could not delete ticket" });
    } finally {
        conn.release();
    }
});

module.exports = router;
