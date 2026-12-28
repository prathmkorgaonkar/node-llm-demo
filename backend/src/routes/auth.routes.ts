
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { AppDataSource } from "../config/data-source.js";
import { User } from "../entities/user.entity.js";

const router = Router();
const userRepository = AppDataSource.getRepository(User);

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is missing.");
}

// Register user
router.post("/register", async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                message: "Email and password are required.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
            return res.status(400).json({
                message: "Please provide a valid email address.",
            });
        }

        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and no more than 72 bytes.",
            });
        }

        const existingUser = await userRepository.findOne({
            where: { email: normalizedEmail },
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered.",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = userRepository.create({
            email: normalizedEmail,
            passwordHash,
        });

        await userRepository.save(user);

        return res.status(201).json({
            message: "User registered successfully.",
            user: {
                id: user.id,
                email: user.email,
            },
        });
    } catch (error: unknown) {
        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Registration failed.",
        });
    }
});

// Login user
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({
                message: "Email and password are required.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await userRepository
            .createQueryBuilder("user")
            .addSelect("user.passwordHash")
            .where("user.email = :email", {
                email: normalizedEmail,
            })
            .getOne();

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        const token = jwt.sign({ sub: user.id, email: user.email, },
            JWT_SECRET, { expiresIn: "1h", }
        );

        return res.status(200).json({
            message: "Login successful.",
            token,
            expiresIn: 3600,
            user: {
                id: user.id,
                email: user.email,
            },
        });
    } catch (error: unknown) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Login failed.",
        });
    }
});

export default router;
