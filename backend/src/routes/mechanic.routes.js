import express from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { nidUploadFields, validateNidImages } from '../middlewares/upload.js';
import {
  updateMechanicProfileSchema,
  updateAvailabilitySchema,
  submitNidSchema,
} from '../validators/mechanic.validator.js';
import mechanicController from '../controllers/mechanic.controller.js';

export const mechanicRouter = express.Router();

// All mechanic routes require authentication and mechanic role
mechanicRouter.use(authenticate);
mechanicRouter.use(authorize('mechanic'));

// Profile update
mechanicRouter.put(
  '/profile',
  validate(updateMechanicProfileSchema),
  mechanicController.updateProfile
);

// Availability toggle (checks nid_status === 'approved')
mechanicRouter.patch(
  '/availability',
  validate(updateAvailabilitySchema),
  mechanicController.updateAvailability
);

// NID submission
mechanicRouter.post(
  '/nid',
  nidUploadFields,
  validate(submitNidSchema),
  validateNidImages,
  mechanicController.submitNid
);

// NID status check
mechanicRouter.get('/nid', mechanicController.getNidStatus);

export default mechanicRouter;
