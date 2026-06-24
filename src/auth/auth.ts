import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP, openAPI, twoFactor } from "better-auth/plugins";
import { env } from "../config/env";
import { prisma } from "../database";
import { emailService } from "../services/email-service";

export const auth = betterAuth({
	database: prismaAdapter(prisma, {
		provider: "postgresql",
	}),
	secret: env.BETTER_AUTH_SECRET,
	baseURL: env.BETTER_AUTH_URL,
	trustedOrigins: [env.BETTER_AUTH_URL, env.FRONTEND_URL],
	emailAndPassword: {
		enabled: true,
		sendResetPassword: async ({ user, url }) => {
			await emailService.sendResetPasswordEmail(user.email, user.name, url);
		},
	},
	user: {
		additionalFields: {
			role: {
				type: "string",
				required: true,
				defaultValue: "PARENT",
			},
			status: {
				type: "string",
				required: true,
				defaultValue: "ACTIVE",
			},
			mustChangePassword: {
				type: "boolean",
				required: true,
				defaultValue: false,
			},
			phoneNumber: {
				type: "string",
				required: false,
			},
			phoneVerified: {
				type: "boolean",
				required: false,
				defaultValue: false,
			},
		},
	},
	socialProviders: {
		google: {
			clientId: env.GOOGLE_CLIENT_ID,
			clientSecret: env.GOOGLE_CLIENT_SECRET,
			mapProfileToUser: async (profile) => {
				if (!profile.email) {
					throw new Error("Email is required for Google login");
				}

				// Enforce: Admin only for Google Login.
				// User must already exist in the database with the ADMIN role.
				const existingUser = await prisma.user.findUnique({
					where: { email: profile.email },
				});

				if (existingUser?.role !== "ADMIN") {
					throw new Error("Google Login is restricted to Admin accounts only.");
				}

				return {
					name: profile.name || existingUser.name,
					email: profile.email,
					image: profile.picture || existingUser.image,
				};
			},
		},
	},
	appName: "Parent Portal",
	advanced: {
		useSecureCookies: true,
		cookieOptions: {
			sessionToken: {
				attributes: {
					sameSite: "none",
					secure: true,
				},
			},
		},
	},
	plugins: [
		twoFactor({
			issuer: "Parent Portal",
			skipVerificationOnEnable: false,
			backupCodeOptions: {
				storeBackupCodes: "encrypted",
			},
		}),
		emailOTP({
			sendVerificationOTP: async ({ email, otp, type }) => {
				const user = await prisma.user.findUnique({
					where: { email },
				});
				const name = user?.name || "User";

				if ((type as string) === "forget-password" || (type as string) === "forgot-password") {
					await emailService.sendForgotPasswordOtp(email, name, otp);
				} else {
					// Fallback/Verification OTP
					await emailService.sendForgotPasswordOtp(email, name, otp);
				}
			},
		}),
		openAPI(),
	],
});
