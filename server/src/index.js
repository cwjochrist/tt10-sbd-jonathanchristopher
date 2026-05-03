import bcrypt from "bcryptjs";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in environment.");
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  });

const messageSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    }
  },
  {
    timestamps: true
  }
);

const Message = mongoose.model("Message", messageSchema);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
      unique: true
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    passwordHash: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      username: user.username
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized" });
  }
};

const normalizeUsername = (value) => String(value || "").trim();

const isValidUsername = (value) => /^[a-zA-Z0-9_.-]{3,32}$/.test(value);

const isValidPassword = (value) => value.length >= 6 && value.length <= 128;

const cleanMessage = (value) => String(value || "").trim();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, try again later" }
});

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(helmet());
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/auth/register", authLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const cleanUsername = normalizeUsername(username);
    const cleanPassword = String(password || "");

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({ error: "username and password are required" });
    }

    if (!isValidUsername(cleanUsername) || !isValidPassword(cleanPassword)) {
      return res.status(400).json({ error: "Invalid username or password" });
    }

    const usernameLower = cleanUsername.toLowerCase();
    const existing = await User.findOne({ usernameLower }).lean();
    if (existing) {
      return res.status(409).json({ error: "Username already taken" });
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);
    const user = await User.create({
      username: cleanUsername,
      usernameLower,
      passwordHash
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user._id.toString(), username: user.username }
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/login", authLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const cleanUsername = normalizeUsername(username);
    const cleanPassword = String(password || "");

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({ error: "username and password are required" });
    }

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
    res.json({ token, user: { id: user._id.toString(), username: user.username } });
  } catch (error) {
    next(error);
  }
});

app.get("/api/messages", authMiddleware, async (req, res, next) => {
  try {
    const limitRaw = Number.parseInt(req.query.limit, 10) || 50;
    const limit = Math.min(Math.max(limitRaw, 1), 200);
    const messages = await Message.find()
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
    res.json(messages);
  } catch (error) {
    next(error);
  }
});

app.post("/api/messages", authMiddleware, async (req, res, next) => {
  try {
    const { text } = req.body || {};
    const cleanText = cleanMessage(text);
    if (!cleanText) {
      return res.status(400).json({ error: "text is required" });
    }

    if (cleanText.length > 500) {
      return res.status(400).json({ error: "Message is too long" });
    }

    const message = await Message.create({
      username: String(req.user.username).trim(),
      text: cleanText
    });

    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/messages/:id", authMiddleware, async (req, res, next) => {
  try {
    const deleted = await Message.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Message not found" });
    }

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  if (err && err.code === 11000) {
    return res.status(409).json({ error: "Username already taken" });
  }
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
