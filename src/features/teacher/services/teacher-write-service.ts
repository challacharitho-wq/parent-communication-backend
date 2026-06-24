import { HTTP_STATUS } from "../../../constants/http-status";
import { prisma } from "../../../database";
import { AppError } from "../../../utils/app-error";

/** Resolves Teacher.id from User.id and verifies ownership of studentId via TeacherStudent. */
async function resolveTeacherAndVerifyStudent(teacherUserId: string, studentId: string) {
	const teacher = await prisma.teacher.findUnique({
		where: { userId: teacherUserId },
	});

	if (!teacher) {
		throw new AppError("No teacher profile found for this account", HTTP_STATUS.NOT_FOUND);
	}

	const link = await prisma.teacherStudent.findUnique({
		where: { teacherId_studentId: { teacherId: teacher.id, studentId } },
	});

	if (!link) {
		throw new AppError("You do not have permission to write records for this student", HTTP_STATUS.FORBIDDEN);
	}

	return teacher;
}

// ---------------------------------------------------------------------------
// 1. Attendance
// ---------------------------------------------------------------------------

export async function markAttendance(
	teacherUserId: string,
	studentId: string,
	status: string,
) {
	const teacher = await resolveTeacherAndVerifyStudent(teacherUserId, studentId);

	// Need sectionId for the upsert; load it from the student row
	const student = await prisma.student.findUnique({
		where: { id: studentId },
		select: { sectionId: true },
	});

	if (!student) {
		throw new AppError("Student not found", HTTP_STATUS.NOT_FOUND);
	}

	// Normalise status to uppercase to keep values consistent
	const normalisedStatus = status.toUpperCase();

	// Use start-of-today in UTC for the date key
	const today = new Date();
	today.setUTCHours(0, 0, 0, 0);

	const record = await prisma.attendance.upsert({
		where: { studentId_date: { studentId, date: today } },
		update: {
			status: normalisedStatus,
			recordedBy: teacher.id,
		},
		create: {
			studentId,
			sectionId: student.sectionId,
			date: today,
			status: normalisedStatus,
			recordedBy: teacher.id,
		},
	});

	return record;
}

// ---------------------------------------------------------------------------
// 2. Marks
// ---------------------------------------------------------------------------

export async function postMark(
	teacherUserId: string,
	studentId: string,
	assignmentId: string,
	marksObtained: number,
) {
	await resolveTeacherAndVerifyStudent(teacherUserId, studentId);

	const assignment = await prisma.assignment.findUnique({
		where: { id: assignmentId },
		select: { maxMarks: true, subjectId: true },
	});

	if (!assignment) {
		throw new AppError("Assignment not found", HTTP_STATUS.NOT_FOUND);
	}

	if (marksObtained > assignment.maxMarks) {
		throw new AppError(
			`marksObtained (${marksObtained}) exceeds assignment maxMarks (${assignment.maxMarks})`,
			HTTP_STATUS.BAD_REQUEST,
		);
	}

	if (marksObtained < 0) {
		throw new AppError("marksObtained cannot be negative", HTTP_STATUS.BAD_REQUEST);
	}

	const record = await prisma.marks.upsert({
		where: { studentId_assignmentId: { studentId, assignmentId } },
		update: { marksObtained },
		create: {
			studentId,
			assignmentId,
			subjectId: assignment.subjectId,
			marksObtained,
		},
	});

	return record;
}

// ---------------------------------------------------------------------------
// 3. Remarks
// ---------------------------------------------------------------------------

export async function postRemark(
	teacherUserId: string,
	studentId: string,
	message: string,
) {
	const teacher = await resolveTeacherAndVerifyStudent(teacherUserId, studentId);

	const record = await prisma.teacherRemark.create({
		data: {
			teacherId: teacher.id,
			studentId,
			remark: message,
		},
	});

	return record;
}

// ---------------------------------------------------------------------------
// 4. PTM Booking
// ---------------------------------------------------------------------------

export async function createPtmBooking(
	teacherUserId: string,
	parentId: string,
	studentId: string,
	bookingTime: Date,
	locationMode: string | undefined,
) {
	const teacher = await resolveTeacherAndVerifyStudent(teacherUserId, studentId);

	// Verify parent exists
	const parent = await prisma.parent.findUnique({ where: { id: parentId } });
	if (!parent) {
		throw new AppError("Parent not found", HTTP_STATUS.NOT_FOUND);
	}

	const record = await prisma.pTMBooking.create({
		data: {
			teacherId: teacher.id,
			parentId,
			studentId,
			bookingTime,
			status: "SCHEDULED",
			notes: locationMode,
		},
	});

	return record;
}
