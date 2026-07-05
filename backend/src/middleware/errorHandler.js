import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
  logger.error('Error encountered in request: %o', err);

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  const isProd = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    success: false,
    error: err.message || 'Server Error',
    stack: isProd ? null : err.stack
  });
};

export default errorHandler;
