import { BadRequestException, ConflictException } from '@nestjs/common';
import { EventsService } from './events.service';
import { Prisma } from '@prisma/client';

describe('EventsService', () => {
  const prisma: any = { event: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() }, booking: { count: jest.fn() }, $transaction: jest.fn() };
  let service: EventsService;
  beforeEach(() => { jest.clearAllMocks(); service = new EventsService(prisma); });
  it('rejects event creation in the past', async () => {
    await expect(service.create({ code: 'OLD-1', name: 'Old Event', venue: 'Hall', category: 'CONCERT' as any, startsAt: '2020-01-01T00:00:00Z', ticketPrice: 10, totalSeats: 10 })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.event.create).not.toHaveBeenCalled();
  });
  it('translates duplicate event codes into a clear conflict', async () => {
    prisma.event.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: '6.0.0' }));
    await expect(service.create({ code: 'DUP-1', name: 'Future Event', venue: 'Hall', category: 'CONCERT' as any, startsAt: new Date(Date.now() + 86400000).toISOString(), ticketPrice: 10, totalSeats: 10 })).rejects.toBeInstanceOf(ConflictException);
  });
  it('lists only upcoming events', async () => {
    prisma.event.findMany.mockResolvedValue([]);
    await service.findUpcoming();
    expect(prisma.event.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ startsAt: expect.objectContaining({ gt: expect.any(Date) }) }) }));
  });
});
