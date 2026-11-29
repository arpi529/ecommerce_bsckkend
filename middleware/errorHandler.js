const AppError = require('../utils/AppError');

module.exports = function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error';

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = error.message;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with that value already exists';
  } else if (!(error instanceof AppError) && statusCode === 500) {
    console.error(error);
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
    data: null
  });
};
