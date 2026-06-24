import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../../utils/response";
import { getTeacherDashboard } from "../services/teacher-dashboard-service";

export async function getTeacherDashboardHandler(
	request: Request,
	response: Response,
	next: NextFunction,
) {
	try {
		const data = await getTeacherDashboard(request.user!.id);
		sendSuccess(response, data);
	} catch (error) {
		next(error);
	}
}
