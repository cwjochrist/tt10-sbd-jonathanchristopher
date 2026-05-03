import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export const getAuthPayload = (req) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7);
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

export const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      username: user.username
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

export const normalizeUsername = (value) => String(value || "").trim();

export const isValidUsername = (value) => /^[a-zA-Z0-9_.-]{3,32}$/.test(value);

export const isValidPassword = (value) => value.length >= 6 && value.length <= 128;

export const cleanMessage = (value) => String(value || "").trim();
