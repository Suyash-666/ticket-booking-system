import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('authenticated booking flow (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const email = `assessment-${suffix}@example.test`;
  const code = `TDD-${suffix}`;
  let eventId: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    prisma = module.get(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    if (eventId) {
      await prisma.booking.deleteMany({ where: { eventId } });
      await prisma.event.deleteMany({ where: { id: eventId } });
    }
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('registers and logs in a customer, creates an event as admin, books, cancels, and restores seats once', async () => {
    const server = app.getHttpServer();
    const registered = await request(server).post('/api/auth/register').send({ name: 'Assessment Customer', email, password: 'CustomerPass123!' }).expect(201);
    expect(registered.body.user).toMatchObject({ email, role: 'USER' });
    const customerLogin = await request(server).post('/api/auth/login').send({ email, password: 'CustomerPass123!' }).expect(201);
    const customerToken = customerLogin.body.accessToken as string;

    const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) throw new Error('ADMIN_PASSWORD must be configured for seeded-admin integration coverage');
    const adminLogin = await request(server).post('/api/auth/login').send({ email: adminEmail, password: adminPassword }).expect(201);
    const adminToken = adminLogin.body.accessToken as string;
    const startsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const created = await request(server).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      code, name: 'TDD Integration Concert', description: 'Temporary end-to-end test event', venue: 'Assessment Hall', category: 'CONCERT', startsAt, ticketPrice: 125.5, totalSeats: 4,
    }).expect(201);
    eventId = created.body.id;
    await request(server).post('/api/events').set('Authorization', `Bearer ${customerToken}`).send({
      code: `${code}-NO`, name: 'Forbidden Event', venue: 'Assessment Hall', category: 'CONCERT', startsAt, ticketPrice: 10, totalSeats: 1,
    }).expect(403);

    const booking = await request(server).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${customerToken}`).send({ tickets: 2 }).expect(201);
    expect(Number(booking.body.unitPrice)).toBe(125.5);
    expect(Number(booking.body.totalPrice)).toBe(251);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(2);

    await request(server).post(`/api/bookings/${booking.body.id}/cancel`).set('Authorization', `Bearer ${customerToken}`).expect(201).expect(({ body }) => expect(body.message).toBe('Booking cancelled and seats restored'));
    await request(server).post(`/api/bookings/${booking.body.id}/cancel`).set('Authorization', `Bearer ${customerToken}`).expect(201).expect(({ body }) => expect(body.message).toBe('Booking already cancelled'));
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(4);
  });
});
