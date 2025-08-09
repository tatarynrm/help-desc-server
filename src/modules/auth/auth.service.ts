import bcrypt from 'bcrypt';
import jwt, { JwtPayload } from 'jsonwebtoken';

import dotenv from 'dotenv';
import { db } from '../../config/db';
import { IUser, LoginDto, RegisterDto } from './dto/auth.dto';
import { HttpException } from '../../common/utils/errors';
import { log } from 'node:console';
import { getConnection } from '../../config/oracle';

dotenv.config();

class AuthService {
  private accessSecret = process.env.ACCESS_TOKEN_SECRET!;
  private refreshSecret = process.env.REFRESH_TOKEN_SECRET!;
  private accessExpiresIn = process.env.ACCESS_TOKEN_EXPIRATION || '15m';
  private refreshExpiresIn = process.env.REFRESH_TOKEN_EXPIRATION || '7d';

  async register(registerData: RegisterDto) {
    const { email, password, name, surname, last_name } = registerData;
    const userExists = await db.query('SELECT id FROM users WHERE email = $1', [
      email,
    ]);
    if (userExists.rowCount) {
      throw new HttpException(409, 'Користувач вже існує');
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      'INSERT INTO users (email, password_hash,name,surname,last_name) VALUES ($1, $2,$3,$4,$5) RETURNING id, email',
      [email, hashedPassword, name, surname, last_name],
    );

    return result.rows[0];
  }
  async login(loginData: LoginDto) {
    const { username, password } = loginData;

    const connection = await getConnection();

    const result = await connection.execute<IUser>(
      `SELECT * FROM users_mobile WHERE USER_NAME = :username`,
      { username },
    );

    const rows = result.rows;

    if (!rows || rows.length === 0) {
      return { success: false, message: 'Користувача не знайдено' };
    }

    const user = rows[0]; // Тут user автоматично IUser

    if (user.PASSWORD !== password) {
      return { success: false, message: 'Невірний пароль' };
    }

    const payload = {
      username: user.USER_NAME,
      kod: user.KOD,
    };
    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET!, {
      expiresIn: '10d',
    });
    return { success: true, user, accessToken };
  }

  generateAccessToken(userId: number) {
    return jwt.sign({ userId }, this.accessSecret, {
      expiresIn: '15m',
    });
  }

  generateRefreshToken(userId: number) {
    return jwt.sign({ userId }, this.refreshSecret, {
      expiresIn: '7d',
    });
  }

  verifyAccessToken(token: string) {
    return jwt.verify(token, this.accessSecret);
  }

  verifyRefreshToken(token: string) {
    return jwt.verify(token, this.refreshSecret);
  }

  async refreshToken(oldRefreshToken: string) {
    const payload = this.verifyRefreshToken(oldRefreshToken) as JwtPayload;

    const newAccessToken = this.generateAccessToken(payload.userId);

    return newAccessToken;
  }

  async getMe(token: string) {
    const connection = await getConnection();

    // Верифікація токена, throws якщо недійсний
    const decoded = jwt.verify(token, this.accessSecret) as JwtPayload & {
      KOD: number;
    };
    console.log(decoded, 'DECODED');

    const result = await connection.execute<IUser>(
      `SELECT a.* FROM users_mobile a WHERE a.KOD = :KOD`,
      { KOD: decoded.kod },
    );

    const rows = result.rows;

    if (!rows || rows.length === 0) {
      throw new Error('Користувача не знайдено');
    }

    const user = rows[0];

    // Створюємо "безпечний" обʼєкт без пароля
    const { PASSWORD, ...safeUser } = user;

    return safeUser;
  }
}

export const authService = new AuthService();
