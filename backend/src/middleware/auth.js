import jwt from 'jsonwebtoken';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json(new ApiResponse(401, null, 'Not authorized, no token'));
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json(new ApiResponse(401, null, 'Not authorized, no token'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password +tokenVersion');

    if (!user) {
      return res.status(401).json(new ApiResponse(401, null, 'Not authorized, user not found'));
    }

    if (user.isSuspended) {
      return res.status(403).json(new ApiResponse(403, null, 'Your account has been suspended'));
    }

    const tokenVersionInJwt = typeof decoded.tv === 'number' ? decoded.tv : 0;
    const currentTokenVersion = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
    if (tokenVersionInJwt !== currentTokenVersion) {
      return res.status(401).json(new ApiResponse(401, null, 'Session expired, please sign in again'));
    }

    user.tokenVersion = undefined;
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json(new ApiResponse(401, null, 'Not authorized, token failed'));
  }
};

export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json(new ApiResponse(403, null, 'Not authorized as admin'));
};
