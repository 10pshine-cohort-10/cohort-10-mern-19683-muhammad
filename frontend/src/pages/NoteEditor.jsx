import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { api } from '../api';

const TOOLBAR = [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline', 'strike'], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'blockquote', 'clean']];

export default function NoteEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .getNote(id)
      .then(({ note }) => {
        setTitle(note.title);
        setContent(note.content || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const save = async () => {
    setError('');
    setSaving(true);
    try {
      const body = { title, content };
      await (id ? api.updateNote(id, body) : api.createNote(body));
      navigate('/notes');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  if (loading) return <p className="status">Opening note…</p>;

  return (
    <section className="editor paper">
      <p className="eyebrow">{id ? 'Revise an entry' : 'A fresh page'}</p>
      <h1>{id ? 'Edit note' : 'New note'}</h1>
      <label className="title-field">
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </label>
      <ReactQuill theme="snow" value={content} onChange={setContent} modules={{ toolbar: TOOLBAR }} />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button className="primary" onClick={save} disabled={saving}>Save changes</button>
        <button onClick={() => navigate('/notes')}>Cancel</button>
      </div>
    </section>
  );
}
