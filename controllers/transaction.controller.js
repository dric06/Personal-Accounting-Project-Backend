import { z } from "zod";
import { addTransactionToDb } from "../services/transaction.service.js";

export async function addTransaction(req, res) {
  const { type, amount, date } = req.body ?? {};
  const errorDetails = [];

  if (!type || !amount || !date) {
    return res.status(400).json({
      success: false,
      error: {
        code: "MISSING_REQUIRED_FIELDS",
        message: "Missing required fields",
        details: [],
      },
    });
  }

  if (type !== "income" && type !== "outcome") {
    errorDetails.push({
      field: "type",
      message: "type must only be either income or outcome",
    });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    errorDetails.push({
      field: "amount",
      message: "amount must be a positive and finite number",
    });
  }
  const dateSchema = z.iso.date();
  if (!dateSchema.safeParse(date).success) {
    errorDetails.push({
      field: "date",
      message: "date must be a valid date string",
    });
  }
  if (errorDetails.length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the highlighted fields.",
        details: errorDetails,
      },
    });
  }

  const { userId } = req.user;
  const newTransaction = await addTransactionToDb(type, amount, date, userId);
  return res.status(201).json({ success: true, data: newTransaction });
}
