const buckets = new Map();

const getKey = (req, routeKey) => {
  const forwarded = req.headers["x-forwarded-for"] || "";
  const ip = forwarded.split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
  return `${routeKey}:${ip}`;
};

export const checkRateLimit = (req, routeKey, windowMs, max) => {
  const key = getKey(req, routeKey);
  const now = Date.now();
  const entry = buckets.get(key) || { start: now, count: 0 };

  if (now - entry.start > windowMs) {
    entry.start = now;
    entry.count = 0;
  }

  entry.count += 1;
  buckets.set(key, entry);

  if (entry.count > max) {
    const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
    return { allowed: false, retryAfter };
  }

  return { allowed: true, retryAfter: 0 };
};
