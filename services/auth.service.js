import sql from "../config/db";
import bcrypt from "bcrypt";

export async function verifyUserCredentials(email, password){
    const [user] = await sql `
    SELECT *
    FROM users u
    Where u.email = ${email}
    `
    if(!user){return null}

    const validPassword = bcrypt.compare(password, user.password)
    if(!validPassword){return null}
    
    return user
}
