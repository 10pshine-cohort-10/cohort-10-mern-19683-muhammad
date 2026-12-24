import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { connectRealtime } from '../socket';

const toText = (html) => new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '';
const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export default function Dashboard() {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await api.listNotes({ search, sort });
      setNotes(data.notes);
      setStatus('ready');
    } catch (err) {
      setStatus('error');
      setMessage(err.message);
    }
  }, [search, sort]);

  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  // Real-time updates (Socket.IO): refresh when notes change in another tab or device.
  useEffect(() => connectRealtime(() => loadRef.current()), []);

  const remove = async (note) => {
    if (!window.confirm(`Delete “${note.title}”? This can’t be undone.`)) return;
    try {
      await api.deleteNote(note.id);
      setMessage('Note deleted.');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const exportNotes = async () => {
    try {
      const data = await api.exportNotes();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'notes-export.json';
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`Exported ${data.notes.length} notes.`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const importNotes = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const result = await api.importNotes(Array.isArray(parsed) ? parsed : parsed.notes);
      setMessage(`Imported ${result.imported} notes${result.skipped ? `, skipped ${result.skipped}` : ''}.`);
      load();
    } catch (err) {
      setMessage(err instanceof SyntaxError ? 'That file isn’t valid JSON.' : err.message);
    }
  };

  return (
    <>
      <div className="toolbar">
        <div>
          <p className="eyebrow">The card file</p>
          <h1>My notes</h1>
        </div>
        <Link to="/notes/new" className="button primary">New note</Link>
      </div>

      <div className="filters">
        <input type="search" placeholder="Search titles and text" aria-label="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort notes" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Recently edited</option>
          <option value="oldest">Oldest edited</option>
          <option value="title">Title A–Z</option>
        </select>
        <button onClick={exportNotes}>Export</button>
        <button onClick={() => fileRef.current.click()}>Import</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={importNotes} aria-label="Import notes file" />
      </div>

      {message && <p className="notice" role="status">{message}</p>}
      {status === 'loading' && <p className="status">Loading your notes…</p>}
      {status === 'error' && <p className="error" role="alert">{message}</p>}
      {status === 'ready' && notes.length === 0 && (
        <p className="status">{search ? 'No notes match that search.' : 'No notes yet. Select New note to write your first one.'}</p>
      )}

      <ul className="grid">
        {notes.map((note) => (
          <li key={note.id} className="note">
            <Link to={`/notes/${note.id}`} className="note-link">
              <h2>{note.title}</h2>
              <p>{toText(note.content).slice(0, 140) || 'Empty note'}</p>
            </Link>
            <footer>
              <span>{formatDate(note.updated_at)}</span>
              <button className="link danger" aria-label={`Delete ${note.title}`} onClick={() => remove(note)}>Delete</button>
            </footer>
          </li>
        ))}
      </ul>
    </>
  );
}
