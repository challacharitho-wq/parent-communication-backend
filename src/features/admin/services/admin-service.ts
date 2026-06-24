import { auth } from "../../../auth";
import { prisma } from "../../../database";
import { emailService } from "../../../services/email-service";
import { AppError } from "../../../utils/app-error";
import { generateTempPassword } from "../../../utils/password-utils";
import type {
	CreateClassInput,
	CreateSectionInput,
	CreateStudentInput,
	CreateTeacherInput,
} from "../schemas/admin-schemas";

export class AdminService {
	// ──────────────────────────────────────────────
	// Teacher Management
	// ──────────────────────────────────────────────

	/**
	 * Create a Teacher user account + Teacher profile
	 * Sends welcome email with temporary password
	 */
	public async createTeacher(data: CreateTeacherInput) {
		return prisma.$transaction(async (tx) => {
			// Check if email already exists
			const existingUser = await tx.user.findUnique({
				where: { email: data.email },
			});

			if (existingUser) {
				throw new AppError("A user with this email already exists", 409);
			}

			const tempPassword = generateTempPassword();

			// Create user via Better Auth (handles password hashing)
			const authResult = await auth.api.signUpEmail({
				body: {
					name: data.name,
					email: data.email,
					password: tempPassword,
				},
			});

			if (!authResult?.user) {
				throw new AppError("Failed to create user account", 500);
			}

			// Update user with role, mustChangePassword, and phone
			const user = await tx.user.update({
				where: { id: authResult.user.id },
				data: {
					role: "TEACHER",
					mustChangePassword: true,
					phoneNumber: data.phoneNumber || null,
					emailVerified: true,
				},
			});

			// Create Teacher profile
			const teacher = await tx.teacher.create({
				data: {
					userId: user.id,
				},
				include: {
					user: {
						select: {
							id: true,
							name: true,
							email: true,
							role: true,
							phoneNumber: true,
							status: true,
							createdAt: true,
						},
					},
				},
			});

			// Send welcome email with temp password
			await emailService.sendWelcomeEmail(data.email, data.name, tempPassword, "TEACHER");

			return teacher;
		});
	}

