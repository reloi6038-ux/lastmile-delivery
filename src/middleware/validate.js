// src/middleware/validate.js
// Runs express-validator chains and returns 400 with field errors if any fail.

const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

function validate(chains = []) {
  return [
    ...chains,
    function runner(req, res, next) {
      const result = validationResult(req);
      if (result.isEmpty()) return next();
      const errors = result.array({ onlyFirstError: true }).map((e) => ({
        field: e.path,
        message: e.msg,
      }));
      return next(AppError.badRequest("Validation failed", errors));
    },
  ];
}

module.exports = validate;