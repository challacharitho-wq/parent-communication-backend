import { HTTP_STATUS } from "../../../constants/http-status";
import { prisma } from "../../../database";
import { AppError } from "../../../utils/app-error";

export async function getParentDashboard(parentUserId: string) {
	// Find parent profile first using parentUserId (User.id)
	const parent = await prisma.parent.findUnique({
		where: { userId: parentUserId },
	});

	if (!parent) {
		throw new AppError("No parent profile found for this account", HTTP_STATUS.NOT_FOUND);
	}

	// Find the student linked to this parent
	const student = await prisma.student.findFirst({
		where: {
			studentParents: {
				some: {
					parentId: parent.id,
				},
			},
		},
		include: {
			section: {
				include: {
					class: true,
				},
			},
			teacherStudents: {
				take: 1,
				include: {
					teacher: {
						include: {
							user: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
				},
			},
		},
	});

	if (!student) {
		throw new AppError("No student linked to this parent account", HTTP_STATUS.NOT_FOUND);
	}

	const [attendanceRecords, grades, activeHomeworkCount, recentTeacherUpdates] = await Promise.all([
		prisma.attendance.findMany({
			where: { studentId: student.id },
		}),
		prisma.marks.findMany({
			where: { studentId: student.id },
			include: { assignment: true },
		}),
		prisma.assignment.count({
			where: {
				classId: student.section.classId,
				marks: {
					none: {
						studentId: student.id,
					},
				},
			},
		}),
		prisma.teacherRemark.findMany({
			where: { studentId: student.id },
			orderBy: { createdAt: "desc" },
			take: 10,
			include: {
				teacher: {
					include: {
						user: {
							select: {
								id: true,
								name: true,
							},
						},
					},
				},
			},
		}),
	]);

	const presentDays = attendanceRecords.filter(
		(record) => record.status.toLowerCase() === "present",
	).length;
	const attendanceRate =
		attendanceRecords.length === 0 ? 0 : Math.round((presentDays / attendanceRecords.length) * 100);

	const gpa =
		grades.length === 0
			? 0
			: Number(
					(
						grades.reduce((sum, mark) => {
							const max = mark.assignment?.maxMarks || 100;
							const percentage = mark.marksObtained / max;
							const contribution = Math.min(4.0, Math.max(0.0, percentage * 4.0));
							return sum + contribution;
						}, 0) / grades.length
					).toFixed(2),
				);

	const classGrade = student.section.class.name;
	const firstTeacherStudent = student.teacherStudents[0];
	const homeroomTeacher = firstTeacherStudent
		? {
				id: firstTeacherStudent.teacher.id,
				name: firstTeacherStudent.teacher.user.name,
			}
		: null;

	return {
		student: {
			id: student.id,
			name: student.name,
			classGrade,
			rollNumber: student.rollNumber,
			homeroomTeacher,
		},
		attendanceRate,
		gpa,
		activeHomeworkCount,
		recentTeacherUpdates: recentTeacherUpdates.map((update) => ({
			id: update.id,
			statusType: "Teacher Remark",
			message: update.remark,
			date: update.createdAt,
			teacher: {
				id: update.teacher.id,
				name: update.teacher.user.name,
			},
			subject: null,
		})),
	};
}
