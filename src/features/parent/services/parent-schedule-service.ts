import { HTTP_STATUS } from "../../../constants/http-status";
import { prisma } from "../../../database";
import { AppError } from "../../../utils/app-error";

function getMonthRange(month: string) {
	const [year, monthIndex] = month.split("-").map(Number);

	if (!year || !monthIndex || monthIndex < 1 || monthIndex > 12) {
		throw new AppError("Invalid month. Use YYYY-MM format.", HTTP_STATUS.BAD_REQUEST);
	}

	const start = new Date(Date.UTC(year, monthIndex - 1, 1));
	const end = new Date(Date.UTC(year, monthIndex, 0, 23, 59, 59, 999));

	return { start, end };
}

export async function getParentSchedule(parentUserId: string, month: string) {
	const { start, end } = getMonthRange(month);

	const parent = await prisma.parent.findUnique({
		where: { userId: parentUserId },
	});

	if (!parent) {
		throw new AppError("No parent profile found for this account", HTTP_STATUS.NOT_FOUND);
	}

	const students = await prisma.student.findMany({
		where: {
			studentParents: {
				some: {
					parentId: parent.id,
				},
			},
		},
		select: {
			id: true,
			section: {
				include: {
					class: true,
				},
			},
		},
	});

	if (students.length === 0) {
		throw new AppError("No student linked to this parent account", HTTP_STATUS.NOT_FOUND);
	}

	const studentIds = students.map((student) => student.id);
	const classIds = [...new Set(students.map((student) => student.section.classId))];

	const [meetings, homework] = await Promise.all([
		prisma.pTMBooking.findMany({
			where: {
				parentId: parent.id,
				bookingTime: { gte: start, lte: end },
			},
			include: {
				teacher: {
					include: {
						user: { select: { name: true } },
					},
				},
				student: { select: { name: true } },
			},
		}),
		prisma.assignment.findMany({
			where: {
				classId: { in: classIds },
				dueDate: { gte: start, lte: end },
			},
			include: {
				subject: { select: { name: true } },
				marks: {
					where: { studentId: { in: studentIds } },
					select: { studentId: true },
				},
			},
		}),
	]);

	const events = [
		...meetings.map((meeting) => ({
			id: meeting.id,
			type: "meeting" as const,
			title: `PTM with ${meeting.teacher.user.name}`,
			date: meeting.bookingTime,
			student: meeting.student.name,
			status: meeting.status,
			locationMode: meeting.notes || "In Person",
		})),
		...homework.map((item) => {
			const isSubmitted = item.marks.length > 0;
			return {
				id: item.id,
				type: "homework" as const,
				title: item.title,
				date: item.dueDate,
				subject: item.subject.name,
				status: isSubmitted ? "submitted" : "assigned",
			};
		}),
	].sort((a, b) => a.date.getTime() - b.date.getTime());

	return { month, events };
}
