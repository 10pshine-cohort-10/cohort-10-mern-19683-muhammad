import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Landing from '../pages/Landing';
import { SECTIONS } from '../scene/sections';

let mockUser = null;
jest.mock('../AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
// jsdom has no WebGL, so the page must render its text-only fallback without loading the 3D scene.
jest.mock('../scene/webgl', () => ({ hasWebGL: () => false }));

const setup = () => render(<MemoryRouter><Landing /></MemoryRouter>);

describe('Landing', () => {
  beforeEach(() => { mockUser = null; });

  it('renders every section with a single page heading', () => {
    setup();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    SECTIONS.slice(1).forEach((s) => expect(screen.getByRole('heading', { level: 2, name: s.title })).toBeInTheDocument());
  });

  it('sends visitors to log in and members to their notes', () => {
    const { unmount } = setup();
    expect(screen.getAllByRole('link', { name: 'Open the ledger' })[0]).toHaveAttribute('href', '/login');
    unmount();
    mockUser = { name: 'Sara' };
    setup();
    expect(screen.getAllByRole('link', { name: 'Open the ledger' })[0]).toHaveAttribute('href', '/notes');
  });

  it('offers keyboard navigation for every 3D part', () => {
    setup();
    SECTIONS.forEach((s) => expect(screen.getByRole('button', { name: s.label })).toBeInTheDocument());
  });

  it('shows the spec plate for the current section', () => {
    setup();
    expect(screen.getByText(SECTIONS[0].label)).toBeInTheDocument();
  });
});
