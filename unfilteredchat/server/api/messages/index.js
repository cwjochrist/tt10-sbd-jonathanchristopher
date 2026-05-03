import connectToDatabase, { getMessageModel } from "../_db.js";

const setCors = (res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
};

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  await connectToDatabase();
  const Message = getMessageModel();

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
      const { username, text } = body || {};
      if (!username || !text) {
        return res.status(400).json({ error: "username and text are required" });
      }

      const message = await Message.create({
        username: String(username).trim(),
        text: String(text).trim()
      });

      return res.status(201).json(message);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Server error" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
