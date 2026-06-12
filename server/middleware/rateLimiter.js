const ipRequests = new Map();

// Clean up memory periodically to prevent leaks (every 5 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of ipRequests.entries()) {
    if (now > data.resetTime) {
      ipRequests.delete(ip);
    }
  }
}, 5 * 60 * 1000).unref();

export default function createRateLimiter({ 
  windowMs = 60000, 
  maxRequests = 30, 
  message = "Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin." 
} = {}) {
  return function rateLimiter(req, res, next) {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "anonymous";
    const now = Date.now();

    let clientData = ipRequests.get(ip);
    if (!clientData || now > clientData.resetTime) {
      clientData = {
        count: 0,
        resetTime: now + windowMs
      };
      ipRequests.set(ip, clientData);
    }

    clientData.count++;
    
    // Set standard RateLimit headers
    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, maxRequests - clientData.count));
    res.setHeader("X-RateLimit-Reset", Math.round(clientData.resetTime / 1000));

    if (clientData.count > maxRequests) {
      res.status(429).json({ error: message });
      return;
    }

    next();
  };
}
