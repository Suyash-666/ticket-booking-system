import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';
import { AuthProvider } from './context/AuthContext';

describe('Gather application', () => {
  it('shows the event discovery landing page and sign-in prompt when logged out', () => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
    render(<AuthProvider><App /></AuthProvider>);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Your next favourite memory is waiting/i)).toBeInTheDocument();
  });
});
