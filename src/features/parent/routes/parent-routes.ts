import { type IRouter, Router } from "express";
import { requireParentAuth } from "../../auth/middleware/require-auth";
import { postParentChatHandler } from "../controllers/parent-chat-controller";
import { getParentDashboardHandler } from "../controllers/parent-dashboard-controller";
import { getParentScheduleHandler } from "../controllers/parent-schedule-controller";

const router: IRouter = Router();

router.use(requireParentAuth());

router.get("/dashboard", getParentDashboardHandler);
router.get("/schedule", getParentScheduleHandler);
router.post("/chat", postParentChatHandler);

export { router as parentRouter };
