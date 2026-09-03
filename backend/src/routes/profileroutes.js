import express from "express";

import { createProfile } from "../Controller/profilecontroller.js";
import { authMiddleware } from "../Middleware/authMiddleware.js";
import { validate } from "../Middleware/validate.middleware.js";

import {
  createProfileSchema,
} from "../validators/profile.validator.js";

const router = express.Router();

router.post("/", authMiddleware, validate(createProfileSchema), createProfile);

export default router;