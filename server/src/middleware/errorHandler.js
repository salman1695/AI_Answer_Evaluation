exports.notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

exports.errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(err.status || statusCode);
  res.json({ message: err.message || 'Server error', stack: process.env.NODE_ENV === 'production' ? '🥞' : err.stack });
};
