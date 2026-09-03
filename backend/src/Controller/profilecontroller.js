import Profile from "../models/profile.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createProfile = asyncHandler(async (req, res) => {
  const {
    bio,
    skills,
    avatar,
    github,
    portfolio,
    location,
    experience,
  } = req.body;

  // Check if profile already exists
  const existingProfile = await Profile.findOne({
    user: req.user.userId,
  });

  if (existingProfile) {
    throw new ApiError(409, "Profile already exists");
  }

  // Create profile
  const profile = await Profile.create({
    user: req.user.userId,
    bio,
    skills,
    avatar,
    github,
    portfolio,
    location,
    experience,
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      "Profile created successfully",
      profile
    )
  );
});

