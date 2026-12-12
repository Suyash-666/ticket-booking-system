import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto, SearchEventsDto, UpdateEventDto } from './dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateEventDto) {
    if (new Date(dto.startsAt) <= new Date()) throw new BadRequestException('Event date and time must be in the future');
    try { return await this.prisma.event.create({ data: { ...dto, code: dto.code.trim().toUpperCase(), startsAt: new Date(dto.startsAt), ticketPrice: new Prisma.Decimal(dto.ticketPrice), availableSeats: dto.totalSeats } }); }
    catch (error) { if (this.isUniqueError(error)) throw new ConflictException('An event with this event code already exists'); throw error; }
  }

  findUpcoming(search: SearchEventsDto = {}) {
    const now = new Date();
    const where: Prisma.EventWhereInput = { startsAt: { gt: now } };
    if (search.q) where.OR = [{ name: { contains: search.q, mode: 'insensitive' } }, { code: { contains: search.q, mode: 'insensitive' } }];
    if (search.venue) where.venue = { contains: search.venue, mode: 'insensitive' };
    if (search.category) where.category = search.category;
    if (search.from || search.to) where.startsAt = { gt: now, ...(search.from ? { gte: new Date(search.from) } : {}), ...(search.to ? { lte: new Date(search.to) } : {}) };
    if (search.minPrice !== undefined || search.maxPrice !== undefined) where.ticketPrice = { ...(search.minPrice !== undefined ? { gte: new Prisma.Decimal(search.minPrice) } : {}), ...(search.maxPrice !== undefined ? { lte: new Prisma.Decimal(search.maxPrice) } : {}) };
    return this.prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async update(id: string, dto: UpdateEventDto) {
    await this.findOne(id);
    if (dto.startsAt && new Date(dto.startsAt) <= new Date()) throw new BadRequestException('Event date and time must be in the future');
    try {
      return await this.prisma.$transaction(async tx => {
        const current = await tx.event.findUniqueOrThrow({ where: { id } });
        const data: Prisma.EventUpdateInput = { ...dto, ...(dto.code ? { code: dto.code.trim().toUpperCase() } : {}), ...(dto.startsAt ? { startsAt: new Date(dto.startsAt) } : {}), ...(dto.ticketPrice !== undefined ? { ticketPrice: new Prisma.Decimal(dto.ticketPrice) } : {}) };
        if (dto.totalSeats !== undefined) {
          const booked = current.totalSeats - current.availableSeats;
          if (dto.totalSeats < booked) throw new BadRequestException(`Total seats cannot be lower than ${booked} already-booked seats`);
          data.availableSeats = dto.totalSeats - booked;
        }
        return tx.event.update({ where: { id }, data });
      });
    } catch (error) { if (this.isUniqueError(error)) throw new ConflictException('An event with this event code already exists'); throw error; }
  }

  async remove(id: string) {
    await this.findOne(id);
    const bookings = await this.prisma.booking.count({ where: { eventId: id } });
    if (bookings) throw new ConflictException('Events with booking history cannot be deleted');
    await this.prisma.event.delete({ where: { id } });
    return { message: 'Event deleted successfully' };
  }

  async addSeats(id: string, seats: number) {
    const event = await this.findOne(id);
    if (event.startsAt <= new Date()) throw new BadRequestException('Cannot add seats to an event that has already started');
    return this.prisma.event.update({ where: { id }, data: { totalSeats: { increment: seats }, availableSeats: { increment: seats } } });
  }

  private isUniqueError(error: unknown): boolean { return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'; }
}
