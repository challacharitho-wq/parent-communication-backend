import "dotenv/config";
import { prisma } from "../src/database";
import { auth } from "../src/auth";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@parentportal.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123456";
const ADMIN_NAME = process.env.ADMIN_NAME || "Portal Admin";

async function main() {
	console.log("🌱 Seeding database...\n");

	// Check if admin already exists
	const existingAdmin = await prisma.user.findUnique({
		where: { email: ADMIN_EMAIL },
	});

	if (existingAdmin) {
		console.log(`✅ Admin user already exists: ${ADMIN_EMAIL}`);
		console.log("   Skipping seed.\n");
		return;
	}

	// Create admin user via Better Auth (handles password hashing)
	const result = await auth.api.signUpEmail({
		body: {
			name: ADMIN_NAME,
			email: ADMIN_EMAIL,
			password: ADMIN_PASSWORD,
		},
	});

	if (!result?.user) {
		throw new Error("Failed to create admin user via Better Auth");
	}

	// Update with ADMIN role and mark email as verified
	await prisma.user.update({
		where: { id: result.user.id },
		data: {
			role: "ADMIN",
			mustChangePassword: true,
			emailVerified: true,
			status: "ACTIVE",
		},
	});

	console.log("✅ Admin user created successfully!\n");
	console.log("   ┌─────────────────────────────────────────┐");
	console.log(`   │ Email:    ${ADMIN_EMAIL.padEnd(30)}│`);
	console.log(`   │ Password: ${ADMIN_PASSWORD.padEnd(30)}│`);
	console.log("   │ Role:     ADMIN                         │");
	console.log("   └─────────────────────────────────────────┘");
	console.log("\n   ⚠️  You will be required to change this password on first login.\n");
}

main()
	.catch((e) => {
		console.error("❌ Seed failed:", e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
