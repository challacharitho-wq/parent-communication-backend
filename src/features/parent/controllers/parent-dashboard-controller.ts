import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../../utils/response";
import { getParentDashboard } from "../services/parent-dashboard-service";

export async function getParentDashboardHandler(
	request: Request,
	response: Response,
	next: NextFunction,
) {
	try {
		const data = await getParentDashboard(request.user!.id);
		sendSuccess(response, data);
	} catch (error) {
		next(error);
	}
}
