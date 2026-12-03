import express from "express"
import { loginUser, registerUser } from "../controllers/auth.controller.js";


const authRouter = express.Router();
export default authRouter 

authRouter.post("/login", loginUser)
authRouter.post("/register", registerUser)
