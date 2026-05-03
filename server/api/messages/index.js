import connectToDatabase, { getMessageModel } from "../_db.js";
import { cleanMessage, getAuthPayload } from "../_auth.js";

const setCors = (res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
};

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  await connectToDatabase();
  const Message = getMessageModel();
  const authPayload = getAuthPayload(req);

  if (!authPayload) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.method === "GET") {
    try {
      const limitRaw = Number.parseInt(req.query.limit, 10) || 50;
      const limit = Math.min(Math.max(limitRaw, 1), 200);
      const messages = await Message.find()
        .sort({ createdAt: 1 })
        .limit(limit)
        .lean();
      return res.status(200).json(messages);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Server error" });
    }
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { text } = body || {};
      const cleanText = cleanMessage(text);
      if (!cleanText) {
        return res.status(400).json({ error: "text is required" });
      }

      if (cleanText.length > 500) {
        return res.status(400).json({ error: "Message is too long" });
      }

      const message = await Message.create({
        username: String(authPayload.username).trim(),
        text: cleanText
      });

      return res.status(201).json(message);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Server error" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
