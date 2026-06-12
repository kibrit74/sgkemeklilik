export default function errorHandlerMiddleware(err, req, res, next) {
  const statusCode = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";
  
  console.error(`[API Error] ${req.method} ${req.url} - Status: ${statusCode} - Message: ${err.message}`);
  if (err.stack && !isProd) {
    console.error(err.stack);
  }

  // Prevent Express from continuing to send default HTML responses on error
  if (res.headersSent) {
    return next(err);
  }

  res.status(statusCode).json({
    ok: false,
    error: err.message || "Sunucu tarafında beklenmedik bir hata oluştu.",
    ...(isProd ? {} : { stack: err.stack })
  });
}
