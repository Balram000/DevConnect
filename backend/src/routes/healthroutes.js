import { healthcheak } from "../Controller/healthcontroller.js";

import express from "express"


const route = express.Router()

 route.get("/health" ,healthcheak)
   
export default route 
