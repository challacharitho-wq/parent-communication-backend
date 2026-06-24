import nodemailer from "nodemailer";
import { env } from "../config/env";

class EmailService {
	private transporter = nodemailer.createTransport({
		host: env.SMTP_HOST,
		port: env.SMTP_PORT,
		secure: env.SMTP_PORT === 465, // true for 465, false for other ports
		auth: {
			user: env.SMTP_USER,
			pass: env.SMTP_PASS,
		},
	});

	private async sendMail(to: string, subject: string, html: string): Promise<boolean> {
		try {
			await this.transporter.sendMail({
				from: `"Parent Portal" <${env.SMTP_USER}>`,
				to,
				subject,
				html,
			});
			return true;
		} catch (error) {
			console.error(`Failed to send email to ${to}:`, error);
			return false;
		}
	}

	/**
	 * Send Welcome Email with Temporary Password
	 */
	public async sendWelcomeEmail(
		to: string,
		name: string,
		tempPassword: string,
		role: string,
	): Promise<boolean> {
		const subject = "Welcome to the Parent Communication Portal";
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
				<h2 style="color: #2b6cb0;">Welcome to the Portal!</h2>
				<p>Hello <strong>${name}</strong>,</p>
				<p>Your account has been created as a <strong>${role}</strong> by the school administrator.</p>
				
				<div style="background-color: #f7fafc; padding: 15px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #2b6cb0;">
					<p style="margin: 0 0 10px 0;">Below are your temporary login credentials:</p>
					<p style="margin: 5px 0;"><strong>Email:</strong> ${to}</p>
					<p style="margin: 5px 0;"><strong>Temporary Password:</strong> <code style="background-color: #edf2f7; padding: 2px 6px; border-radius: 4px; font-size: 1.1em;">${tempPassword}</code></p>
				</div>
				
				<p style="color: #e53e3e; font-weight: bold;">Important: You will be required to change this password upon your first sign-in.</p>
				<p>Please click the link below to access the login page:</p>
				<p><a href="${env.BETTER_AUTH_URL}" style="display: inline-block; padding: 10px 20px; background-color: #2b6cb0; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Login to Portal</a></p>
				
				<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
				<p style="font-size: 0.8em; color: #718096;">This is an automated message. Please do not reply directly to this email.</p>
			</div>
		`;
		return this.sendMail(to, subject, html);
	}

	/**
	 * Send Forgot Password / Verification OTP
	 */
	public async sendForgotPasswordOtp(to: string, name: string, otpCode: string): Promise<boolean> {
		const subject = "Password Reset Code - Parent Portal";
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
				<h2 style="color: #2b6cb0;">Reset Your Password</h2>
				<p>Hello <strong>${name}</strong>,</p>
				<p>We received a request to reset the password for your account. Use the verification code below to proceed:</p>
				
				<div style="text-align: center; margin: 30px 0;">
					<span style="font-size: 2em; font-weight: bold; letter-spacing: 4px; background-color: #edf2f7; padding: 10px 25px; border-radius: 6px; border: 1px dashed #cbd5e0; color: #2d3748;">
						${otpCode}
					</span>
				</div>
				
				<p>This code is valid for 10 minutes. If you did not request a password reset, please ignore this email.</p>
				
				<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
				<p style="font-size: 0.8em; color: #718096;">If you have any security concerns, please contact your administrator.</p>
			</div>
		`;
		return this.sendMail(to, subject, html);
	}

	/**
	 * Send Password Reset Confirmation
	 */
	public async sendPasswordResetConfirmation(to: string, name: string): Promise<boolean> {
		const subject = "Password Changed Successfully";
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
				<h2 style="color: #38a169;">Password Reset Successful</h2>
				<p>Hello <strong>${name}</strong>,</p>
				<p>This email is to confirm that the password for your account has been successfully changed.</p>
				<p>If you did not perform this change, please contact your school administrator immediately as your account security may be compromised.</p>
				
				<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
				<p style="font-size: 0.8em; color: #718096;">Thank you,<br/>Parent Portal Administration</p>
			</div>
		`;
		return this.sendMail(to, subject, html);
	}

	/**
	 * Send Password Reset Link Email (Better Auth forgot password flow)
	 */
	public async sendResetPasswordEmail(
		to: string,
		name: string,
		resetUrl: string,
	): Promise<boolean> {
		const subject = "Reset Your Password - Parent Portal";
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
				<h2 style="color: #2b6cb0;">Reset Your Password</h2>
				<p>Hello <strong>${name}</strong>,</p>
				<p>We received a request to reset the password for your account. Click the button below to set a new password:</p>
				
				<div style="text-align: center; margin: 30px 0;">
					<a href="${resetUrl}" style="display: inline-block; padding: 12px 30px; background-color: #2b6cb0; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 1.1em;">Reset Password</a>
				</div>
				
				<p>If you didn't request this, you can safely ignore this email. The link will expire in 1 hour.</p>
				<p style="font-size: 0.85em; color: #718096;">If the button doesn't work, copy and paste this link into your browser:</p>
				<p style="font-size: 0.8em; word-break: break-all; color: #4a5568;">${resetUrl}</p>
				
				<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
				<p style="font-size: 0.8em; color: #718096;">If you have any security concerns, please contact your administrator.</p>
			</div>
		`;
		return this.sendMail(to, subject, html);
	}
}

export const emailService = new EmailService();
