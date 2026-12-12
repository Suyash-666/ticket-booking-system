import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/auth';
import { AddSeatsDto, CreateEventDto, SearchEventsDto, UpdateEventDto } from './dto';
import { EventsService } from './events.service';

@ApiTags('Events') @ApiBearerAuth() @Controller('api/events') @UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Get() @ApiOperation({ summary: 'List upcoming events' }) list(@Query() query: SearchEventsDto) { return this.events.findUpcoming(query); }
  @Get('search') @ApiOperation({ summary: 'Search upcoming events' }) search(@Query() query: SearchEventsDto) { return this.events.findUpcoming(query); }
  @Post() @UseGuards(RolesGuard) @Roles('ADMIN') create(@Body() dto: CreateEventDto) { return this.events.create(dto); }
  @Put(':id') @UseGuards(RolesGuard) @Roles('ADMIN') update(@Param('id') id: string, @Body() dto: UpdateEventDto) { return this.events.update(id, dto); }
  @Delete(':id') @UseGuards(RolesGuard) @Roles('ADMIN') remove(@Param('id') id: string) { return this.events.remove(id); }
  @Post(':id/add-seats') @UseGuards(RolesGuard) @Roles('ADMIN') addSeats(@Param('id') id: string, @Body() dto: AddSeatsDto) { return this.events.addSeats(id, dto.seats); }
}
