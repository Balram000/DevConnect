
import  app from './app.js'
import dotenv from "dotenv";
import conectionDB from './DB/index.js';

dotenv.config();

const PORT = process.env.PORT || 5000
 
const serverstart = async () => {
    await conectionDB()

app.listen(PORT,()=>{
    console.log(`devconect server is running ${PORT} `)
})
}

serverstart()