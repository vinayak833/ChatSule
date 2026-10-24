import jwt from "jsonwebtoken";
import { ApiError } from "../utils/errors.js";
import { DbService } from "../services/db.service.js";
import { JWT_CONFIG } from "../config/jwt.js";

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Unauthorized. Missing or invalid authentication token.");
    }
    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_CONFIG.secret);
    } catch (err) {
      throw new ApiError(401, "Unauthorized. Token is invalid or expired.");
    }
    const user = await DbService.findUserById(decoded.id);
    if (!user) {
      throw new ApiError(401, "Unauthorized. User no longer exists.");
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export { authMiddleware };
