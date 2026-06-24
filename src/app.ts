import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type Express } from "express";
import { auth } from "./auth";
import { env } from "./config/env";
import { registerSwaggerDocs } from "./docs/swagger";
import { adminRouter } from "./features/admin/routes/admin-routes";
import { authRouter } from "./features/authentication/routes/auth-routes";
import { healthRouter } from "./features/health/routes/health-routes";
import { parentRouter } from "./features/parent/routes/parent-routes";
import { teacherRouter } from "./features/teacher/routes/teacher-routes";
import { errorHandler } from "./middleware/error-handler";
import { notFound } from "./middleware/not-found";

const app: Express = express();

// CORS Middleware for cross-origin deployments (like Vercel + Render)
app.use((req, res, next) => {
	const origin = req.headers.origin;
	if (origin) {
		res.setHeader('Access-Control-Allow-Origin', origin);
	}
	res.setHeader('Access-Control-Allow-Credentials', 'true');
	res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
	res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

	if (req.method === 'OPTIONS') {
		return res.sendStatus(200);
	}
	next();
});

// Body parsers must run before routes that handle JSON bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

registerSwaggerDocs(app);

// Register custom authentication features (e.g. change temp password)
app.use("/api/auth", authRouter);

// Register Better Auth catch-all handler (Express 5 wildcard syntax)
app.all("/api/auth/{*any}", toNodeHandler(auth));

// Admin management endpoints (ADMIN role required)
app.use("/api/admin", adminRouter);

// Parent features (PARENT role required)
app.use("/api/parent", parentRouter);

// Teacher features (TEACHER role required)
app.use("/api/teacher", teacherRouter);

// Health check endpoint (public)
app.use("/api/health", healthRouter);

app.use(notFound);
app.use(errorHandler);

export { app };
