import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || process.env.CONFIRM_ADMIN_PROMOTION !== "YES") {
    throw new Error(
      "Set ADMIN_EMAIL to the existing account email and CONFIRM_ADMIN_PROMOTION=YES before running this script.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, fullName: true, email: true, role: true, isActive: true },
  });

  if (!user) throw new Error("No account exists with this email. Register a normal account first.");
  if (!user.isActive) throw new Error("This account is disabled. Enable it before promotion.");
  if (user.role === "ADMIN") {
    console.log(`Already an administrator: ${user.email}`);
    return;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    }),
    prisma.session.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  console.log(`Administrator role granted to ${user.fullName} (${user.email}).`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
