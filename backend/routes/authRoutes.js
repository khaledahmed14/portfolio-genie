const express = require("express");
const authController = require("../controller/authController");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.post("/forgot-password", authController.forgotPassword);
router.post("/verify-passcode", authController.verifyPasscode);
router.post("/reset-password", authController.resetPassword);

module.exports = router;