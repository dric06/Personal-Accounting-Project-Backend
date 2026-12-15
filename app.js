import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import authRouter from "./routes/auth.router.js";
import transactionRouter from "./routes/transaction.routes.js";

export function createApp(){
    const app = express();
    
    app.use(express.json());
    
    app.use("/user", authRouter)
    app.use("/transaction", transactionRouter)
    
    app.use((req, res) => {
        return res.status(404).json({
            success: false,
            error: { code: "NOT_FOUND", message: "Route not found", details: [] }
        });
    });
    
    app.use(errorHandler);
    
    return app;
}
