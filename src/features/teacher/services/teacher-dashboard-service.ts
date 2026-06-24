import { HTTP_STATUS } from "../../../constants/http-status";
import { prisma } from "../../../database";
import { AppError } from "../../../utils/app-error";

function startOfToday() {
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	return today;
}

function endOfToday() {
	const today = new Date();
	today.setHours(23, 59, 59, 999);
	return today;
}

export async function getTeacherDashboard(teacherUserId: string) {
	// Find the Teacher profile first using teacherUserId (User.id)
	const teacher = await prisma.teacher.findUnique({
		where: { userId: teacherUserId },
	});

	if (!teacher) {
		throw new AppError("No teacher profile found for this account", HTTP_STATUS.NOT_FOUND);
	}

	const students = await prisma.student.findMany({
		where: {
			teacherStudents: {
				some: {
					teacherId: teacher.id,
				},
			},
		},
		select: {
			id: true,
			name: true,
			section: {
				include: {
					class: true,
				},
			},
		},
	});

	const studentIds = students.map((student) => student.id);
	const classIds = [...new Set(students.map((student) => student.section.classId))];

	const [
		attendanceRecords,
		homeworkRecords,
		todaysMeetings,
		pendingPtmCount,
		teacherClassesRecord,
	] = await Promise.all([
		studentIds.length === 0
			? Promise.resolve([])
			: prisma.attendance.findMany({
					where: { studentId: { in: studentIds } },
				}),
		classIds.length === 0
			? Promise.resolve([])
			: prisma.assignment.findMany({
					where: { classId: { in: classIds } },
					include: {
						marks: {
							where: { studentId: { in: studentIds } },
						},
					},
				}),
		prisma.pTMBooking.findMany({
			where: {
				teacherId: teacher.id,
				bookingTime: { gte: startOfToday(), lte: endOfToday() },
			},
			include: {
				parent: {
					include: {
						user: { select: { name: true } },
					},
				},
				student: { select: { name: true } },
			},
			orderBy: { bookingTime: "asc" },
		}),
		prisma.pTMBooking.count({
			where: {
				teacherId: teacher.id,
				status: {
					in: ["pending", "PENDING", "scheduled", "SCHEDULED"],
				},
			},
		}),
		prisma.teacherClass.findMany({
			where: { teacherId: teacher.id },
			include: {
				class: {
					include: {
						assignments: {
							include: {
								subject: true,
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
	const classAttendanceRate =
		attendanceRecords.length === 0 ? 0 : Math.round((presentDays / attendanceRecords.length) * 100);

	// Calculate tasks graded/completed ratio
	const studentCountPerClass: Record<string, number> = {};
	for (const student of students) {
		const cid = student.section.classId;
		studentCountPerClass[cid] = (studentCountPerClass[cid] || 0) + 1;
	}

	let totalTasks = 0;
	let gradedCount = 0;
	for (const item of homeworkRecords) {
		totalTasks += studentCountPerClass[item.classId] || 0;
		gradedCount += item.marks.length;
	}
	const tasksGradedRatio = totalTasks === 0 ? 0 : Number((gradedCount / totalTasks).toFixed(2));

	// Calculate unique taught subjects list
	const taughtSubjectsList: { id: string; name: string; classGrade: string }[] = [];
	const seen = new Set<string>();
	for (const tc of teacherClassesRecord) {
		const className = tc.class.name;
		for (const assignment of tc.class.assignments) {
			const subject = assignment.subject;
			const key = `${subject.id}-${className}`;
			if (!seen.has(key)) {
				seen.add(key);
				taughtSubjectsList.push({
					id: subject.id,
					name: subject.name,
					classGrade: className,
				});
			}
		}
	}

	return {
		activeStudentCount: students.length,
		classAttendanceRate,
		tasksGradedRatio,
		todaysSchedule: [
			...taughtSubjectsList.map((subject) => ({
				id: subject.id,
				type: "class" as const,
				title: `${subject.name} (${subject.classGrade})`,
			})),
			...todaysMeetings.map((meeting) => ({
				id: meeting.id,
				type: "ptm" as const,
				title: `PTM — ${meeting.student.name}`,
				scheduledAt: meeting.bookingTime,
				parent: meeting.parent.user.name,
				status: meeting.status,
				locationMode: meeting.notes || "School",
			})),
		],
		ptmCount: pendingPtmCount,
	};
}
