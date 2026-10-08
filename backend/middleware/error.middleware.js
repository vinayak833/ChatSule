import { ApiError } from "../utils/errors.js";
function errorMiddleware(err, req, res, next) {
  if (err.name === "ZodError" || err.issues) {
    const issues = err.issues || [];
    const formattedMessage = issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    return res.status(400).json({
      success: false,
      message: `Validation Error: ${formattedMessage || err.message}`,
      errors: issues
    });
  }

  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message = err.message || "Internal Server Error";
  const errors = err instanceof ApiError ? err.errors : [];
  if (statusCode === 500) {
    console.error("💥 Server Error:", err);
  }
  res.status(statusCode).json({
    success: false,
    message,
    errors,
    stack: true ? err.stack : void 0
  });
}
export {
  errorMiddleware
};
