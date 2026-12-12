import { PrismaClient, EventCategory, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD;
  if (password) {
    await prisma.user.upsert({ where: { email }, update: { role: UserRole.ADMIN }, create: { name: process.env.ADMIN_NAME ?? 'System Admin', email, passwordHash: await bcrypt.hash(password, 12), role: UserRole.ADMIN } });
  }
  const examples = [
    { code: 'MUM-MUSIC-001', name: 'Indie Nights: Live in Mumbai', venue: 'Jio World Garden, Mumbai', category: EventCategory.CONCERT, startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14), ticketPrice: '1499', totalSeats: 500, availableSeats: 500, description: 'An evening of independent music and emerging artists.' },
    { code: 'MUM-TECH-002', name: 'Build Forward Developer Summit', venue: 'NESCO Convention Centre, Mumbai', category: EventCategory.CONFERENCE, startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 25), ticketPrice: '2499', totalSeats: 300, availableSeats: 300, description: 'Talks and workshops on modern software engineering.' },
    { code: 'MUM-SPORT-003', name: 'Mumbai City Football Night', venue: 'Mumbai Football Arena', category: EventCategory.SPORTS, startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 35), ticketPrice: '799', totalSeats: 1200, availableSeats: 1200, description: 'A night of live football and stadium atmosphere.' }
  ];
  for (const event of examples) await prisma.event.upsert({ where: { code: event.code }, update: {}, create: event });
}
main().finally(async () => prisma.$disconnect());
