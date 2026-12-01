const sendResponse = require("../utils/sendResponse");

// Temporary in-memory users list
// TODO: Replace with Mongoose Model
const users = [];

// Get current user from temporary users list
const getCurrentUser = (req) => {
let user = users.find(
    (item) => String(item.id) === String(req.user.id)
);

if (!user) {
    user = {
    id: req.user.id,
    name: req.user.name || "",
    email: req.user.email,
    role: req.user.role || "user",
    githubUrl: "",
    };

    users.push(user);
}

return user;
};

// GET /me
const getMe = (req, res, next) => {
try {
    const user = getCurrentUser(req);

    const userData = { ...user };
    delete userData.password;

    return sendResponse(
    res,
    200,
    "User profile fetched",
    userData
    );
} catch (error) {
    next(error);
}
};

// UPDATE /update-profile
const updateProfile = (req, res, next) => {
try {
    const user = getCurrentUser(req);
    const { name, githubUrl, profileUrl } = req.body;

    if (name !== undefined) {
    user.name = name;
    }

    if (githubUrl !== undefined) {
    user.githubUrl = githubUrl;
    } else if (profileUrl !== undefined) {
    user.githubUrl = profileUrl;
    }

    const userData = { ...user };
    delete userData.password;

    return sendResponse(
    res,
    200,
    "User profile updated successfully",
    userData
    );
} catch (error) {
    next(error);
}
};

// GET /
const getAllUsers = (req, res, next) => {
try {
    const safeUsers = users.map((user) => {
    const safeUser = { ...user };
    delete safeUser.password;
    return safeUser;
    });

    return sendResponse(
    res,
    200,
    "Users fetched successfully",
    safeUsers
    );
} catch (error) {
    next(error);
}
};

module.exports = {
getMe,
updateProfile,
getAllUsers,
};
