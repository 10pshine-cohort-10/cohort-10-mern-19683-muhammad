import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import { api } from '../api';
import { connectRealtime } from '../socket';

jest.mock('../api', () => ({
  api: { listNotes: jest.fn(), deleteNote: jest.fn(), exportNotes: jest.fn(), importNotes: jest.fn() },
}));
jest.mock('../socket', () => ({ connectRealtime: jest.fn(() => jest.fn()) }));

const notes = [
  { id: 1, title: 'Groceries', content: '<p>Milk and <b>eggs</b></p>', updated_at: '2026-01-02T10:00:00Z' },
  { id: 2, title: 'Ideas', content: '', updated_at: '2026-01-03T10:00:00Z' },
];

const setup = () => {
  render(<MemoryRouter><Dashboard /></MemoryRouter>);
  return userEvent.setup();
};

describe('Dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.listNotes.mockResolvedValue({ notes });
  });

  it('lists notes with plain-text previews', async () => {
    setup();
    expect(await screen.findByText('Groceries')).toBeInTheDocument();
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
    expect(screen.getByText('Empty note')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    api.listNotes.mockResolvedValue({ notes: [] });
    setup();
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
  });

  it('searches and sorts notes', async () => {
    const user = setup();
    await screen.findByText('Groceries');
    await user.type(screen.getByLabelText('Search notes'), 'milk');
    await waitFor(() => expect(api.listNotes).toHaveBeenLastCalledWith({ search: 'milk', sort: 'newest' }));
    await user.selectOptions(screen.getByLabelText('Sort notes'), 'title');
    await waitFor(() => expect(api.listNotes).toHaveBeenLastCalledWith({ search: 'milk', sort: 'title' }));
  });

  it('deletes a note after confirmation', async () => {
    window.confirm = jest.fn(() => true);
    api.deleteNote.mockResolvedValue(null);
    const user = setup();
    await screen.findByText('Groceries');
    await user.click(screen.getByLabelText('Delete Groceries'));
    expect(api.deleteNote).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Note deleted.')).toBeInTheDocument();
  });

  it('keeps the note when the confirmation is declined', async () => {
    window.confirm = jest.fn(() => false);
    const user = setup();
    await screen.findByText('Groceries');
    await user.click(screen.getByLabelText('Delete Groceries'));
    expect(api.deleteNote).not.toHaveBeenCalled();
  });

  it('imports notes from a JSON file', async () => {
    api.importNotes.mockResolvedValue({ imported: 1, skipped: 0 });
    const user = setup();
    await screen.findByText('Groceries');
    const body = JSON.stringify({ notes: [{ title: 'Imported' }] });
    const file = new File([body], 'n.json', { type: 'application/json' });
    file.text = () => Promise.resolve(body);
    await user.upload(screen.getByLabelText('Import notes file'), file);
    await waitFor(() => expect(api.importNotes).toHaveBeenCalledWith([{ title: 'Imported' }]));
    expect(await screen.findByText('Imported 1 notes.')).toBeInTheDocument();
  });

  it('refreshes when a real-time event arrives', async () => {
    setup();
    await screen.findByText('Groceries');
    const onChange = connectRealtime.mock.calls[0][0];
    api.listNotes.mockClear();
    onChange();
    await waitFor(() => expect(api.listNotes).toHaveBeenCalled());
  });
});
