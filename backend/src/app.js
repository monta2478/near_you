import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { corsMiddleware } from './config/cors.js';
import { globalLimiter } from './middlewares/rateLimiters.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { locationsRouter } from './routes/locations.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { meRouter } from './routes/me.routes.js';
import { mechanicRouter } from './routes/mechanic.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { requestsRouter } from './routes/requests.routes.js';
import { reviewsRouter } from './routes/reviews.routes.js';
import { mechanicsRouter } from './routes/mechanics.routes.js';

export const app = express();

// 1. Security baseline: disable fingerprinting & configure reverse proxy trust
app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY);

// 2. HTTP headers security
app.use(helmet());

// 3. CORS with exact origin whitelist
app.use(corsMiddleware);

// 4. Body parsing with strict size limit & cookie parsing
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// 5. Request logging (never log request bodies or credentials)
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// 6. Global rate limiting
app.use(globalLimiter);

// 7. Routes under /api/v1
const apiRouter = express.Router();

// Health check endpoint (Phase 0 acceptance check)
apiRouter.get('/health', (req, res) => {
  res.status(200).json({ data: { ok: true } });
});

// Locations router (Phase 3)
apiRouter.use('/locations', locationsRouter);

// Auth & Me routers (Phase 4)
apiRouter.use('/auth', authRouter);
apiRouter.use('/me', meRouter);

// Mechanic & Admin routers (Phase 6)
apiRouter.use('/mechanic', mechanicRouter);
apiRouter.use('/admin', adminRouter);

// Requests router (Phase 7)
apiRouter.use('/requests', requestsRouter);

// Reviews & public mechanic reviews routers
apiRouter.use('/reviews', reviewsRouter);
apiRouter.use('/mechanics', mechanicsRouter);

app.use('/api/v1', apiRouter);

// 8. 404 Handler & Central Error Handler
app.use(notFound);
app.use(errorHandler);

export default app;
