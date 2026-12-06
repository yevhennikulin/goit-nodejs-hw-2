import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../prisma/client.ts';
import type { RegisterInput, LoginInput, RefreshInput } from '../validators/auth.validator.ts';

const ACCESS_TOKEN_EXPIRES = '15m';
const REFRESH_TOKEN_EXPIRES = '7d';
const REFRESH_TOKEN_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function generateTokens(userId: number, email: string) {
  const accessToken = jwt.sign(
    { sub: userId, email },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TOKEN_EXPIRES }
  );
  
  const refreshToken = jwt.sign(
    { sub: userId, email, type: 'refresh' },
    process.env.JWT_SECRET!,
    { expiresIn: REFRESH_TOKEN_EXPIRES }
  );
  
  return { accessToken, refreshToken };
}

export const register = async (req: Request<{}, {}, RegisterInput>, res: Response) => {
  const { username, email, password, name } = req.body;
  
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] }
  });
  
  if (existing) {
    return res.status(409).json({ error: 'User already exists' });
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.create({
    data: { username, email, password: hashedPassword, name }
  });
  
  const tokens = generateTokens(user.id, user.email);
  
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS)
    }
  });
  
  res.status(201).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
};

export const login = async (req: Request<{}, {}, LoginInput>, res: Response) => {
  const { email, password } = req.body;
  
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  
  const tokens = generateTokens(user.id, user.email);
  
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS)
    }
  });
  
  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
};

export const refresh = async (req: Request<{}, {}, RefreshInput>, res: Response) => {
  const { refreshToken } = req.body;
  
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_SECRET!) as unknown as {
      sub: number;
      email: string;
    };
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
  
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken }
  });
  
  if (!storedToken) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
  
  await prisma.refreshToken.delete({ where: { id: storedToken.id } });
  
  const tokens = generateTokens(payload.sub, payload.email);
  
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: payload.sub,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS)
    }
  });
  
  res.json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
};

export const logout = async (req: Request, res: Response) => {
  await prisma.refreshToken.deleteMany({
    where: { userId: req.user!.sub }
  });
  
  res.status(204).end();
};

export const me = async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      createdAt: true
    }
  });
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  res.json(user);
};
