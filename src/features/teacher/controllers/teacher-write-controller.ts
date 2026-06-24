import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../../utils/response";
import { AppError } from "../../../utils/app-error";
import { HTTP_STATUS } from "../../../constants/http-status";
import {
	createPtmBooking,
	markAttendance,
	postMark,
	postRemark,
} from "../services/teacher-write-service";

// POST /api/teacher/attendance
export async function markAttendanceHandler(request: Request, response: Response, next: NextFunction) {
	try {
		const { studentId, status } = request.body as { studentId?: string; status?: string };

		if (!studentId || !status) {
			throw new AppError("studentId and status are required", HTTP_STATUS.BAD_REQUEST);
		}

		const allowed = ["present", "absent"];
		if (!allowed.includes(status.toLowerCase())) {
			throw new AppError("status must be 'present' or 'absent'", HTTP_STATUS.BAD_REQUEST);
		}

		const data = await markAttendance(request.user!.id, studentId, status);
		sendSuccess(response, data, "Attendance recorded", 201);
	} catch (error) {
		next(error);
	}
}

// POST /api/teacher/marks
export async function postMarkHandler(request: Request, response: Response, next: NextFunction) {
	try {
		const { studentId, assignmentId, marksObtained } = request.body as {
			studentId?: string;
			assignmentId?: string;
			marksObtained?: number;
		};

		if (!studentId || !assignmentId || marksObtained === undefined) {
			throw new AppError("studentId, assignmentId and marksObtained are required", HTTP_STATUS.BAD_REQUEST);
		}

		if (typeof marksObtained !== "number") {
			throw new AppError("marksObtained must be a number", HTTP_STATUS.BAD_REQUEST);
		}

		const data = await postMark(request.user!.id, studentId, assignmentId, marksObtained);
		sendSuccess(response, data, "Mark recorded", 201);
	} catch (error) {
		next(error);
	}
}

// POST /api/teacher/remarks
export async function postRemarkHandler(request: Request, response: Response, next: NextFunction) {
	try {
		const { studentId, message } = request.body as { studentId?: string; message?: string };

		if (!studentId || !message) {
			throw new AppError("studentId and message are required", HTTP_STATUS.BAD_REQUEST);
		}

		const data = await postRemark(request.user!.id, studentId, message);
		sendSuccess(response, data, "Remark posted", 201);
	} catch (error) {
		next(error);
	}
}

// POST /api/teacher/ptm
export async function createPtmHandler(request: Request, response: Response, next: NextFunction) {
	try {
		const { parentId, studentId, bookingTime, locationMode } = request.body as {
			parentId?: string;
			studentId?: string;
			bookingTime?: string;
			locationMode?: string;
		};

		if (!parentId || !studentId || !bookingTime) {
			throw new AppError("parentId, studentId and bookingTime are required", HTTP_STATUS.BAD_REQUEST);
		}

		const parsedTime = new Date(bookingTime);
		if (Number.isNaN(parsedTime.getTime())) {
			throw new AppError("bookingTime must be a valid ISO date string", HTTP_STATUS.BAD_REQUEST);
		}

		const data = await createPtmBooking(request.user!.id, parentId, studentId, parsedTime, locationMode);
		sendSuccess(response, data, "PTM booking created", 201);
	} catch (error) {
		next(error);
	}
}
