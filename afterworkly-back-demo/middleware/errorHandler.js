const { AppError, ErrorMessages, AppException } = require('../utils/errors');

module.exports = (err, req , res, next) => {

  const isAppException = err instanceof AppException;
  const errorCode = isAppException ? err.code : AppError.UNKNOWN_ERROR;
  const status = isAppException ? err.status : 500;
  const message = isAppException ? err.message || ErrorMessages[errorCode] : ErrorMessages[AppError.UNKNOWN_ERROR];

  const traceId = Date.now();


  console.error(`[${traceId}] - Caught error:`, err);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }


  const errorResponse = {
    traceId,
    error: errorCode,
    message,
    status,
  };

  if (isAppException && err.details) {
    errorResponse.details = err.details;
  }

  res.status(status).json(errorResponse);
};
