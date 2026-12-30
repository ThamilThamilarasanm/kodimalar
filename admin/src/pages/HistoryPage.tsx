import { useEffect, useState } from 'react';
import { messageFor } from '../errors.ts';
import { listImports, type ImportRecord } from '../supabase.ts';

const when = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});

export function HistoryPage() {
  const [imports, setImports] = useState<ImportRecord[]>();
  const [problem, setProblem] = useState('');
  const load = () => {
    listImports().then(
      (list) => { setImports(list); setProblem(''); },
      (error) => setProblem(messageFor(error)),
    );
  };
  useEffect(load, []);

  return (
    <>
      <h1>History</h1>
      <p className="muted">The latest 50 uploads. Changes made on the Products page are not listed here.</p>
      {problem && (
        <>
          <p role="alert" className="message error">{problem}</p>
          <button className="primary" onClick={load}>Try again</button>
        </>
      )}
      {!problem && !imports && <p role="status">Loading…</p>}
      {imports?.length === 0 && <p>Nothing has been uploaded yet.</p>}
      <ul className="changes">
        {imports?.map((item) => (
          <li key={item.id}>
            <strong>{when.format(new Date(item.created_at))}</strong>
            <p>{item.csv_file_name}</p>
            <p>{item.added_count} new, {item.changed_count} changed, {item.unchanged_count} unchanged</p>
            <p className="muted">{item.admin_email}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
