import sql from "../config/db.js";

export async function addTransactionToDb(type, amount, date, userId) {
    const addedTransaction = await sql `
    INSERT INTO transactions (transaction_type, transaction_amount, transaction_date, user_id)
    VALUES (${type},${amount},${date},${userId})
    RETURNING transaction_type, transaction_amount, transaction_date
    `
    return addedTransaction
}