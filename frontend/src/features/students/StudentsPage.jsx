import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { SEX_LABELS } from '../../config/labels.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { sortStudents } from '../../domain/results.js';

const BLANK = {
  last_name: '',
  first_names: '',
  sex: 'M',
  number: '',
  repeating: false,
  birth_date: '',
  status: 'active',
};

export function StudentsPage() {
  const { repos, classes, students } = useLocalData();
  const [profile, updateProfile] = useLocalProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [toDelete, setToDelete] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const classId = classes.some((item) => item.id === profile.lastSelection?.classId)
    ? profile.lastSelection.classId
    : classes[0]?.id;
  const classGroup = classes.find((item) => item.id === classId);

  const rows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fr');
    return sortStudents(
      students.filter(
        (student) =>
          student.class_id === classId &&
          (showArchived || student.status !== 'archived') &&
          (!query ||
            `${student.last_name} ${student.first_names} ${student.number ?? ''}`
              .toLocaleLowerCase('fr')
              .includes(query)),
      ),
    );
  }, [students, classId, search, showArchived]);

  function openNew() {
    setEditing(null);
    setForm({ ...BLANK, class_id: classId });
    setModalOpen(true);
  }

  function openEdit(student) {
    setEditing(student);
    setForm(student);
    setModalOpen(true);
  }

  async function save(event) {
    event.preventDefault();
    await repos.student.save({ ...form, class_id: classId, status: form.status ?? 'active' });
    setModalOpen(false);
    showToast(editing ? 'Élève mis à jour.' : 'Élève enregistré sur l’appareil.');
  }

  async function archive(student) {
    await repos.student.save({ ...student, status: 'archived' });
    showToast('Élève archivé.', {
      undo: () => repos.student.save({ ...student, status: 'active' }),
    });
  }

  const columns = [
    { key: 'name', label: 'Élève', render: (row) => `${row.last_name} ${row.first_names}` },
    { key: 'number', label: 'Matricule', render: (row) => row.number || '—' },
    { key: 'sex', label: 'Sexe', render: (row) => SEX_LABELS[row.sex] ?? '—' },
    { key: 'repeating', label: 'Redoublant', render: (row) => (row.repeating ? 'Oui' : 'Non') },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex justify-center gap-1 sm:justify-start">
          <Button size="sm" variant="ghost" aria-label={`Modifier ${row.last_name}`} onClick={() => openEdit(row)}>
            <Pencil className="size-4" aria-hidden="true" />
          </Button>
          <Button size="sm" variant="ghost" aria-label={`Archiver ${row.last_name}`} onClick={() => archive(row)}>
            Archiver
          </Button>
          <Button size="sm" variant="ghost" aria-label={`Supprimer ${row.last_name}`} onClick={() => setToDelete(row)}>
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Élèves" subtitle={classGroup ? `Classe : ${classGroup.name}` : 'Ajoutez une classe pour commencer.'} />
      {classes.length === 0 ? (
        <EmptyState
          title="Créez d'abord une classe"
          description="Les élèves sont rattachés à une classe."
          actionLabel="Créer ma première classe"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <Card
          actions={
            <>
              <Select
                name="class_id"
                label="Classe"
                className="w-full sm:w-48"
                value={classId}
                onChange={(event) => updateProfile({ lastSelection: { ...profile.lastSelection, classId: event.target.value } })}
                options={classes.map((item) => ({ value: item.id, label: item.name }))}
              />
              <Button onClick={openNew} className="w-full self-end sm:w-auto">
                <Plus className="size-4" aria-hidden="true" /> Élève
              </Button>
            </>
          }
        >
          <div className="mb-4 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:min-w-56 sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-base-content/60" aria-hidden="true" />
              <Input name="search" aria-label="Rechercher un élève" className="pl-10" placeholder="Rechercher un élève" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="flex min-h-11 items-center justify-center gap-2 text-sm sm:justify-start">
              <input type="checkbox" className="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              Afficher les archivés
            </label>
          </div>

          <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyLabel="Aucun élève dans cette classe." />

          <Modal open={modalOpen} title={editing ? 'Modifier l’élève' : 'Nouvel élève'} onClose={() => setModalOpen(false)}
            footer={<><Button variant="ghost" onClick={() => setModalOpen(false)}>Annuler</Button><Button type="submit" form="student-form">Enregistrer</Button></>}>
            <form id="student-form" onSubmit={save} className="space-y-3">
              <Input name="last_name" label="Nom" value={form.last_name ?? ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
              <Input name="first_names" label="Prénoms" value={form.first_names ?? ''} onChange={(e) => setForm({ ...form, first_names: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <Select name="sex" label="Sexe" value={form.sex ?? 'M'} onChange={(e) => setForm({ ...form, sex: e.target.value })}
                  options={Object.entries(SEX_LABELS).map(([value, label]) => ({ value, label }))} />
                <Input name="number" label="Matricule (facultatif)" value={form.number ?? ''} onChange={(e) => setForm({ ...form, number: e.target.value })} />
              </div>
              <Input name="birth_date" label="Date de naissance (facultative)" type="date" value={form.birth_date ?? ''} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" className="checkbox" checked={Boolean(form.repeating)} onChange={(e) => setForm({ ...form, repeating: e.target.checked })} />
                Redoublant
              </label>
            </form>
          </Modal>

          <ConfirmDialog
            open={toDelete !== null}
            title="Supprimer l’élève"
            message={`Supprimer ${toDelete?.last_name ?? ''} ${toDelete?.first_names ?? ''} ? Cette action peut être annulée.`}
            confirmLabel="Supprimer"
            danger
            onCancel={() => setToDelete(null)}
            onConfirm={async () => {
              const deleted = await repos.student.remove(toDelete.id);
              setToDelete(null);
              showToast('Élève supprimé.', { undo: () => repos.student.save({ ...deleted, deleted_at: undefined }) });
            }}
          />
        </Card>
      )}
    </>
  );
}
