import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, Compass, LogOut, MapPin, Plus, Search, ShieldCheck, Ticket, UserRound, X } from 'lucide-react';
import { api } from './lib/api';
import { useAuth } from './context/AuthContext';
import type { Booking, EventCategory, EventItem } from './types';

const categories: Array<'ALL' | EventCategory> = ['ALL', 'CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'COMEDY', 'WORKSHOP'];
const money = (value: string | number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value));
const dateParts = (value: string) => ({ day: new Date(value).toLocaleDateString('en-IN', { day: '2-digit' }), month: new Date(value).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(), full: new Date(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }), time: new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) });
const categoryName = (category: string) => category.charAt(0) + category.slice(1).toLowerCase();

export default function App() {
  const { user, login, register, logout } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState<'discover' | 'bookings' | 'admin' | 'auth'>('discover');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [venue, setVenue] = useState('');
  const [price, setPrice] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  async function loadEvents() {
    if (!user) { setEvents([]); return; }
    const params = new URLSearchParams(); if (query) params.set('q', query); if (category !== 'ALL') params.set('category', category); if (venue) params.set('venue', venue);
    if (price === 'under1000') params.set('maxPrice', '1000'); if (price === '1000to2500') { params.set('minPrice', '1000'); params.set('maxPrice', '2500'); } if (price === 'over2500') params.set('minPrice', '2500');
    try { setEvents(await api<EventItem[]>(`/events?${params.toString()}`)); setError(''); } catch (e) { setError((e as Error).message); }
  }
  async function loadBookings() { try { setBookings(await api<Booking[]>('/bookings/me')); } catch (e) { setError((e as Error).message); } }
  useEffect(() => { void loadEvents(); }, [user, query, category, venue, price, refresh]);
  useEffect(() => { if (user && page === 'bookings') void loadBookings(); }, [user, page, refresh]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); const data = new FormData(event.currentTarget);
    try { if (authMode === 'register') await register(String(data.get('name')), String(data.get('email')), String(data.get('password'))); else await login(String(data.get('email')), String(data.get('password'))); setPage('discover'); setNotice('You are signed in. Welcome to Gather.'); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function bookEvent() {
    if (!selected) return; setBusy(true); setError('');
    try { await api(`/events/${selected.id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }); setSelected(null); setNotice('Your tickets are confirmed. See you there!'); setRefresh(x => x + 1); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function cancelBooking(id: string) {
    setBusy(true); setError(''); try { await api(`/bookings/${id}/cancel`, { method: 'POST' }); setNotice('Booking cancelled and seats returned.'); setRefresh(x => x + 1); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return <div className="app-shell">
    <header className="topbar"><button className="brand" onClick={() => setPage('discover')}><span className="brand-mark">g.</span><span>gather<span className="brand-dot">.</span></span></button>
      <nav className="main-nav"><button className={page === 'discover' ? 'active' : ''} onClick={() => setPage('discover')}>Discover</button>{user && <button className={page === 'bookings' ? 'active' : ''} onClick={() => setPage('bookings')}>My tickets</button>}{user?.role === 'ADMIN' && <button className={page === 'admin' ? 'active' : ''} onClick={() => setPage('admin')}>Manage events</button>}</nav>
      <div className="account-area">{user ? <><span className="user-greeting">Hi, {user.name.split(' ')[0]}</span><button className="avatar" title="Account"><UserRound size={17}/></button><button className="icon-button" title="Sign out" onClick={() => { logout(); setPage('discover'); }}><LogOut size={17}/></button></> : <button className="sign-in" onClick={() => { setPage('auth'); setAuthMode('login'); }}>Sign in <ArrowRight size={15}/></button>}</div>
    </header>
    {notice && <div className="toast success"><Check size={16}/>{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
    {error && <div className="toast error">{error}<button onClick={() => setError('')}><X size={15}/></button></div>}

    {page === 'auth' ? <main className="auth-layout"><div className="auth-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-copy"><span className="eyebrow light">MAKE ROOM FOR THE GOOD STUFF</span><h1>Life happens<br/>out there<span>.</span></h1><p>Find your people. Find your next favourite memory.</p></div><div className="art-stamp"><Ticket size={20}/><span>YOUR NEXT<br/>STORY STARTS HERE</span></div></div><div className="auth-panel"><button className="back-link" onClick={() => setPage('discover')}>← Back to events</button><div className="auth-heading"><span className="eyebrow">WELCOME TO GATHER</span><h2>{authMode === 'login' ? 'Good to have you back.' : 'Let’s get you out there.'}</h2><p>{authMode === 'login' ? 'Sign in to book the moments that matter.' : 'Create an account and start exploring.'}</p></div><form onSubmit={handleAuth} className="form-stack">{authMode === 'register' && <label>Your name<input name="name" required minLength={2} placeholder="Alex Morgan"/></label>}<label>Email address<input name="email" required type="email" placeholder="you@example.com"/></label><label>Password<input name="password" required minLength={8} type="password" placeholder="At least 8 characters"/></label><button className="primary-button wide" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={17}/></button></form><p className="switch-auth">{authMode === 'login' ? 'New around here?' : 'Already have an account?'} <button onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError(''); }}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></p></div></main> : null}

    {page === 'discover' && <main>
      <section className="hero"><div className="hero-text"><span className="eyebrow"><span className="eyebrow-line"/> THE CITY IS YOURS</span><h1>Good things<br/>happen <em>together.</em></h1><p>Little plans. Big nights. New stories.<br/>Find something worth leaving the house for.</p><a className="hero-link" href="#events">Explore what’s on <ArrowDownRight size={17}/></a></div><div className="hero-visual"><div className="hero-image image-main"><div className="image-label"><span>01 / LIVE MUSIC</span><strong>Feel the<br/>frequency.</strong></div></div><div className="hero-image image-small"><span>MAKE IT<br/>A MOMENT.</span></div><div className="hero-note"><span className="note-star">✳</span><span>YOUR CITY.<br/>YOUR PEOPLE.<br/>YOUR PLANS.</span></div><div className="hero-number">01<span>—</span>03</div></div><div className="hero-bottom"><span>SCROLL TO EXPLORE</span><span>GOOD PLANS START HERE <ArrowDownRight size={14}/></span></div></section>
      <section className="events-section" id="events"><div className="section-heading"><div><span className="eyebrow">THE LINEUP</span><h2>Find your <em>next thing.</em></h2></div><span className="event-count">{events.length.toString().padStart(2, '0')} EVENTS TO EXPLORE</span></div>
        {!user ? <div className="login-prompt"><div className="prompt-icon"><Compass size={22}/></div><div><h3>Your next favourite memory is waiting.</h3><p>Sign in to browse events, reserve tickets and keep your plans in one place.</p></div><button className="primary-button" onClick={() => { setPage('auth'); setAuthMode('login'); }}>Get started <ArrowRight size={16}/></button></div> : <>
        <div className="filters"><div className="search-field"><Search size={17}/><input aria-label="Search events" placeholder="Search events, artists, venues…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button onClick={() => setQuery('')}><X size={14}/></button>}</div><div className="filter-select"><MapPin size={15}/><input aria-label="Filter by venue" placeholder="Any location" value={venue} onChange={e => setVenue(e.target.value)}/></div><div className="filter-select"><ChevronDown size={15}/><select aria-label="Filter by price" value={price} onChange={e => setPrice(e.target.value)}><option value="">Any price</option><option value="under1000">Under ₹1,000</option><option value="1000to2500">₹1,000–₹2,500</option><option value="over2500">Above ₹2,500</option></select></div></div>
        <div className="category-row">{categories.map(item => <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item === 'ALL' ? 'All events' : categoryName(item)}</button>)}</div>
        {events.length ? <div className="event-grid">{events.map((event, index) => <article className="event-card" key={event.id}><div className={`event-art art-${index % 4}`}><span className="art-category">{categoryName(event.category)}</span><span className="art-index">{String(index + 1).padStart(2, '0')}</span><span className="art-graphic">{['✳', '◉', '⌁', '✦'][index % 4]}</span><span className="art-bottom">GATHER / CITY SERIES</span></div><div className="event-info"><div className="event-date"><span>{dateParts(event.startsAt).month}</span><strong>{dateParts(event.startsAt).day}</strong></div><div className="event-details"><span className="event-category">{categoryName(event.category)} <span>·</span> {event.code}</span><h3>{event.name}</h3><p><MapPin size={13}/>{event.venue}</p><p><Clock3 size={13}/>{dateParts(event.startsAt).full} · {dateParts(event.startsAt).time}</p><div className="event-footer"><div><strong>{money(event.ticketPrice)}</strong><span> / person</span></div><button className="book-button" disabled={event.availableSeats < 1 || new Date(event.startsAt) <= new Date()} onClick={() => { setSelected(event); setTickets(1); }}> {event.availableSeats < 1 ? 'Sold out' : 'Book'} <ArrowUpRightIcon/></button></div><span className="seats-note">{event.availableSeats} seats left</span></div></div></article>)}</div> : <div className="empty-state"><Compass size={30}/><h3>No events found.</h3><p>Try adjusting your search or filters.</p><button className="text-button" onClick={() => { setQuery(''); setVenue(''); setCategory('ALL'); setPrice(''); }}>Clear all filters</button></div>}
        </>}
      </section>
    </main>}

    {page === 'bookings' && <main className="inner-page"><div className="inner-heading"><span className="eyebrow">YOUR PLANS, ALL IN ONE PLACE</span><h1>My <em>tickets.</em></h1><p>Everything you’ve booked, ready when you are.</p></div>{bookings.length ? <div className="booking-list">{bookings.map(booking => <article className="booking-row" key={booking.id}><div className="booking-date"><span>{dateParts(booking.event.startsAt).month}</span><strong>{dateParts(booking.event.startsAt).day}</strong></div><div className="booking-main"><span className="event-category">{booking.event.code} · {booking.tickets} {booking.tickets === 1 ? 'TICKET' : 'TICKETS'}</span><h3>{booking.event.name}</h3><p><MapPin size={14}/>{booking.event.venue}</p><p><CalendarDays size={14}/>{dateParts(booking.event.startsAt).full} · {dateParts(booking.event.startsAt).time}</p></div><div className="booking-side"><span className={`status ${booking.status.toLowerCase()}`}>{booking.status}</span><strong>{money(booking.totalPrice)}</strong>{booking.status === 'CONFIRMED' && new Date(booking.event.startsAt) > new Date() && <button className="cancel-button" disabled={busy} onClick={() => cancelBooking(booking.id)}>Cancel booking</button>}</div></article>)}</div> : <div className="empty-state"><Ticket size={30}/><h3>No tickets just yet.</h3><p>Your next story is only a few clicks away.</p><button className="primary-button" onClick={() => setPage('discover')}>Explore events <ArrowRight size={16}/></button></div>}</main>}

    {page === 'admin' && user?.role === 'ADMIN' && <AdminPanel onSaved={() => { setRefresh(x => x + 1); setNotice('Event saved successfully.'); }} />}

    {selected && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close"><X size={18}/></button><span className="eyebrow">MAKE IT OFFICIAL</span><h2 id="booking-title">You’re going to<br/><em>{selected.name}.</em></h2><div className="modal-event-meta"><span><CalendarDays size={15}/>{dateParts(selected.startsAt).full}</span><span><MapPin size={15}/>{selected.venue}</span></div><div className="ticket-picker"><div><strong>How many tickets?</strong><span>{selected.availableSeats} available</span></div><div className="stepper"><button aria-label="Remove one ticket" disabled={tickets <= 1} onClick={() => setTickets(x => x - 1)}>−</button><strong>{tickets}</strong><button aria-label="Add one ticket" disabled={tickets >= selected.availableSeats} onClick={() => setTickets(x => x + 1)}>+</button></div></div><div className="modal-total"><span>Total to pay</span><strong>{money(Number(selected.ticketPrice) * tickets)}</strong></div><button className="primary-button wide" disabled={busy || selected.availableSeats < tickets} onClick={bookEvent}>{busy ? 'Confirming…' : 'Confirm booking'} <ArrowRight size={17}/></button><p className="modal-footnote"><ShieldCheck size={14}/> Your booking is secured once confirmed.</p></section></div>}
    <footer className="footer"><span className="footer-brand">gather<span>.</span></span><span>MAKE MEMORIES. NOT EXCUSES.</span><span>© 2026 GATHER EVENTS</span></footer>
  </div>;
}
function ArrowUpRightIcon() { return <ArrowRight size={15}/>; }

function AdminPanel({ onSaved }: { onSaved: () => void }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [seatEvent, setSeatEvent] = useState<string | null>(null);
  const [seatCount, setSeatCount] = useState(10);
  async function load() { try { setEvents(await api<EventItem[]>('/events')); } catch (err) { setError((err as Error).message); } }
  useEffect(() => { void load(); }, []);
  async function submitCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; setBusy(true); setError(''); const data = new FormData(form);
    const payload = { code: data.get('code'), name: data.get('name'), venue: data.get('venue'), category: data.get('category'), startsAt: new Date(String(data.get('startsAt'))).toISOString(), ticketPrice: Number(data.get('ticketPrice')), totalSeats: Number(data.get('totalSeats')), description: data.get('description') };
    try { await api('/events', { method: 'POST', body: JSON.stringify(payload) }); form.reset(); await load(); onSaved(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function submitUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!editing) return; const data = new FormData(e.currentTarget); setBusy(true); setError('');
    const payload = { code: data.get('code'), name: data.get('name'), venue: data.get('venue'), category: data.get('category'), startsAt: new Date(String(data.get('startsAt'))).toISOString(), ticketPrice: Number(data.get('ticketPrice')), totalSeats: Number(data.get('totalSeats')), description: data.get('description') };
    try { await api(`/events/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) }); setEditing(null); await load(); onSaved(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function deleteEvent(event: EventItem) {
    if (!window.confirm(`Delete “${event.name}”? Events with booking history cannot be deleted.`)) return;
    setBusy(true); setError(''); try { await api(`/events/${event.id}`, { method: 'DELETE' }); await load(); onSaved(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function addSeats(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!seatEvent) return; setBusy(true); setError('');
    try { await api(`/events/${seatEvent}/add-seats`, { method: 'POST', body: JSON.stringify({ seats: seatCount }) }); setSeatEvent(null); setSeatCount(10); await load(); onSaved(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const formFields = (event?: EventItem) => <div className="admin-fields"><label>Event code<input name="code" required defaultValue={event?.code ?? ''} placeholder="MUM-MUSIC-004"/></label><label>Event name<input name="name" required minLength={3} defaultValue={event?.name ?? ''} placeholder="A night to remember"/></label><label>Venue<input name="venue" required defaultValue={event?.venue ?? ''} placeholder="Venue, city"/></label><label>Category<select name="category" required defaultValue={event?.category ?? 'CONCERT'}>{categories.filter(x => x !== 'ALL').map(x => <option key={x} value={x}>{categoryName(x)}</option>)}</select></label><label>Date and time<input name="startsAt" type="datetime-local" required defaultValue={event ? new Date(new Date(event.startsAt).getTime() - new Date(event.startsAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''}/></label><label>Ticket price (INR)<input name="ticketPrice" type="number" min="0.01" step="0.01" required defaultValue={event?.ticketPrice ?? ''}/></label><label>Total seats<input name="totalSeats" type="number" min="1" step="1" required defaultValue={event?.totalSeats ?? ''}/></label><label className="span-two">Description<textarea name="description" rows={3} defaultValue={event?.description ?? ''} placeholder="What makes this event special?"/></label></div>;
  return <main className="inner-page admin-page"><div className="inner-heading"><span className="eyebrow">THE BACKSTAGE</span><h1>Manage <em>events.</em></h1><p>Create, update and manage event capacity.</p></div>
    {error && <div className="inline-error">{error}</div>}
    <form className="admin-form" onSubmit={submitCreate}><h2><Plus size={19}/> Add an event</h2>{formFields()}<button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Publish event'} <ArrowRight size={16}/></button></form>
    <section className="admin-event-list"><div className="admin-list-heading"><h2>Upcoming events</h2><span>{events.length} EVENTS</span></div>{events.length ? events.map(event => <article className="admin-event-row" key={event.id}><div><span className="event-category">{event.code} · {categoryName(event.category)}</span><h3>{event.name}</h3><p>{event.venue} · {dateParts(event.startsAt).full} · {event.availableSeats}/{event.totalSeats} seats available</p></div><div className="admin-actions"><button onClick={() => { setEditing(editing?.id === event.id ? null : event); setSeatEvent(null); }}>Edit</button><button onClick={() => { setSeatEvent(seatEvent === event.id ? null : event.id); setEditing(null); }}>Add seats</button><button className="danger-link" onClick={() => deleteEvent(event)} disabled={busy}>Delete</button></div>{editing?.id === event.id && <form className="admin-inline-form" onSubmit={submitUpdate}><h3>Edit event</h3>{formFields(editing)}<div className="admin-actions"><button type="button" onClick={() => setEditing(null)}>Discard</button><button className="primary-button" disabled={busy}>Save changes</button></div></form>}{seatEvent === event.id && <form className="seat-inline-form" onSubmit={addSeats}><label>Add seats<input type="number" min="1" step="1" value={seatCount} onChange={e => setSeatCount(Number(e.target.value))} required/></label><button className="primary-button" disabled={busy}>Add capacity</button><button type="button" onClick={() => setSeatEvent(null)}>Cancel</button></form>}</article>) : <p className="admin-empty">No upcoming events have been created.</p>}</section>
  </main>;
}
