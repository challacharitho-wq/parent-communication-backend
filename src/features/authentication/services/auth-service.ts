import { auth } from "../../../auth";
import { prisma } from "../../../database";
import { AppError } from "../../../utils/app-error";

export class AuthService {
	/**
	 * Change temporary password and update mustChangePassword flag to false
	 */
	public async changeTempPassword(
		userId: string,
		currentPassword: string,
		newPassword: string,
		headers: Headers,
	): Promise<void> {
		try {
			// Change the password using Better Auth api
			await auth.api.changePassword({
				body: {
					currentPassword,
					newPassword,
				},
				headers,
			});

			// If changePassword succeeded, clear mustChangePassword flag
			await prisma.user.update({
				where: { id: userId },
				data: { mustChangePassword: false },
			});
		} catch (error: any) {
			console.error("Change temp password error:", error);
			// Wrap Better Auth errors in AppError
			throw new AppError(error.message || "Failed to change password", 400);
		}
	}
}

export const authService = new AuthService();
