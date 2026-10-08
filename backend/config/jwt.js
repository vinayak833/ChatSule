import jwt from "jsonwebtoken";
const JWT_CONFIG = {
  secret: process.env.JWT_SECRET || "super-secret-chat-key",
  expiresIn: "7d"
};
function signToken(userId) {
  return jwt.sign({ id: userId }, JWT_CONFIG.secret, { expiresIn: JWT_CONFIG.expiresIn });
}
export {
  JWT_CONFIG,
  signToken
};
