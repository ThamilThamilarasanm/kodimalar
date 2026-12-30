import { useEffect, useRef, useState } from 'react';
import { ApiError, messageFor } from '../errors.ts';
import { checkFiles, photoFacts, type Plan } from '../importer/checkFiles.ts';
import type { Issue } from '../importer/csv.ts';
import { describeChanges } from '../importer/describe.ts';
import { download, exportCsv, templateCsv } from '../importer/exportCsv.ts';
import {
  applyImport, getCategories, listProducts, uploadPhoto, type ImportCounts,
} from '../supabase.ts';

type State =
  | { name: 'choose' }
  | { name: 'errors'; issues: Issue[] }
  | { name: 'preview'; issues: Issue[]; plan: Plan }
  | { name: 'done'; counts: ImportCounts };

export function UploadPage() {
  const [csv, setCsv] = useState<File>();
  const [photos, setPhotos] = useState<File[]>([]);
  const [state, setState] = useState<State>({ name: 'choose' });
  const [progress, setProgress] = useState('');
  const [problem, setProblem] = useState('');
  const [round, setRound] = useState(0); // a new round empties the file boxes
  const running = useRef(false); // set at once, so a double click cannot start twice

  useEffect(() => {
    if (!progress) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [progress]);

  const run = async (work: () => Promise<void>, start: string) => {
    if (running.current) return;
    running.current = true;
    setProgress(start);
    setProblem('');
    try {
      await work();
    } catch (error) {
      setProblem(error instanceof DOMException && error.name === 'NotReadableError'
        ? 'The file changed or moved after you chose it. Choose it again.'
        : messageFor(error));
    } finally {
      running.current = false;
      setProgress('');
    }
  };

  const choose = (change: () => void) => {
    change();
    setState({ name: 'choose' });
    setProblem('');
  };

  const check = (file: File) => run(async () => {
    setState({ name: 'choose' });
    const { issues, plan } = await checkFiles(file, photos, setProgress);
    setState(plan ? { name: 'preview', issues, plan } : { name: 'errors', issues });
  }, 'Checking the file…');

  const publish = (plan: Plan, confirmed: boolean) => run(async () => {
    for (const [i, photo] of plan.photos.entries()) {
      setProgress(`Uploading photo ${i + 1} of ${plan.photos.length}…`);
      await uploadPhoto(`${photo.hash}-thumb.webp`, photo.thumb);
      await uploadPhoto(`${photo.hash}-large.webp`, photo.large);
    }
    setProgress('Publishing…');
    try {
      const counts = await applyImport({
        id: plan.id, csvName: plan.csvName, rows: plan.rows, photos: photoFacts(plan.photos),
        baseRevision: plan.preview.revision, confirmed,
      });
      setState({ name: 'done', counts });
      setCsv(undefined);
      setPhotos([]);
      setRound((n) => n + 1);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NETWORK') throw new ApiError('PUBLISH_UNSURE');
      // The preview is out of date, so it must not be published.
      if (error instanceof ApiError && error.code === 'CATALOG_CHANGED') setState({ name: 'choose' });
      throw error;
    }
  }, 'Publishing…');

  const exportCatalog = () => run(async () => {
    const [products, categories] = await Promise.all([listProducts(), getCategories()]);
    const day = new Date().toLocaleDateString('en-CA'); // 2026-12-30
    download(exportCsv(products, categories), `kodimalar-catalog-${day}.csv`);
  }, 'Preparing the download…');

  const busy = progress !== '';
  return (
    <>
      <h1>Upload</h1>
      <ol className="steps">
        <li>
          Prepare your catalog file. If you do not have one ready, download the current catalog, change or add
          rows in Excel or Google Sheets, and save it as “CSV UTF-8” the same day. Products you leave out stay as they are.
        </li>
        <li>Choose that file in the first box, and any new photos in the second box.</li>
        <li>Press Check files, read the changes, then press Publish. Nothing is live until you publish.</li>
      </ol>
      <div className="row">
        <button className="secondary" disabled={busy} onClick={() => void exportCatalog()}>
          Download current catalog
        </button>
        <button className="link" onClick={() => download(templateCsv, 'kodimalar-template.csv')}>
          Download empty template
        </button>
      </div>

      <form
        className="panel"
        onSubmit={(event) => { event.preventDefault(); if (csv) void check(csv); }}
      >
        <label>
          Catalog file (CSV)
          <input
            key={`csv-${round}`} type="file" accept=".csv,text/csv" disabled={busy}
            onChange={(event) => { const file = event.target.files?.[0]; choose(() => setCsv(file)); }}
          />
        </label>
        <label>
          New or changed photos (if any)
          <input
            key={`photos-${round}`} type="file" accept=".jpg,.jpeg,.png,.webp" multiple disabled={busy}
            onChange={(event) => { const files = [...(event.target.files ?? [])]; choose(() => setPhotos(files)); }}
          />
        </label>
        <p className="muted">
          Open the folder with your photos and select them all together (Ctrl + A). Choosing again replaces the earlier choice.
        </p>
        {state.name !== 'preview' && (
          <button className="primary" disabled={busy || !csv}>Check files</button>
        )}
        <p className="muted">
          {csv
            ? 'Checking changes nothing. You will see every change before it is published.'
            : 'Choose a catalog file first. Then you can check it.'}
        </p>
      </form>

      <p role="status" className={busy ? 'message' : 'empty'}>{progress}</p>
      {problem && <p role="alert" className="message error">{problem}</p>}

      {state.name === 'errors' && (
        <section aria-labelledby="errors-title">
          <div role="alert">
            <h2 id="errors-title">
              Nothing was changed. Fix {count(errorsIn(state.issues), 'problem')} and check again.
            </h2>
          </div>
          <IssueTable issues={state.issues.filter((issue) => issue.level === 'error')} />
          <Warnings issues={state.issues} />
        </section>
      )}
      {state.name === 'preview' && (
        <PreviewSection
          key={state.plan.id} plan={state.plan} issues={state.issues} busy={busy}
          onPublish={(confirmed) => void publish(state.plan, confirmed)}
        />
      )}
      {state.name === 'done' && (
        <p role="status" className="message success">
          Published: {count(state.counts.added, 'new product')} and {count(state.counts.changed, 'changed product')}.
          Customers see this when their app refreshes.
        </p>
      )}
    </>
  );
}

const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
const errorsIn = (issues: Issue[]) => issues.filter((issue) => issue.level === 'error').length;

function PreviewSection({ plan, issues, busy, onPublish }: {
  plan: Plan; issues: Issue[]; busy: boolean; onPublish: (confirmed: boolean) => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const toConfirm = issues.filter((issue) => issue.level === 'confirm');
  const withStatus = (status: string) => plan.preview.products.filter((p) => p.status === status);
  const added = withStatus('new');
  const changed = withStatus('changed');
  const total = added.length + changed.length;
  const nameOf = new Map(plan.rows.map((row) => [row.code, row.name_en]));

  return (
    <section aria-labelledby="preview-title">
      <h2 id="preview-title">
        {total === 0
          ? 'Everything in this file is already in the catalog. There is nothing to publish.'
          : `Ready: ${count(added.length, 'new product')}, ${count(changed.length, 'changed product')}, ${withStatus('unchanged').length} unchanged.`}
      </h2>
      {total > 0 && (
        <p className="message"><strong>Not published yet.</strong> Read the changes, then press Publish at the bottom.</p>
      )}
      {toConfirm.length > 0 && (
        <div className="message error">
          <h3>Please check before publishing</h3>
          <ul className="bullets">{toConfirm.map((issue) => <li key={issue.message}>{issue.message}</li>)}</ul>
          <label className="check">
            <input
              type="checkbox" checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I have checked these and want to publish them
          </label>
        </div>
      )}
      <Warnings issues={issues} />
      {added.length > 0 && (
        <>
          <h3>New products</h3>
          <ul className="bullets">{added.map(({ code }) => <li key={code}>{code} {nameOf.get(code)}</li>)}</ul>
        </>
      )}
      {changed.length > 0 && (
        <>
          <h3>Changed products</h3>
          <ul className="changes">
            {changed.map(({ code, changes }) => (
              <li key={code}>
                <strong>{code} {nameOf.get(code)}</strong>
                <dl>
                  {describeChanges(changes ?? {}, plan.categories).map((change) => (
                    <div key={change.label}>
                      <dt>{change.label}</dt>
                      <dd><del>{change.before}</del> → <ins>{change.after}</ins></dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
      {total > 0 && (
        <button
          className="primary" disabled={busy || (toConfirm.length > 0 && !confirmed)}
          onClick={() => onPublish(confirmed)}
        >
          Publish {count(total, 'change')}
        </button>
      )}
    </section>
  );
}

function Warnings({ issues }: { issues: Issue[] }) {
  const warnings = issues.filter((issue) => issue.level === 'warning');
  if (warnings.length === 0) return null;
  return (
    <>
      <h3>For your information</h3>
      <ul className="bullets">{warnings.map((issue) => <li key={issue.message}>{issue.message}</li>)}</ul>
    </>
  );
}

function IssueTable({ issues }: { issues: Issue[] }) {
  return (
    <table>
      <thead><tr><th>Row</th><th>Column</th><th>What to do</th></tr></thead>
      <tbody>
        {issues.map((issue, i) => (
          <tr key={i}>
            <td>{issue.row ?? '–'}</td><td>{issue.column ?? '–'}</td><td>{issue.message}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
