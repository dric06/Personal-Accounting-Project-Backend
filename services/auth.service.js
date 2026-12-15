import sql from "../config/db.js";
import bcrypt from "bcrypt";

export async function verifyUserCredentials(email, password){
    const [user] = await sql `
    SELECT *
    FROM users u
    Where u.user_email = ${email}
    `
    if(!user){return null}

    const validPassword = await bcrypt.compare(password, user.user_password)
    if(!validPassword){return null}
    
    return user
}

export async function registerUserToDb(firstName, lastName, email, password) {
    const [user] = await sql `
    SELECT *
    FROM users u
    WHERE u.user_email = ${email}
    `
    if(user){return null}

    const [registeredUser] = await sql `
    INSERT INTO users (user_firstname, user_lastname, user_email, user_password)
    VALUES (${firstName},${lastName},${email},${password})
    ON CONFLICT (user_email) DO NOTHING
    RETURNING user_id, user_firstname, user_lastname, user_email
    `

    return registeredUser ?? null;
}

export async function increaseTokenVersion(userId){
    const [user] = await sql `
    SELECT *
    FROM users u
    WHERE u.user_id = ${userId}
    FOR UPDATE
    `
    if(!user){return null}
    const [updatedUser] = await sql `
    UPDATE users
    SET token_version = token_version + 1
    WHERE users.user_id = ${userId}
    RETURNING *
    `
    return updatedUser;
}

export async function getUserDetails(userId) {
    const [user] = await sql `
    SELECT 
        user_id as userId, 
        user_firstname as firstName,
        user_lastname as lastName,
        user_email as email
    FROM users u
    WHERE u.user_id = ${userId}
    `
    if(!user) return null
    return user;
}