import { Router } from "express";
import {
	enforcePasswordChange,
	requireAuth,
	requireRole,
} from "../../../middleware/auth-middleware";
import {
	createClass,
	createSection,
	createStudent,
	createTeacher,
	listClasses,
	listParents,
	listStudents,
	listTeachers,
} from "../controllers/admin-controller";

const router = Router();

// All admin routes require: authentication + password changed + ADMIN role
router.use(requireAuth, enforcePasswordChange, requireRole(["ADMIN"]));

// ── Teacher Management ──
router.post("/teachers", createTeacher);
router.get("/teachers", listTeachers);

// ── Student Management (auto-creates Parent accounts) ──
router.post("/students", createStudent);
router.get("/students", listStudents);

// ── Parent Management ──
router.get("/parents", listParents);

// ── Class & Section Management ──
router.post("/classes", createClass);
router.get("/classes", listClasses);
router.post("/sections", createSection);

export { router as adminRouter };
