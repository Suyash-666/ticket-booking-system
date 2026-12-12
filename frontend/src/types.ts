export type Role = 'USER' | 'ADMIN';
export type User = { id: string; name: string; email: string; role: Role };
export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'COMEDY' | 'WORKSHOP' | 'OTHER';
export type EventItem = { id: string; code: string; name: string; description?: string | null; venue: string; category: EventCategory; startsAt: string; ticketPrice: string; totalSeats: number; availableSeats: number };
export type Booking = { id: string; tickets: number; unitPrice: string; totalPrice: string; status: 'CONFIRMED' | 'CANCELLED'; bookedAt: string; event: EventItem };
