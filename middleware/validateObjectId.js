const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

module.exports = function validateObjectId(parameterName) {
  return function objectIdGuard(req, res, next) {
    if (!mongoose.isValidObjectId(req.params[parameterName])) {
      return next(new AppError(400, `Invalid ${parameterName}`));
    }
    return next();
  };
};
