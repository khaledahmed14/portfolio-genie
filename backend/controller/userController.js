const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const User = require("../model/userModel");

// GET /me
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return next(new AppError("User not found", 404));

    return sendResponse(res, 200, "User profile fetched", user);
  } catch (error) {
    return next(error);
  }
};

// PUT /update-profile  (body already validated: name and/or githubUrl)
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.user.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!user) return next(new AppError("User not found", 404));

    return sendResponse(res, 200, "User profile updated successfully", user);
  } catch (error) {
    return next(error);
  }
};

// GET /  (admin only)  supports ?page=1&limit=20 (limit max 100)
const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    const users = await User.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return sendResponse(res, 200, "Users fetched successfully", users);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMe,
  updateProfile,
  getAllUsers,
};
