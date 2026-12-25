import { useEffect, useRef, useState } from 'react';
import { Check, Download, Upload } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { Input } from '../../components/Input.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { exportTemplateJson, parseTemplateJson, TEMPLATE_COLUMNS } from '../../exports/template.js';

function SectionTitle({ children }) {
  return <p className="mb-3 text-xs font-bold uppercase tracking-wide text-base-content/60">{children}</p>;
}

export function TemplateEditor({ template, onSave }) {
  const [draft, setDraft] = useState(template);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const showToast = useToast();

  useEffect(() => setDraft(template), [template]);

  function patchHeader(field, value) {
    setDraft((current) => ({ ...current, header: { ...current.header, [field]: value } }));
  }

  function toggleColumn(key) {
    setDraft((current) => {
      const visible = current.visible_columns.includes(key)
        ? current.visible_columns.filter((item) => item !== key)
        : [...current.visible_columns, key];
      if (visible.length === 0) return current;
      return { ...current, visible_columns: visible };
    });
  }

  async function handleSave() {
    setBusy(true);
    setError('');
    try {
      await onSave(draft);
      showToast('Modèle de document enregistré sur l’appareil.');
    } catch (cause) {
      setError(`Modèle invalide : ${cause.message}`);
    } finally {
      setBusy(false);
    }
  }

  function handleExport() {
    try {
      const content = exportTemplateJson(draft);
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'modele-carnet-de-notes.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Modèle exporté en JSON.');
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const imported = parseTemplateJson(await file.text());
      setDraft(imported);
      await onSave(imported);
      setError('');
      showToast('Modèle importé et enregistré.');
    } catch (cause) {
      setError(`Import impossible : ${cause.message}`);
    }
  }

  return (
    <Card
      id="modele"
      title="Modèle de document"
      description="Personnalisez l’en-tête institutionnel, les colonnes et les signatures de vos documents."
    >
      <div className="space-y-6">
        {error && <p className="rounded-field border border-error/40 bg-error/10 px-3 py-2 text-sm text-error" role="alert">{error}</p>}

        <section>
          <SectionTitle>En-tête institutionnel</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input name="school" label="École / établissement" value={draft.header.school}
              onChange={(event) => patchHeader('school', event.target.value)} />
            <Input name="motto" label="Devise" value={draft.header.motto}
              onChange={(event) => patchHeader('motto', event.target.value)} />
            <Input name="mentions" label="Mentions" value={draft.header.mentions}
              onChange={(event) => patchHeader('mentions', event.target.value)} />
          </div>
        </section>

        <section>
          <SectionTitle>Colonnes affichées et libellés</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATE_COLUMNS.map((column) => {
              const visible = draft.visible_columns.includes(column.key);
              return (
                <div key={column.key} className={`flex flex-wrap items-center gap-3 rounded-field border p-2.5 ${
                  visible ? 'border-base-300 bg-base-100' : 'border-base-200 bg-base-200/30'
                }`}>
                  <label className="flex min-h-8 flex-1 items-center gap-2 text-sm font-medium">
                    <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={visible}
                      onChange={() => toggleColumn(column.key)} />
                    <span className={visible ? 'text-base-content' : 'text-base-content/50'}>{column.label}</span>
                  </label>
                  {visible && (
                    <Input name={`label-${column.key}`} aria-label={`Libellé ${column.label}`}
                      className="w-40" inputClassName="min-h-9 text-sm"
                      value={draft.columns[column.key]}
                      onChange={(event) => setDraft((current) => ({
                        ...current,
                        columns: { ...current.columns, [column.key]: event.target.value },
                      }))} />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <SectionTitle>Contenu du document</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { key: 'show_assessments', label: 'Notes par évaluation sur la fiche' },
              { key: 'show_statistics', label: 'Statistiques sur la fiche PDF' },
            ].map(({ key, label }) => (
              <label key={key} className="flex min-h-10 items-center gap-2 rounded-field border border-base-300 bg-base-100 px-3 text-sm">
                <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={draft[key]}
                  onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.checked }))} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-base-content/60">Le classeur Excel contient toujours la feuille des statistiques.</p>
        </section>

        <section>
          <SectionTitle>Signatures</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-3">
            {draft.signatures.map((signature, index) => (
              <Input key={index} name={`signature-${index}`} aria-label={`Signature ${index + 1}`}
                value={signature}
                onChange={(event) => setDraft((current) => ({
                  ...current,
                  signatures: current.signatures.map((item, position) =>
                    position === index ? event.target.value : item),
                }))} />
            ))}
          </div>
          {draft.signatures.length < 3 && (
            <Button size="sm" variant="outline" className="mt-2"
              onClick={() => setDraft((current) => ({ ...current, signatures: [...current.signatures, ''] }))}>
              Ajouter une signature
            </Button>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-2 border-t border-base-300 pt-4">
          <Button onClick={handleSave} disabled={busy}>
            <Check className="size-4" aria-hidden="true" />
            Enregistrer le modèle
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <Download className="size-4" aria-hidden="true" /> Exporter en JSON
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" /> Importer un modèle
          </Button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden"
            aria-label="Fichier de modèle JSON" onChange={handleImport} />
        </div>
      </div>
    </Card>
  );
}
