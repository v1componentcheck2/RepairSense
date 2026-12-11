
const multer = require("multer");
const { randomUUID } = require("crypto");

const allowedTypes = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
};

const storage = multer.diskStorage({
    destination: __dirname,

    filename: (req, file, cb) => {
        const unique = randomUUID();

        cb(null, unique + allowedTypes[file.mimetype]);
    },
});

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (allowedTypes[file.mimetype]) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed"));
        }
    },
});

module.exports = upload;
