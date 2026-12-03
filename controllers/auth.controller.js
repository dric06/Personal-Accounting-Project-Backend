import { verifyUserCredentials } from "../services/auth.service";
import jwt from "jsonwebtoken"

export async function loginUser(req, res, next){
    const {email, password} = req.body;

    if(!email || !password){
        return res.status(401).json({error: "Invalid email or password"})
    }

    const user = verifyUserCredentials(email, password);
    
    if(!user){
        return res.status(401).json({error: "Invalid email or password"})
    }

    const token = jwt.sign(
        {userId: user.user_id, tokenVersion: user.token_version},
        process.env.JWT_SECRET_KEY,
        {expiresIn: "2h", algorithm: "HS256"}
    )
    return res.json({token: token})
}