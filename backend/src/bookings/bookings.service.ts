import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async book(userId: string, eventId: string, tickets: number) {
    if (!Number.isSafeInteger(tickets) || tickets < 1) throw new BadRequestException('Ticket count must be a whole number of at least 1');
    return this.prisma.$transaction(async tx => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new NotFoundException('Event not found');
      if (event.startsAt <= new Date()) throw new BadRequestException('This event has already started and cannot be booked');
      // A conditional write is atomic in PostgreSQL: concurrent requests cannot oversell seats.
      const reserved = await tx.event.updateMany({ where: { id: eventId, startsAt: { gt: new Date() }, availableSeats: { gte: tickets } }, data: { availableSeats: { decrement: tickets } } });
      if (reserved.count !== 1) throw new BadRequestException('Not enough seats available for this booking');
      const unitPrice = event.ticketPrice;
      const totalPrice = unitPrice.mul(tickets);
      return tx.booking.create({ data: { userId, eventId, tickets, unitPrice, totalPrice }, include: { event: true } });
    });
  }

  myBookings(userId: string) {
    return this.prisma.booking.findMany({ where: { userId }, include: { event: true }, orderBy: { bookedAt: 'desc' } });
  }

  async cancel(userId: string, bookingId: string) {
    return this.prisma.$transaction(async tx => {
      const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.userId !== userId) throw new ForbiddenException('You can only cancel your own bookings');
      if (booking.status === BookingStatus.CANCELLED) return this.alreadyCancelled(bookingId);
      if (booking.event.startsAt <= new Date()) throw new BadRequestException('Bookings cannot be cancelled after the event has started');
      const changed = await tx.booking.updateMany({ where: { id: bookingId, userId, status: BookingStatus.CONFIRMED }, data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() } });
      if (changed.count !== 1) {
        const current = await tx.booking.findUnique({ where: { id: bookingId }, select: { status: true } });
        if (current?.status === BookingStatus.CANCELLED) return this.alreadyCancelled(bookingId);
        throw new BadRequestException('This booking has already been cancelled');
      }
      await tx.event.update({ where: { id: booking.eventId }, data: { availableSeats: { increment: booking.tickets } } });
      return { message: 'Booking cancelled and seats restored', bookingId };
    });
  }

  private alreadyCancelled(bookingId: string) {
    return { message: 'Booking already cancelled', bookingId };
  }
}
