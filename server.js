import { createApp } from "./app";
import { STATUS_CODES } from "node:http";
import express from "express";
import authRouter from "./routes/auth.router.js";
import transactionRouter from "./routes/transaction.routes.js";

const app = createApp();
const PORT_NUMBER = 8080;

app.use(express.json());

app.use("/user", authRouter);
app.use("/transaction", transactionRouter);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Route not found", details: [] },
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON",
        details: [],
      },
    });
  }

  const status = error.status ?? error.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    const message = STATUS_CODES[status] ?? "Request failed";
    const code = message.toUpperCase().replaceAll(" ", "_");
    return res.status(status).json({
      success: false,
      error: { code, message, details: [] },
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
      details: [],
    },
  });
});

app.listen(PORT_NUMBER, () => {
  console.log(`LISTENING ON PORT ${PORT_NUMBER}`);
});
