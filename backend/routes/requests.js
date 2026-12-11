const express = require("express");
const pool = require("../db");
const fs = require("fs");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const STATUSES = ["Pending", "In Progress", "Resolved"];
const PRIORITIES = [1, 2, 3];

const upload = require("../uploads/upload");

// SELECT TICKET QUERY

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
    JOIN category AS c
        ON c.category_id = t.category_id
    JOIN user AS u
        ON u.user_id = t.user_id
    LEFT JOIN photo AS p
        ON p.photo_id = t.photo_id
`;

// If a request fails after multer already saved its photo, delete that photo again
function removeUpload(req) {
    if (req.file) fs.unlink(req.file.path, () => {});
}

// VALIDATION FUNCTION

function validate(body = {}, userId) {
    const title = (body.title || "").trim();
    const location = (body.location || "").trim();
    const description = (body.description || "").trim();

    const status = body.status || "Pending";
    const priority_id = Number(body.priority_id || 1);
    const category_id = Number(body.category_id);
    const user_id = Number(userId);

    if (!title || !location) {
        return { error: "Title and location are required" };
    }

    if (title.length > 100) {
        return { error: "Title is too long (max 100)" };
    }

    if (location.length > 200) {
        return { error: "Location is too long (max 200)" };
    }

    if (!STATUSES.includes(status)) {
        return { error: "Invalid status" };
    }

    if (!PRIORITIES.includes(priority_id)) {
        return { error: "Invalid priority" };
    }

    if (!Number.isInteger(category_id) || category_id < 1) {
        return { error: "Choose a category" };
    }

    if (!Number.isInteger(user_id) || user_id < 1) {
        return { error: "Invalid user ID" };
    }

    return {
        data: { title, location, description, status, priority_id, category_id, user_id }
    };
}

// CREATE (with an optional photo)
// POST /

router.post("/", requireAuth, upload.single("photo"), async (req, res) => {

    const user_id = req.user.user_id;

    const { error, data } = validate(req.body, user_id);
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
            "INSERT INTO ticket (title, description, location, status, priority_id, category_id, user_id, photo_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [data.title, data.description, data.location, data.status, data.priority_id, data.category_id, data.user_id, photoId]
        );

        const [rows] = await pool.query(SELECT_REQUEST + " WHERE t.ticket_id = ?", [result.insertId]);
        res.status(201).json(rows[0]);
    } catch (err) {
        removeUpload(req);
        console.error("Create Ticket Error:", err);
        res.status(500).json({ error: "Could not create ticket" });
    }
});

// GET ALL TICKETS

router.get("/", requireAuth, async (req, res) => {
    try {
        const isAdmin =
            String(req.user.role).toLowerCase() === "admin";

        let sql = SELECT_REQUEST;
        const params = [];

        if (!isAdmin) {
            sql += " WHERE t.user_id = ?";
            params.push(req.user.user_id);
        }

        sql += " ORDER BY t.ticket_id DESC";

        const [rows] = await pool.query(sql, params);

        res.json(rows);

    } catch (error) {
        console.error("Get Tickets Error:", error);

        res.status(500).json({
            error: "Could not load tickets"
        });
    }
});

// GET TICKET BY ID
// GET /:id

// GET TICKET BY ID
router.get("/:id", requireAuth, async (req, res) => {
    try {
        const [rows] = await pool.query(
            SELECT_REQUEST + " WHERE t.ticket_id = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: "Ticket not found" });
        }
        if (!isAdmin(req.user) && rows[0].user_id !== req.user.user_id) {
            return res.status(403).json({ error: "Not allowed" });
        }

        res.json(rows[0]);
    } catch (err) {
        console.error("Get Ticket Error:", err);
        res.status(500).json({ error: "Could not load ticket" });
    }
});

// UPDATE: the owner can edit their own Pending ticket; an admin can edit any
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
        const admin = isAdmin(req.user);

        if (!admin && (ticket.user_id !== req.user.user_id || ticket.status !== "Pending")) {
            removeUpload(req);
            return res.status(403).json({ error: "You can only edit your own pending requests" });
        }

        const { error, data } = validate(req.body, ticket.user_id);
        if (error) {
            removeUpload(req);
            return res.status(400).json({ error });
        }

        if (!admin) data.status = ticket.status; // users cannot change status

        const fields = [data.title, data.description, data.location, data.status, data.priority_id, data.category_id];
        let sql = "UPDATE ticket SET title = ?, description = ?, location = ?, status = ?, priority_id = ?, category_id = ?";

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

// DELETE: owner or admin
router.delete("/:id", requireAuth, async (req, res) => {
    try {
        const [found] = await pool.query(
            "SELECT user_id FROM ticket WHERE ticket_id = ?",
            [req.params.id]
        );

        if (found.length === 0) {
            return res.status(404).json({ error: "Ticket not found" });
        }
        if (!isAdmin(req.user) && found[0].user_id !== req.user.user_id) {
            return res.status(403).json({ error: "Not allowed" });
        }

        await pool.query("DELETE FROM ticket WHERE ticket_id = ?", [req.params.id]);
        res.status(204).end();
    } catch (err) {
        console.error("Delete Ticket Error:", err);
        res.status(500).json({ error: "Could not delete ticket" });
    }
});

module.exports = router;