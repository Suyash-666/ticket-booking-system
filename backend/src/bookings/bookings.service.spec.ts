import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  const prisma: any = { $transaction: jest.fn(), booking: { findMany: jest.fn() } };
  let service: BookingsService;
  beforeEach(() => { jest.clearAllMocks(); service = new BookingsService(prisma); });
  it('rejects a ticket count below one before opening a transaction', async () => {
    await expect(service.book('user-1', 'event-1', 0)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('rejects fractional ticket counts', async () => {
    await expect(service.book('user-1', 'event-1', 1.5)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('reserves seats and stores a price snapshot in a transaction', async () => {
    const unitPrice = { mul: jest.fn().mockReturnValue('40.00') };
    const tx: any = { event: { findUnique: jest.fn().mockResolvedValue({ id: 'event-1', startsAt: new Date(Date.now() + 86400000), ticketPrice: unitPrice }), updateMany: jest.fn().mockResolvedValue({ count: 1 }) }, booking: { create: jest.fn().mockResolvedValue({ id: 'booking-1', tickets: 2, totalPrice: '40.00' }) } };
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    await service.book('user-1', 'event-1', 2);
    expect(tx.event.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ availableSeats: { gte: 2 } }), data: { availableSeats: { decrement: 2 } } }));
    expect(tx.booking.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1', eventId: 'event-1', tickets: 2, unitPrice, totalPrice: '40.00' }) }));
  });
  it('does not create a booking when the atomic seat reservation fails', async () => {
    const tx: any = { event: { findUnique: jest.fn().mockResolvedValue({ id: 'event-1', startsAt: new Date(Date.now() + 86400000), ticketPrice: { mul: () => '20.00' } }), updateMany: jest.fn().mockResolvedValue({ count: 0 }) }, booking: { create: jest.fn() } };
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    await expect(service.book('user-1', 'event-1', 3)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });
  it('does not allow a user to cancel another user booking', async () => {
    prisma.$transaction.mockImplementation(async (callback: any) => callback({ booking: { findUnique: jest.fn().mockResolvedValue({ userId: 'owner', status: 'CONFIRMED', event: { startsAt: new Date(Date.now() + 86400000) } }) } }));
    await expect(service.cancel('intruder', 'booking-1')).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('does not restore seats when a booking was already cancelled by another request', async () => {
    const tx: any = { booking: { findUnique: jest.fn().mockResolvedValue({ id: 'booking-1', userId: 'user-1', eventId: 'event-1', tickets: 2, status: 'CONFIRMED', event: { startsAt: new Date(Date.now() + 86400000) } }), updateMany: jest.fn().mockResolvedValue({ count: 0 }) }, event: { update: jest.fn() } };
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.event.update).not.toHaveBeenCalled();
  });
  it('treats a repeated cancellation as an idempotent success without restoring seats twice', async () => {
    const tx: any = { booking: { findUnique: jest.fn().mockResolvedValue({ id: 'booking-1', userId: 'user-1', eventId: 'event-1', tickets: 2, status: 'CANCELLED', event: { startsAt: new Date(Date.now() + 86400000) } }), updateMany: jest.fn() }, event: { update: jest.fn() } };
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    await expect(service.cancel('user-1', 'booking-1')).resolves.toEqual({ message: 'Booking already cancelled', bookingId: 'booking-1' });
    expect(tx.booking.updateMany).not.toHaveBeenCalled();
    expect(tx.event.update).not.toHaveBeenCalled();
  });
  it('treats a concurrent cancellation that lost the status update as an idempotent success', async () => {
    const confirmedBooking = { id: 'booking-1', userId: 'user-1', eventId: 'event-1', tickets: 2, status: 'CONFIRMED', event: { startsAt: new Date(Date.now() + 86400000) } };
    const tx: any = {
      booking: {
        findUnique: jest.fn().mockResolvedValueOnce(confirmedBooking).mockResolvedValueOnce({ status: 'CANCELLED' }),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      event: { update: jest.fn() },
    };
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    await expect(service.cancel('user-1', 'booking-1')).resolves.toEqual({ message: 'Booking already cancelled', bookingId: 'booking-1' });
    expect(tx.booking.findUnique).toHaveBeenCalledTimes(2);
    expect(tx.event.update).not.toHaveBeenCalled();
  });
});