	/**
	 * List all teachers with user info
	 */
	public async listTeachers() {
		return prisma.teacher.findMany({
			include: {
				user: {
					select: {
						id: true,
						name: true,
						email: true,
						role: true,
						phoneNumber: true,
						status: true,
						mustChangePassword: true,
						createdAt: true,
					},
				},
				teacherClasses: {
					include: {
						class: true,
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});
	}

	// ──────────────────────────────────────────────
	// Student Management (auto-creates Parent accounts)
	// ──────────────────────────────────────────────

	/**
	 * Create a Student record and auto-create Parent user accounts
	 * For each parent:
	 *   - If email is new: create User + Parent profile + send welcome email
	 *   - If email exists: reuse existing Parent profile
	 *   - Link via StudentParent junction
	 */
	public async createStudent(data: CreateStudentInput) {
		return prisma.$transaction(async (tx) => {
			// Validate section exists
			const section = await tx.section.findUnique({
				where: { id: data.sectionId },
				include: { class: true },
			});

			if (!section) {
				throw new AppError("Section not found", 404);
			}

			// Create student record
			const student = await tx.student.create({
				data: {
					name: data.name,
					rollNumber: data.rollNumber || null,
					sectionId: data.sectionId,
				},
			});

			// Process each parent
			const linkedParents = [];

			for (const parentData of data.parents) {
				const existingUser = await tx.user.findUnique({
					where: { email: parentData.email },
					include: { parent: true },
				});

				let parentRecord: any;

				if (existingUser) {
					// User exists — verify they are a PARENT
					if (existingUser.role !== "PARENT") {
						throw new AppError(
							`User ${parentData.email} already exists with role ${existingUser.role}. Cannot link as parent.`,
							409,
						);
					}

					// Reuse existing parent profile
					if (existingUser.parent) {
						parentRecord = existingUser.parent;
					} else {
						// Edge case: user has PARENT role but no Parent profile
						parentRecord = await tx.parent.create({
							data: { userId: existingUser.id },
						});
					}
				} else {
					// New parent — create user account + parent profile
					const tempPassword = generateTempPassword();

					const authResult = await auth.api.signUpEmail({
						body: {
							name: parentData.name,
							email: parentData.email,
							password: tempPassword,
						},
					});

					if (!authResult?.user) {
						throw new AppError(`Failed to create parent account for ${parentData.email}`, 500);
					}

					// Update user with role, mustChangePassword, and phone
					await tx.user.update({
						where: { id: authResult.user.id },
						data: {
							role: "PARENT",
							mustChangePassword: true,
							phoneNumber: parentData.phoneNumber || null,
							emailVerified: true,
						},
					});

					parentRecord = await tx.parent.create({
						data: { userId: authResult.user.id },
					});

					// Send welcome email with temp password
					await emailService.sendWelcomeEmail(
						parentData.email,
						parentData.name,
						tempPassword,
						"PARENT",
					);
				}

				// Create StudentParent link
				await tx.studentParent.upsert({
					where: {
						studentId_parentId: {
							studentId: student.id,
							parentId: parentRecord.id,
						},
					},
					create: {
						studentId: student.id,
						parentId: parentRecord.id,
						relationType: parentData.relationType || null,
					},
					update: {
						relationType: parentData.relationType || null,
					},
				});

				linkedParents.push({
					parentId: parentRecord.id,
					email: parentData.email,
					name: parentData.name,
					relationType: parentData.relationType,
					isNewAccount: !existingUser,
				});
			}

			// Return full student with parents
			const fullStudent = await tx.student.findUnique({
				where: { id: student.id },
				include: {
					section: {
						include: { class: true },
					},
					studentParents: {
						include: {
							parent: {
								include: {
									user: {
										select: {
											id: true,
											name: true,
											email: true,
											phoneNumber: true,
											status: true,
										},
									},
								},
							},
						},
					},
				},
			});

			return { student: fullStudent, linkedParents };
		});
	}

	/**
	 * List all students with section, class, and parent info
	 */
	public async listStudents() {
		return prisma.student.findMany({
			include: {
				section: {
					include: { class: true },
				},
				studentParents: {
					include: {
						parent: {
							include: {
								user: {
									select: {
										id: true,
										name: true,
										email: true,
										phoneNumber: true,
										status: true,
									},
								},
							},
						},
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});
	}

	/**
	 * List all parents with their linked students
	 */
	public async listParents() {
		return prisma.parent.findMany({
			include: {
				user: {
					select: {
						id: true,
						name: true,
						email: true,
						role: true,
						phoneNumber: true,
						status: true,
						mustChangePassword: true,
						createdAt: true,
					},
				},
				studentParents: {
					include: {
						student: {
							include: {
								section: {
									include: { class: true },
								},
							},
						},
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});
	}

	// ──────────────────────────────────────────────
	// Class & Section Management
	// ──────────────────────────────────────────────

	/**
	 * Create a new Class (e.g. "Grade 10")
	 */
	public async createClass(data: CreateClassInput) {
		return prisma.class.create({
			data: { name: data.name },
			include: { sections: true },
		});
	}

	/**
	 * List all classes with their sections
	 */
	public async listClasses() {
		return prisma.class.findMany({
			include: {
				sections: {
					orderBy: { name: "asc" },
				},
			},
			orderBy: { name: "asc" },
		});
	}

	/**
	 * Create a section within a class (e.g. "Section A" in Grade 10)
	 */
	public async createSection(data: CreateSectionInput) {
		// Validate class exists
		const classExists = await prisma.class.findUnique({
			where: { id: data.classId },
		});

		if (!classExists) {
			throw new AppError("Class not found", 404);
		}

		return prisma.section.create({
			data: {
				name: data.name,
				classId: data.classId,
			},
			include: { class: true },
		});
	}
}

export const adminService = new AdminService();
