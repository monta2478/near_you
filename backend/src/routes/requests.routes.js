import express from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { requestCreateLimiter } from '../middlewares/rateLimiters.js';
import {
  createRequestSchema,
  cancelCustomerRequestSchema,
  listRequestsQuerySchema,
} from '../validators/request.validator.js';
import requestController from '../controllers/request.controller.js';

export const requestsRouter = express.Router();

// Customer only
requestsRouter.use(authenticate);
requestsRouter.use(authorize('customer'));

// POST /api/v1/requests
requestsRouter.post(
  '/',
  requestCreateLimiter,
  validate(createRequestSchema),
  requestController.createRequest
);

// GET /api/v1/requests/active
requestsRouter.get('/active', requestController.getActiveRequest);

// PATCH /api/v1/requests/:id/cancel
requestsRouter.patch(
  '/:id/cancel',
  validate(cancelCustomerRequestSchema),
  requestController.cancelRequest
);

// GET /api/v1/requests/my
requestsRouter.get(
  '/my',
  validate(listRequestsQuerySchema),
  requestController.getMyRequests
);

export default requestsRouter;
