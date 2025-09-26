import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common";

declare module "express" {
    interface Request {
        userId?: string
    }
}


export function middleware(req: Request, res: Response, next: NextFunction) {
    const token = req.headers["authorization"] ?? "";
    if (!token) {
        res.status(403).json({
            message: "Please sign in to continue"
        })
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded) {
            req.userId = (decoded as JwtPayload).userId;
            console.log(req.userId);
            return next();
        }
        return res.status(403).json({ message: "Invalid token" });
    } catch (err) {
        return res.status(403).json({ message: "Unauthorized" });
    }

}


