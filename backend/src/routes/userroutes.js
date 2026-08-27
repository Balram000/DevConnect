import { createuser,loginuser,getCurrentUser ,logoutUser} from "../Controller/usercontroller.js"
import express  from "express"
import { authMiddleware } from "../Middleware/authMiddleware.js"
import { validate } from "../Controller/usercontroller.js"
import { registerSchema , loginSchema,} from "../validators/user.validator.js"

const router = express.Router()
router.post(
    "/",
    validate(registerSchema),
    createuser
  );
  router.post(
    "/login",
    validate(loginSchema),
    loginuser
  );

  router.post(
    "/logout",
    authMiddleware,
    logoutUser
  );


router.get("/me", authMiddleware, getCurrentUser);


export default router