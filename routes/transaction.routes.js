import express from "express";
import { addTransaction } from "../controllers/transaction.controller.js";
import { verifyToken } from "../middleware/verifyToken.js";

const transactionRouter = express.Router();
export default transactionRouter;

transactionRouter.post("/add", verifyToken,addTransaction);