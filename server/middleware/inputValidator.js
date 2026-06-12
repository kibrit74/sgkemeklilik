export function validateBody(schema) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = {};

    for (const [key, rules] of Object.entries(schema)) {
      const val = body[key];
      
      // Check required
      if (rules.required && (val === undefined || val === null || val === "")) {
        errors[key] = `${key} alanı zorunludur.`;
        continue;
      }

      if (val !== undefined && val !== null && val !== "") {
        // Check type
        if (rules.type && typeof val !== rules.type) {
          errors[key] = `${key} alanı ${rules.type} tipinde olmalıdır.`;
          continue;
        }

        // Custom validation function
        if (rules.validate && !rules.validate(val)) {
          errors[key] = rules.message || `${key} alanı geçersizdir.`;
          continue;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: "Girdi doğrulama hatası.", details: errors });
      return;
    }

    next();
  };
}
