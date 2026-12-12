import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtAuthGuard, AuthUser } from '../common/auth';
import { TicketCountDto } from '../events/dto';
import { BookingsService } from './bookings.service';

@ApiTags('Bookings') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('api')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}
  @Post('events/:id/book') book(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: TicketCountDto) { return this.bookings.book(user.sub, id, dto.tickets); }
  @Get('bookings/me') mine(@CurrentUser() user: AuthUser) { return this.bookings.myBookings(user.sub); }
  @Post('bookings/:id/cancel') cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.bookings.cancel(user.sub, id); }
}
