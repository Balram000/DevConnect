export const healthcheak =  (req, res ) => {
     res.status(200).json({
        success :true,
        message :  "DevConnect API is running",
     })
}