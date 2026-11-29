import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import {
  updateMeSchema,
  updatePasswordSchema,
} from '../validators/auth.validator.js';
import * as meController from '../controllers/me.controller.js';

export const meRouter = Router();

// All /me endpoints require authentication
meRouter.use(authenticate);

// GET /api/v1/me
meRouter.get('/', meController.getMe);

// PUT /api/v1/me (whitelisted fields only)
meRouter.put('/', validate({ body: updateMeSchema }), meController.updateMe);

// PUT /api/v1/me/password
meRouter.put(
  '/password',
  validate({ body: updatePasswordSchema }),
  meController.updatePassword
);

export default meRouter;
