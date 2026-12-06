const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizationMiddleware");
const validate = require("../middlewares/validateMiddleware");
const { updateProfileSchema } = require("../validators/userValidator");

const { getMe, updateProfile, getAllUsers } = require("../controller/userController");

const router = express.Router();

// Get current user profile
router.get("/me", authMiddleware, getMe);

// Update current user profile
router.put("/update-profile", authMiddleware, validate(updateProfileSchema), updateProfile);

// Get all users (Admin only)
router.get("/", authMiddleware, authorize("admin"), getAllUsers);

module.exports = router;
