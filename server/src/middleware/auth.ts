import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Get JWT_SECRET from environment variables or use a default (for development only)
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

export interface AuthRequest extends Request {
    user?: {
        userId: string;
        email: string;
    };
}

const authMiddleware = (
    req: AuthRequest,
    res: Response,  
    next: NextFunction
) => {
    // Get token from the header
    const authHeader = req.headers.authorization;
    //check if authHeader exists and is in the correct format
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authorization header is missing' });
    }

    try {
        const token = authHeader.split(' ')[1]; // Extract token
        
        //verify token
        const decoded = jwt.verify(token, JWT_SECRET) as {
            userId: string;
            email: string;
        };
        req.user = decoded; // Attach user info to request object
        
        //call next() to pass the request to the actual route handler
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    };
};

export default authMiddleware;