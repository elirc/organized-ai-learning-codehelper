import rateLimit from "express-rate-limit";

export const chatRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many chat requests, please try again shortly." }
});
