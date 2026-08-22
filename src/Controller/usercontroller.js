import { json } from "express"
import  User from "../models/usermodel.js"
import bcrypt from "bcrypt"

export const createuser = async(req,res) => {
 const {name,email,password} =req.body

 if(!name || !email || !password){
   return res.status(400).json({
    success :false,
    message: "Name, email and password are required",
   })
 }

 const existingUser = await User.findOne({email})

 if (existingUser){
   return res.status(409).json(
      {
         success:false,
         message : "User already exists with this email",
      }
   )
 }

 const hashedpassword = await bcrypt.hash(password,11)

 const user = await User.create({
    name,email,password :hashedpassword
 })
 res.status(201).json({
   success: true,
   message: "User created successfully",
   user: {
     id: user._id,
     name: user.name,
     email: user.email,
   },
 });



}