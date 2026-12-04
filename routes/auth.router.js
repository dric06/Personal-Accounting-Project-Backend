import express from "express"
import { loginUser, logoutUser, registerUser } from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/verifyToken.js";


const authRouter = express.Router();
export default authRouter 

authRouter.post("/login", loginUser)
authRouter.post("/register", registerUser)
authRouter.post("/logout", verifyToken, logoutUser)
