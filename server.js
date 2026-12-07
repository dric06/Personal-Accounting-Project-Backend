import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import authRouter from "./routes/auth.router.js";

const PORT_NUMBER = 8080;

const app = express();

app.use(express.json());

app.use("/user", authRouter)

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Route not found", details: [] }
    });
});

app.use(errorHandler);

app.listen(PORT_NUMBER, ()=>{
    console.log(`LISTENING ON PORT ${PORT_NUMBER}`)
})
