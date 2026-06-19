import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../../utils/app-error";
import { sendSuccess } from "../../../utils/response";
import { changeTempPasswordSchema } from "../schemas/auth-schemas";
import { authService } from "../services/auth-service";

/**
 * Controller to handle temporary password change
 */
export async function changeTempPassword(req: Request, res: Response, next: NextFunction) {
	try {
		if (!req.user) {
			return next(new AppError("Unauthorized", 401));
		}

		// Validate request body
		const parsed = changeTempPasswordSchema.safeParse(req.body);
		if (!parsed.success) {
			return next(new AppError(`Invalid input: ${parsed.error.issues[0]?.message}`, 400));
		}

		const { currentPassword, newPassword } = parsed.data;

		// Convert express headers to standard Headers object
		const headers = new Headers();
		for (const [key, value] of Object.entries(req.headers)) {
			if (typeof value === "string") {
				headers.set(key, value);
			} else if (Array.isArray(value)) {
				for (const val of value) {
					headers.append(key, val);
				}
			}
		}

		await authService.changeTempPassword(req.user.id, currentPassword, newPassword, headers);

		return sendSuccess(
			res,
			null,
			"Password changed successfully. You can now use the portal.",
			200,
		);
	} catch (error) {
		return next(error);
	}
}
