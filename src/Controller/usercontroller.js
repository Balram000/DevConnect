import  User from "../models/usermodel.js"
import bcrypt from "bcrypt"

export const createuser = async(req,res) => {
 const {name,email,password} =req.body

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