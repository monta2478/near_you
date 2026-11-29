import express from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import {
  listNidQuerySchema,
  nidParamSchema,
  nidImageParamSchema,
  reviewNidSchema,
} from '../validators/admin.validator.js';
import adminController from '../controllers/admin.controller.js';

export const adminRouter = express.Router();

// All admin routes require authentication and admin role
adminRouter.use(authenticate);
adminRouter.use(authorize('admin'));

// List submissions
adminRouter.get(
  '/nid',
  validate(listNidQuerySchema),
  adminController.listNids
);

// Get submission detail (includes decrypted NID number)
adminRouter.get(
  '/nid/:id',
  validate(nidParamSchema),
  adminController.getNidDetail
);

// Stream front/back image
adminRouter.get(
  '/nid/:id/image/:side',
  validate(nidImageParamSchema),
  adminController.getNidImage
);

// Approve / Reject NID
adminRouter.patch(
  '/nid/:id',
  validate(reviewNidSchema),
  adminController.reviewNid
);

export default adminRouter;
