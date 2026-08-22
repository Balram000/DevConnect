import { createuser,loginuser,getCurrentUser } from "../Controller/usercontroller.js"
import express  from "express"
import { authMiddleware } from "../Middleware/authMiddleware.js"

const router = express.Router()
router.post('/',createuser)
router.post('/login',loginuser)
router.get("/me", authMiddleware, getCurrentUser);


export default router