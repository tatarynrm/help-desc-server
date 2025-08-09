// src/routes/auth.routes.ts

import { Router } from 'express';
import { authController } from './auth.controller';




const router = Router();

router.post('/register', authController.register)
router.post('/login', authController.login)
router.post('/refresh-token', authController.refreshToken)
router.post('/me', authController.getMe)
router.get('/logout', authController.logout)


export default router;
