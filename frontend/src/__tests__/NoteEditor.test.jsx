import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import NoteEditor from '../pages/NoteEditor';
import { api } from '../api';

jest.mock('react-quill', () => ({
  __esModule: true,
  default: ({ value, onChange }) => <textarea aria-label="Note body" value={value} onChange={(e) => onChange(e.target.value)} />,
}));
jest.mock('../api', () => ({ api: { getNote: jest.fn(), createNote: jest.fn(), updateNote: jest.fn() } }));

const setup = (path) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/notes" element={<p>Dashboard page</p>} />
        <Route path="/notes/new" element={<NoteEditor />} />
        <Route path="/notes/:id" element={<NoteEditor />} />
      </Routes>
    </MemoryRouter>
  );
  return userEvent.setup();
};

describe('NoteEditor', () => {
  beforeEach(() => jest.clearAllMocks());

  it('creates a note and returns to the dashboard', async () => {
    api.createNote.mockResolvedValue({});
    const user = setup('/notes/new');
    await user.type(screen.getByLabelText('Title'), 'Plan');
    await user.type(screen.getByLabelText('Note body'), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(api.createNote).toHaveBeenCalledWith({ title: 'Plan', content: 'Hello' });
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
  });

  it('loads and updates an existing note', async () => {
    api.getNote.mockResolvedValue({ note: { id: 3, title: 'Old', content: 'text' } });
    api.updateNote.mockResolvedValue({});
    const user = setup('/notes/3');
    expect(await screen.findByDisplayValue('Old')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Title'), '!');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(api.updateNote).toHaveBeenCalledWith('3', { title: 'Old!', content: 'text' });
  });

  it('shows an error and stays on the page when saving fails', async () => {
    api.createNote.mockRejectedValue(new Error('Give your note a title.'));
    const user = setup('/notes/new');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Give your note a title.');
  });

  it('cancels back to the dashboard', async () => {
    const user = setup('/notes/new');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(api.createNote).not.toHaveBeenCalled();
  });
});
