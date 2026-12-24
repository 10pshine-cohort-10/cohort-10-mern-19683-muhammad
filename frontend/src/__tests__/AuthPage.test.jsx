import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AuthPage from '../pages/AuthPage';

const mockAuthenticate = jest.fn();
jest.mock('../AuthContext', () => ({ useAuth: () => ({ user: null, authenticate: mockAuthenticate }) }));

const setup = () => {
  render(<MemoryRouter><AuthPage /></MemoryRouter>);
  return userEvent.setup();
};

describe('AuthPage', () => {
  beforeEach(() => mockAuthenticate.mockReset());

  it('logs in with email and password', async () => {
    mockAuthenticate.mockResolvedValue({});
    const user = setup();
    await user.type(screen.getByLabelText('Email'), 'a@b.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(mockAuthenticate).toHaveBeenCalledWith('login', { name: '', email: 'a@b.com', password: 'password123' });
  });

  it('switches to sign up and shows the name field', async () => {
    const user = setup();
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
    await user.click(screen.getByText('New here? Create an account'));
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument();
  });

  it('shows the server error', async () => {
    mockAuthenticate.mockRejectedValue(new Error('Email or password is incorrect.'));
    const user = setup();
    await user.type(screen.getByLabelText('Email'), 'a@b.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });
});
