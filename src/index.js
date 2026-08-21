import express from 'express'
import  app from './app'
dotenv.config();

const PORT = process.env.PORT || 5000

app.listen(5000,()=>{
    console.log("devconect server is running ")
})