import jwt, { decode } from "jsonwebtoken"
import sql from "../config/db.js"

export async function verifyToken(req, res, next){
    const authHeader = req.headers.authorization
    if(!authHeader || authHeader.startsWith("Bearer ")){
        return res.status(401).json({
            success: false,
            error: { code: "MISSING_AUTHORIZATION", message: "Missing Authorization Header", details: [] }
        });
    }
    
    const token = authHeader.split(" ")[1];
    try {
        //Decode the JWT Token
        const decoded = jwt.decode(token, process.env.JWT_SECRET_TOKEN, {algorithms:['HS256']});
        
        //Search for the user
        const user = await sql `
        SELECT *
        FROM users
        WHERE user_id = ${decoded.userId}
        `
        //Return error if the user is invalid
        if (!user || user.tokenVersion !== decoded.tokenVersion) {
            return res.status(401).json({
                success: false,
                error: { code: "SESSION_INVALIDATED", message: "Session has been invalidated, please log in again", details: [] }
            });
		}

        req.user = decoded;
        next()
    } catch (error) {
        console.error(error)
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                error: { code: "TOKEN_EXPIRED", message: "Token has expired, please log in again", details: [] }
            });
		}
        return res.status(401).json({
            success: false,
            error: { code: "INVALID_TOKEN", message: "Invalid token", details: [] }
        });
    }
}
