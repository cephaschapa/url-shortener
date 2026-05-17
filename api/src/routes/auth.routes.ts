import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signToken } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.middleware.js";

export const authRouter = Router();

// register schema
const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

// login schema
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

authRouter.post("/register", async (req, res) => {
  // validate request body
  const parsedBody = registerSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: "Invalid request body",
      errors: z.flattenError(parsedBody.error).fieldErrors,
    });
  }

  const { name, email, password } = parsedBody.data;

  const existingUser = await prisma.user.findUnique({
    where: {
      email: parsedBody.data.email,
    },
  });
  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  // hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  // generate JWT token
  const token = signToken({
    userId: user.id,
    email: user.email,
  });
  return res.status(201).json({
    message: "User registered successfully",
    user,
    token,
  });
});

authRouter.post("/login", async (req, res) => {
  // validate request body
  const parsedBody = loginSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: "Invalid request body",
      errors: z.flattenError(parsedBody.error).fieldErrors,
    });
  }

  const { email, password } = parsedBody.data;

  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  // compare password
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  // generate JWT token
  const token = signToken({
    userId: user.id,
    email: user.email,
  });
  return res.status(200).json({
    message: "Login successful",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    token,
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: {
      id: req.user?.userId as string,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  return res.status(200).json({
    user,
  });
});
