import express from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { requireApprovedMechanic } from '../middlewares/requireApprovedMechanic.js';
import { validate } from '../middlewares/validate.js';
import { nidUploadFields, validateNidImages } from '../middlewares/upload.js';
import {
  updateMechanicProfileSchema,
  updateAvailabilitySchema,
  submitNidSchema,
} from '../validators/mechanic.validator.js';
import {
  dispatchParamSchema,
  requestParamSchema,
  cancelMechanicRequestSchema,
  listRequestsQuerySchema,
} from '../validators/request.validator.js';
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

// --- Phase 7 Job & Dispatch Endpoints ---

// Incoming dispatch (requireApprovedMechanic)
mechanicRouter.get(
  '/incoming',
  requireApprovedMechanic,
  mechanicController.getIncoming
);

// Accept dispatch (requireApprovedMechanic)
mechanicRouter.post(
  '/dispatches/:id/accept',
  requireApprovedMechanic,
  validate(dispatchParamSchema),
  mechanicController.acceptDispatch
);

// Reject dispatch (requireApprovedMechanic)
mechanicRouter.post(
  '/dispatches/:id/reject',
  requireApprovedMechanic,
  validate(dispatchParamSchema),
  mechanicController.rejectDispatch
);

// Active accepted job
mechanicRouter.get('/active', mechanicController.getActiveJob);

// Complete job
mechanicRouter.post(
  '/requests/:id/complete',
  validate(requestParamSchema),
  mechanicController.completeRequest
);

// Cancel job (requires reason)
mechanicRouter.post(
  '/requests/:id/cancel',
  validate(cancelMechanicRequestSchema),
  mechanicController.cancelRequest
);

// History (paginated)
mechanicRouter.get(
  '/history',
  validate(listRequestsQuerySchema),
  mechanicController.getHistory
);

export default mechanicRouter;
