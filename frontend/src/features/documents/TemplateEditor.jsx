import { useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { Input } from '../../components/Input.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { exportTemplateJson, parseTemplateJson, TEMPLATE_COLUMNS } from '../../exports/template.js';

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
    <Card title="Modèle de document" description="Personnalisation par réglages, export et import en JSON validé.">
      <div className="grid gap-4 sm:grid-cols-3">
        <Input name="school" label="École / établissement" value={draft.header.school}
          onChange={(event) => patchHeader('school', event.target.value)} />
        <Input name="motto" label="Devise" value={draft.header.motto}
          onChange={(event) => patchHeader('motto', event.target.value)} />
        <Input name="mentions" label="Mentions" value={draft.header.mentions}
          onChange={(event) => patchHeader('mentions', event.target.value)} />
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Colonnes affichées et libellés</legend>
        <div className="mt-2 space-y-2">
          {TEMPLATE_COLUMNS.map((column) => {
            const visible = draft.visible_columns.includes(column.key);
            return (
              <div key={column.key} className="flex flex-wrap items-center gap-3">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" className="checkbox checkbox-sm" checked={visible}
                    onChange={() => toggleColumn(column.key)} />
                  <span>{column.label}</span>
                </label>
                {visible && (
                  <Input name={`label-${column.key}`} aria-label={`Libellé ${column.label}`}
                    className="max-w-56" value={draft.columns[column.key]}
                    onChange={(event) => setDraft((current) => ({
                      ...current,
                      columns: { ...current.columns, [column.key]: event.target.value },
                    }))} />
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 space-y-2">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="checkbox checkbox-sm" checked={draft.show_assessments}
            onChange={(event) => setDraft((current) => ({ ...current, show_assessments: event.target.checked }))} />
          <span>Afficher les notes par évaluation sur la fiche</span>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="checkbox checkbox-sm" checked={draft.show_statistics}
            onChange={(event) => setDraft((current) => ({ ...current, show_statistics: event.target.checked }))} />
          <span>Afficher les statistiques sur la fiche PDF</span>
        </label>
        <p className="text-xs text-base-content/70">Le classeur Excel contient toujours la feuille des statistiques.</p>
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold">Signatures</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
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
      </div>

      {error && <p className="mt-4 text-sm text-error" role="alert">{error}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={handleSave} disabled={busy}>Enregistrer le modèle</Button>
        <Button variant="outline" onClick={handleExport}>
          <Download className="size-4" aria-hidden="true" /> Exporter le modèle
        </Button>
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload className="size-4" aria-hidden="true" /> Importer un modèle
        </Button>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden"
          aria-label="Fichier de modèle JSON" onChange={handleImport} />
      </div>
    </Card>
  );
}
