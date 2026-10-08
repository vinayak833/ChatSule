import bcrypt from "bcryptjs";
import { DbService } from "../services/db.service.js";
import { ApiError } from "../utils/errors.js";
import { signToken } from "../config/jwt.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
const registerUser = async (req, res, next) => {
  try {
    const validated = registerSchema.parse(req.body);
    const { name, email, password, avatar } = validated;
    const existing = await DbService.findUserByEmail(email);
    if (existing) {
      throw new ApiError(400, "Email address is already in use.");
    }
    const user = await DbService.createUser(name, email, password, avatar);
    const token = signToken(user.id);
    res.status(201).json({
      success: true,
      user,
      token
    });
  } catch (err) {
    next(err);
  }
};
const loginUser = async (req, res, next) => {
  try {
    const validated = loginSchema.parse(req.body);
    const { email, password } = validated;
    const user = await DbService.findUserByEmail(email);
    if (!user) {
      throw new ApiError(401, "Invalid email or password.");
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw new ApiError(401, "Invalid email or password.");
    }
    const cleanUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      status: "online",
      lastSeen: (/* @__PURE__ */ new Date()).toISOString()
    };
    await DbService.updateUserStatus(user.id, "online");
    const token = signToken(user.id);
    res.json({
      success: true,
      user: cleanUser,
      token
    });
  } catch (err) {
    next(err);
  }
};
const getMe = async (req, res, next) => {
  try {
    res.json({
      success: true,
      user: req.user
    });
  } catch (err) {
    next(err);
  }
};
export {
  getMe,
  loginUser,
  registerUser
};
