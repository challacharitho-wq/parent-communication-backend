import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../../utils/app-error";
import { sendSuccess } from "../../../utils/response";
import {
	createClassSchema,
	createSectionSchema,
	createStudentSchema,
	createTeacherSchema,
} from "../schemas/admin-schemas";
import { adminService } from "../services/admin-service";

/**
 * Create a new Teacher (Admin only)
 */
export async function createTeacher(req: Request, res: Response, next: NextFunction) {
	try {
		const parsed = createTeacherSchema.safeParse(req.body);
		if (!parsed.success) {
			return next(new AppError(`Invalid input: ${parsed.error.issues[0]?.message}`, 400));
		}

		const teacher = await adminService.createTeacher(parsed.data);
		return sendSuccess(res, teacher, "Teacher created successfully. Welcome email sent.", 201);
	} catch (error) {
		return next(error);
	}
}

/**
 * List all Teachers (Admin only)
 */
export async function listTeachers(_req: Request, res: Response, next: NextFunction) {
	try {
		const teachers = await adminService.listTeachers();
		return sendSuccess(res, teachers, "Teachers retrieved successfully");
	} catch (error) {
		return next(error);
	}
}

/**
 * Create a new Student with Parent accounts (Admin only)
 */
export async function createStudent(req: Request, res: Response, next: NextFunction) {
	try {
		const parsed = createStudentSchema.safeParse(req.body);
		if (!parsed.success) {
			return next(new AppError(`Invalid input: ${parsed.error.issues[0]?.message}`, 400));
		}

		const result = await adminService.createStudent(parsed.data);
		return sendSuccess(
			res,
			result,
			"Student created successfully. Parent accounts processed.",
			201,
		);
	} catch (error) {
		return next(error);
	}
}

/**
 * List all Students (Admin only)
 */
export async function listStudents(_req: Request, res: Response, next: NextFunction) {
	try {
		const students = await adminService.listStudents();
		return sendSuccess(res, students, "Students retrieved successfully");
	} catch (error) {
		return next(error);
	}
}

/**
 * List all Parents (Admin only)
 */
export async function listParents(_req: Request, res: Response, next: NextFunction) {
	try {
		const parents = await adminService.listParents();
		return sendSuccess(res, parents, "Parents retrieved successfully");
	} catch (error) {
		return next(error);
	}
}

/**
 * Create a new Class (Admin only)
 */
export async function createClass(req: Request, res: Response, next: NextFunction) {
	try {
		const parsed = createClassSchema.safeParse(req.body);
		if (!parsed.success) {
			return next(new AppError(`Invalid input: ${parsed.error.issues[0]?.message}`, 400));
		}

		const newClass = await adminService.createClass(parsed.data);
		return sendSuccess(res, newClass, "Class created successfully", 201);
	} catch (error) {
		return next(error);
	}
}

/**
 * List all Classes with Sections (Admin only)
 */
export async function listClasses(_req: Request, res: Response, next: NextFunction) {
	try {
		const classes = await adminService.listClasses();
		return sendSuccess(res, classes, "Classes retrieved successfully");
	} catch (error) {
		return next(error);
	}
}

/**
 * Create a new Section within a Class (Admin only)
 */
export async function createSection(req: Request, res: Response, next: NextFunction) {
	try {
		const parsed = createSectionSchema.safeParse(req.body);
		if (!parsed.success) {
			return next(new AppError(`Invalid input: ${parsed.error.issues[0]?.message}`, 400));
		}

		const section = await adminService.createSection(parsed.data);
		return sendSuccess(res, section, "Section created successfully", 201);
	} catch (error) {
		return next(error);
	}
}
