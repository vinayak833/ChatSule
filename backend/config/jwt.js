import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error("FATAL: JWT_SECRET environment variable is missing. Set JWT_SECRET in your environment or .env file.");
}

const JWT_CONFIG = {
  secret: process.env.JWT_SECRET,
  expiresIn: "7d"
};

function signToken(userId) {
  return jwt.sign({ id: userId }, JWT_CONFIG.secret, { expiresIn: JWT_CONFIG.expiresIn });
}

export {
  JWT_CONFIG,
  signToken
};

