import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../database.js';
import { createRepositories } from '../repositories.js';
import {
  backupSummary,
  exportBackup,
  importBackup,
  parseBackupJson,
  serializeBackup,
} from '../backup.js';

const opened = [];
function openDb(teacherId) {
  const db = createDatabase(teacherId);
  opened.push(db);
  return db;
}

afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
});

describe('sauvegarde et restauration par fichier', () => {
  it('exporte toutes les tables puis restaure fidèlement dans une base vide', async () => {
    const source = openDb('teacher-backup-source');
    const repos = createRepositories(source);
    await repos.school_year.save({ label: '2026-2027', period_type: 'trimestre' });
    await repos.student.save({ last_name: 'Kpatcha', first_names: 'Awa', sex: 'F' });
    await repos.template.save({ name: 'defaut', settings: { show_statistics: true } });

    const backup = await exportBackup(source);
    const text = serializeBackup(backup);
    const parsed = parseBackupJson(text);
    expect(backupSummary(parsed).entities).toBe(3);
    expect(backupSummary(parsed).outbox).toBe(3);

    const target = openDb('teacher-backup-target');
    const result = await importBackup(target, parsed, { mode: 'replace' });
    expect(result.entities).toBe(3);
    expect(result.outbox).toBe(3);

    const loaded = createRepositories(target);
    expect((await loaded.student.list()).map((s) => s.last_name)).toEqual(['Kpatcha']);
    expect((await loaded.template.list())[0].settings.show_statistics).toBe(true);
    expect((await target.outbox.toArray()).map((op) => op.op_id).sort()).toEqual(
      (await source.outbox.toArray()).map((op) => op.op_id).sort(),
    );
    // Les entités restaurées appartiennent au profil local courant.
    expect((await loaded.student.list())[0].teacher_id).toBe('teacher-backup-target');
  });

  it('fusionne sans dupliquer les opérations outbox et conserve les écritures locales', async () => {
    const source = openDb('teacher-backup-merge-src');
    const srcRepos = createRepositories(source);
    const existing = await srcRepos.student.save({ last_name: 'Doe' });
    const backup = await exportBackup(source);

    const target = openDb('teacher-backup-merge-dst');
    const dstRepos = createRepositories(target);
    await dstRepos.student.save({ last_name: 'Local' });

    await importBackup(target, backup, { mode: 'merge' });

    expect((await dstRepos.student.list()).map((s) => s.last_name).sort()).toEqual(['Doe', 'Local']);
    expect(await target.outbox.where('op_id').equals(backup.tables.outbox[0].op_id).count()).toBe(1);
    expect(await dstRepos.pendingOutboxCount()).toBe(2);
    expect((await dstRepos.student.get(existing.id)).teacher_id).toBe('teacher-backup-merge-dst');
  });

  it('rejette un fichier invalide ou inconnu', async () => {
    expect(() => parseBackupJson('{')).toThrow('malformed JSON');
    expect(() => parseBackupJson('{"format":"autre"}')).toThrow('unknown format');
    const db = openDb('teacher-backup-invalid');
    const valid = await exportBackup(db);
    delete valid.tables.grade;
    expect(() => parseBackupJson(JSON.stringify(valid))).toThrow('unexpected tables');
    valid.tables = { ...valid.tables, grade: [{ id: 12 }] };
    expect(() => parseBackupJson(JSON.stringify(valid))).toThrow('bad id');
  });
});
