import express from "express";
import healthRoutes from "./routes/healthroutes.js";
import userRoutes from "./routes/userroutes.js";
import profileRoutes from "./routes/profile.routes.js";

const app = express();

app.use(express.json());

app.use("/api/v1", healthRoutes);
app.use("/api/v1/users", userRoutes );
app.use("/api/v1/profiles", profileRoutes);


export default app;