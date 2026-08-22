import { createuser,loginuser } from "../Controller/usercontroller.js"
import express  from "express"

const router = express.Router()
router.post('/',createuser)
router.post('/login',loginuser)


export default router