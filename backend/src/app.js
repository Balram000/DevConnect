import express from "express";
import healthRoutes from "./routes/healthroutes.js";
import userRoutes from "./routes/userroutes.js";

const app = express();

app.use(express.json());

app.use("/api/v1", healthRoutes);
app.use("/api/v1/users", userRoutes );

export default app;