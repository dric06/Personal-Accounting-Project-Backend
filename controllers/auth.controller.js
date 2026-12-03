import { registerSchema } from "../schemas/auth.schema.js";
import { registerUserToDb, verifyUserCredentials } from "../services/auth.service.js";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"

export async function loginUser(req, res){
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

const SALT_ROUNDS = 10

export async function registerUser(req, res, next) {
    const {firstName, lastName, email, password} = req.body;

    try{
        if (!firstName || !lastName || !email || !password){
            return res.status(400).json({error:"Missing required fields"})
        }

        const validation = registerSchema.safeParse({firstName, lastName, email, password});
        if(!validation.success){
            return res.status(400).json({error: "Error in some fields"})
        }

        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        const registeredUser = await registerUserToDb(firstName, lastName, email, passwordHash);

        if(!registeredUser){return res.status(409).json({error:"Email address has been registered"})}

        return res.status(201).json(registeredUser)
    } catch (error) {
        return next(error)
    }
}
