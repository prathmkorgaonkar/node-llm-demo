
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
    };
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({
            message: "Access token is required.",
        });
        return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        res.status(401).json({
            message: "Invalid authorization header.",
        });
        return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        res.status(500).json({
            message: "Authentication configuration error.",
        });
        return;
    }

    try {
        const decoded = jwt.verify(token, secret);

        if (typeof decoded === "string" || typeof decoded.sub !== "string") {
            res.status(401).json({
                message: "Invalid access token.",
            });
            return;
        }

        req.user = {
            id: decoded.sub,
        };

        next();
    } catch (error: unknown) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({
                message: "Access token has expired.",
            });
            return;
        }

        res.status(401).json({
            message: "Invalid access token.",
        });
    }
}
