import { createuser } from "../Controller/usercontroller.js"
import express  from "express"

const router = express.Router()

router.post('/',createuser)

export default router