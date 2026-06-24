import { Router } from "express";
import { requireAuth } from "../../../middleware/auth-middleware";
import { changeTempPassword } from "../controllers/auth-controller";

const router = Router();

// Endpoint for users with mustChangePassword = true to update their password
router.post("/change-temp-password", requireAuth, changeTempPassword);

export { router as authRouter };
