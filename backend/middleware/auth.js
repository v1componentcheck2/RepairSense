
const pool = require("../db");

// Check if the user is logged in
async function requireAuth(req, res, next) {
    try {
        const userId = req.session?.userId;

        if (!userId) {
            return res.status(401).json({
                error: "Please log in first"
            });
        }

        const [rows] = await pool.query(
            `SELECT
                user_id,
                full_name,
                email,
                role,
                department
             FROM user
             WHERE user_id = ?`,
            [userId]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                error: "Account not found"
            });
        }

        req.user = rows[0];

        next();

    } catch (error) {
        console.error("Authentication Error:", error);

        res.status(500).json({
            error: "Authentication failed"
        });
    }
}

// Check if the logged-in user is an admin
function requireAdmin(req, res, next) {
    if (
        !req.user ||
        String(req.user.role).toLowerCase() !== "admin"
    ) {
        return res.status(403).json({
            error: "Admin access required"
        });
    }

    next();
}

module.exports = {
    requireAuth,
    requireAdmin
};
