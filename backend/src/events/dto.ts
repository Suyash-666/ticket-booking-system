import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, MinLength, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { EventCategory } from '@prisma/client';
export class CreateEventDto {
  @IsString() @MinLength(3) @MaxLength(30) code!: string;
  @IsString() @MinLength(3) @MaxLength(120) name!: string;
  @IsOptional() @IsString() description?: string;
  @IsString() @MinLength(2) @MaxLength(160) venue!: string;
  @IsEnum(EventCategory) category!: EventCategory;
  @IsDateString() startsAt!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) ticketPrice!: number;
  @Type(() => Number) @IsInt() @Min(1) totalSeats!: number;
}
export class UpdateEventDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(30) code?: string;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(120) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) venue?: string;
  @IsOptional() @IsEnum(EventCategory) category?: EventCategory;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) ticketPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) totalSeats?: number;
}
export class SearchEventsDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() venue?: string;
  @IsOptional() @IsEnum(EventCategory) category?: EventCategory;
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxPrice?: number;
}
export class TicketCountDto { @Type(() => Number) @IsInt() @Min(1) tickets!: number; }
export class AddSeatsDto { @Type(() => Number) @IsInt() @Min(1) seats!: number; }
