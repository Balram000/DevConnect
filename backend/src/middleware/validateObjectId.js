import mongoose from 'mongoose';
import ApiResponse from '../utils/ApiResponse.js';

export const validateObjectId = (...paramNames) => {
  return (req, res, next) => {
    for (const param of paramNames) {
      const val = req.params[param];
      if (val && !mongoose.Types.ObjectId.isValid(val)) {
        return res.status(400).json(new ApiResponse(400, null, `Invalid ${param} format`));
      }
    }
    return next();
  };
};
