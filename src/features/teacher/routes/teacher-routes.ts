import { type IRouter, Router } from "express";
import { requireStaffAuth } from "../../auth/middleware/require-auth";
import { getTeacherDashboardHandler } from "../controllers/teacher-dashboard-controller";
import {
	createPtmHandler,
	markAttendanceHandler,
	postMarkHandler,
	postRemarkHandler,
} from "../controllers/teacher-write-controller";

const router: IRouter = Router();

router.use(requireStaffAuth());

router.get("/dashboard", getTeacherDashboardHandler);

router.post("/attendance", markAttendanceHandler);
router.post("/marks", postMarkHandler);
router.post("/remarks", postRemarkHandler);
router.post("/ptm", createPtmHandler);

export { router as teacherRouter };
