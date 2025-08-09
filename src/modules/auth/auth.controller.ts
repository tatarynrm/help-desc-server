import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {
  verifyAccessToken,
  verifyRefreshToken,
  signAccessToken,
  signRefreshToken,
} from '../../common/utils/jwt';
import { db } from '../../config/db';
import { authService } from './auth.service';
import { HttpException } from '../../common/utils/errors';

class AuthController {
  async register(req: Request, res: Response) {
    try {
      const result = await authService.register(req.body);

      res.status(201).json(result);
    } catch (error) {
      if (error instanceof HttpException) {
        return res.status(error.status).json({ message: error.message });
      }

      res.status(500).json({ message: 'Server error' });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const result = await authService.login(req.body);
      console.log(result, 'RESULT');

      res.json(result);
    } catch (error) {
      if (error instanceof HttpException) {
        return res.status(error.status).json({ message: error.message });
      }

      res.status(500).json({ message: 'Server error' });
    }
  }
  async refreshToken(req: Request, res: Response) {
    const token = req.cookies.refresh_token;

    if (!token) return res.sendStatus(401);

    try {
      const newAccessToken = await authService.refreshToken(token);

      res.cookie('access_token', newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // https only
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000, // 15 хв
      });

      return res.status(200).json({ message: 'OK' }); // <--- ТАК ПРАВИЛЬНО
    } catch (err) {
      console.error('Refresh token error:', err);
      return res.sendStatus(403);
    }
  }

  async getMe(req: Request, res: Response) {
    const { accessToken } = req.body;

    if (!accessToken) return res.sendStatus(401);
    try {
      const result = await authService.getMe(accessToken);

      res.json(result);
    } catch (error) {
      console.log(error);
    }
  }
  async logout(req: Request, res: Response) {
    try {
      res.clearCookie('access_token');
      res.clearCookie('refresh_token');
      res.status(200).json({ message: 'Logout success' });
    } catch (error) {
      console.log(error);
    }
  }
}

export const authController = new AuthController();
