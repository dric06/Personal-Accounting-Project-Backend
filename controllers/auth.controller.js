import { registerSchema } from "../schemas/auth.schema.js";
import { getUserDetails, increaseTokenVersion, registerUserToDb, verifyUserCredentials } from "../services/auth.service.js";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import { success } from "zod";

export async function loginUser(req, res){
    const {email, password} = req.body ?? {};

    if(typeof email !== "string" || typeof password !== "string" || !email || !password){
        return res.status(401).json({
            success: false,
            error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", details: [] }
        });
    }

    const user = await verifyUserCredentials(email, password);
    
    if(!user){
        return res.status(401).json({
            success: false,
            error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", details: [] }
        });
    }

    const token = jwt.sign(
        {userId: user.user_id, tokenVersion: user.token_version},
        process.env.JWT_SECRET_TOKEN,
        {expiresIn: "2h", algorithm: "HS256"}
    )
    return res.status(200).json({ success: true, data: { token } });
}

const SALT_ROUNDS = 10

export async function registerUser(req, res, next) {
    const {firstName, lastName, email, password} = req.body ?? {};

    try{
        if (!firstName || !lastName || !email || !password){
            return res.status(400).json({
                success: false,
                error: { code: "MISSING_REQUIRED_FIELDS", message: "Missing required fields", details: [] }
            });
        }

        const validation = registerSchema.safeParse({firstName, lastName, email, password});
        if(!validation.success){
            
            const details = validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }));

            return res.status(400).json({
                success: false,
                error: { code: "VALIDATION_ERROR", message: "Check the highlighted fields.", details }
            });
        }

        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        const registeredUser = await registerUserToDb(firstName.trim(), lastName, email, passwordHash);

        if(!registeredUser){
            return res.status(409).json({
                success: false,
                error: { code: "EMAIL_ALREADY_REGISTERED", message: "Email address has been registered", details: [] }
            });
        }

        return res.status(201).json({ success: true, data: registeredUser });
    } catch (error) {
        return next(error)
    }
}

export async function logoutUser(req, res){
    const {userId} = req.user;
    
    const update = await increaseTokenVersion(userId);
    if(!update){
        return res.status(404).json({
            success: false, 
            error: {code: "USER_NOT_FOUND", message: "User has not been registered yet", details: []}
        })
    }
    return res.status(200).json({success: true, message: "User logged out successfully"})
}

export async function getDetails(req, res) {
    const {userId} = req.user;
    const userDetails = await getUserDetails(userId);
    if(!userDetails){
        return res.status(404).json({
            success: false, 
            error: {code: "USER_NOT_FOUND", message: "User has not been registered yet", details: []}
        })
    }
    return res.status(200).json({success: true, data: userDetails})
}