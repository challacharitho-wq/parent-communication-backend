import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../../utils/response";
import { getParentSchedule } from "../services/parent-schedule-service";

export async function getParentScheduleHandler(
	request: Request,
	response: Response,
	next: NextFunction,
) {
	try {
		const month = (request.query.month as string) ?? new Date().toISOString().slice(0, 7);
		const data = await getParentSchedule(request.user!.id, month);
		sendSuccess(response, data);
	} catch (error) {
		next(error);
	}
}
