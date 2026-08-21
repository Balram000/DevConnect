import mongoose from 'mongoose'

const conectionDB = async () => {
    try {
        const conection = await mongoose.connect(process.env.MONGODB_URL)
        console.log(` mongodb is connected  ${conection.connection.host} `);
        
    } catch (error) {
       console.error(" mongodb is faild ", error.message);
       process.exit(1) 
    }
}

export default  conectionDB 