import { STATUS_CODES } from "node:http";

export function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            error: { code: "INVALID_JSON", message: "Request body must be valid JSON", details: [] }
        });
    }

    const status = error.status ?? error.statusCode;
    if (Number.isInteger(status) && status >= 400 && status < 500) {
        const message = STATUS_CODES[status] ?? "Request failed";
        const code = message.toUpperCase().replaceAll(" ", "_");
        return res.status(status).json({
            success: false,
            error: { code, message, details: [] }
        });
    }

    console.error(error);
    return res.status(500).json({
        success: false,
        error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred", details: [] }
    });
}
