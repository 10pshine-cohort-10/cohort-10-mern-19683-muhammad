import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Profile from '../pages/Profile';

const mockLogout = jest.fn();
jest.mock('../AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Sara', email: 'sara@mail.com', created_at: '2026-01-01T00:00:00Z' }, logout: mockLogout }),
}));

it('shows user details and logs out', async () => {
  render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>
  );
  expect(screen.getByText('sara@mail.com')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(mockLogout).toHaveBeenCalled();
  expect(await screen.findByText('Login page')).toBeInTheDocument();
});
