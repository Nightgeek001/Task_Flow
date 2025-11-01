import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const router = Router();

// Get JWT_SECRET from environment variables or use a default (for development only)
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

//--Registration Endpoint--
router.post("/register", async (req, res) => { 
    try { 
        const { email, password, username } = req.body;

        // input validation
        if (!email || !password || !username) { 
            return res
                .status(400)
                .json({ message: "Please provide email, password, and username." });
        }

        // check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: email },
        });

        if (existingUser) {
            return res
                .status(400)
                .json({ message: "Email is already in use." });
        }

        // hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // create user
        const newUser = await prisma.user.create({
            data: {
                email: email,
                username: username,
                passwordHash: passwordHash,
            },
        });

        // create JWT
        const token = jwt.sign(
            { userId: newUser.id, email: newUser.email },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        // respond with token
        res.status(201).json({
            token,
            user: {
                id: newUser.id,
                email: newUser.email,
                username: newUser.username,
            },
        });
    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Server error during registration." });
    }
});

//--Login Endpoint--
router.post('/login', async (req, res) => {
    try {
        console.log('Login attempt:', { email: req.body.email });
        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: 'Please provide email and password' });
        }

        // 2. Find the user by email
        const user = await prisma.user.findUnique({
            where: { email: email },
            select: {
                id: true,
                email: true,
                username: true,
                passwordHash: true
            }
        });

        console.log('User found:', user ? 'yes' : 'no');

        // 3. Check if user exists
        if (!user) {
            // Use a generic message for security
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // 4. Compare the provided password with the stored hash
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // 5. Create a JWT
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }  // Made consistent with register endpoint
        );

        // 6. Send back the token and user info
        res.status(200).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

export default router;