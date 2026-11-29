const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

module.exports = function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError(400, errors.array()[0].msg));
  }
  return next();
};
