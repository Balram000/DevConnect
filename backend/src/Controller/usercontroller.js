
import  User from "../models/usermodel.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken";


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

export const loginuser = async (req,res) =>{
  const {name,email,password} =req.body
  if (!email || !password){
    res.status(400).json({
      success :true,
      message:"Email and password are required",
    })
  }

  const user = await User.findOne({email})

  if (!user){
    return res.status(401).json({
      success :true,
      message:"Invalid email or password",
    })
  }

  const ispasswordcorrect = await bcrypt.compare(password,user.password)
  console.log(password);
  console.log(user.password);
  console.log(user);
  

  if(!ispasswordcorrect){
    return res.status(401).json({
      success :false,
      message :"Invalid email or password",
    })
  }

  const token = jwt.sign(
    {
      userid : user._id,
    },
    process.env. JWT_SECRET,
    {
      expiresIn:"7d",
    }
  )
  return res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });

}
export const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.userId).select("-password");

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  return res.status(200).json({
    success: true,
    user,
  });
};