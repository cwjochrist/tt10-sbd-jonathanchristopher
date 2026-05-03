import bcrypt from "bcryptjs";
import connectToDatabase, { getUserModel } from "../_db.js";
import { normalizeUsername, signToken } from "../_auth.js";
import { checkRateLimit } from "../_rateLimit.js";

const setCors = (res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
};

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const rate = checkRateLimit(req, "login", 15 * 60 * 1000, 30);
    if (!rate.allowed) {
      res.setHeader("Retry-After", rate.retryAfter);
      return res.status(429).json({ error: "Too many attempts, try again later" });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { username, password } = body || {};
    const cleanUsername = normalizeUsername(username);
    const cleanPassword = String(password || "");

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({ error: "username and password are required" });
    }

    await connectToDatabase();
    const User = getUserModel();

    const usernameLower = cleanUsername.toLowerCase();
    const user = await User.findOne({
      $or: [{ usernameLower }, { username: cleanUsername }]
    });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const match = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: { id: user._id.toString(), username: user.username }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
