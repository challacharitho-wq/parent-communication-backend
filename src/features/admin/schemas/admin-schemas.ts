import { z } from "zod";

/**
 * Schema for creating a Teacher (Admin only)
 */
export const createTeacherSchema = z.object({
	name: z.string().min(2, "Name must be at least 2 characters"),
	email: z.string().email("Invalid email address"),
	phoneNumber: z.string().optional(),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

/**
 * Parent info embedded in student creation
 */
export const parentInfoSchema = z.object({
	name: z.string().min(2, "Parent name must be at least 2 characters"),
	email: z.string().email("Invalid parent email address"),
	phoneNumber: z.string().optional(),
	relationType: z.string().optional(), // "Father", "Mother", "Guardian"
});

/**
 * Schema for creating a Student (Admin only)
 * Parents are auto-created from the provided parent info
 */
export const createStudentSchema = z.object({
	name: z.string().min(2, "Student name must be at least 2 characters"),
	rollNumber: z.string().optional(),
	sectionId: z.string().min(1, "Section is required"),
	parents: z
		.array(parentInfoSchema)
		.min(1, "At least one parent is required")
		.max(2, "Maximum 2 parents allowed"),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;

/**
 * Schema for creating a Class (Admin only)
 */
export const createClassSchema = z.object({
	name: z.string().min(1, "Class name is required"), // e.g. "Grade 10"
});

export type CreateClassInput = z.infer<typeof createClassSchema>;

/**
 * Schema for creating a Section (Admin only)
 */
export const createSectionSchema = z.object({
	name: z.string().min(1, "Section name is required"), // e.g. "Section A"
	classId: z.string().min(1, "Class is required"),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
