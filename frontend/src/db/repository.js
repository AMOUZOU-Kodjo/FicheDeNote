import { newId } from './uuid.js';
import { withLock } from './lock.js';
import { enqueuePendingOp } from './outbox.js';

/**
 * Les écritures locales sont atomiques : l'entité et son opération `outbox`
 * sont enregistrées dans la même transaction Dexie (SKILL.md §7).
 */
export function createRepository(db, tableName) {
  const table = () => db.table(tableName);
  const active = () => table().filter((item) => item.deleted_at == null);

  async function save(input) {
    const now = new Date().toISOString();
    return withLock(db.name, () => db.transaction('rw', table(), db.outbox, async () => {
      const prior = input.id ? await table().get(input.id) : undefined;
      const entity = {
        ...prior,
        ...input,
        id: input.id ?? prior?.id ?? newId(),
        teacher_id: db.teacherId,
        version: input.version ?? prior?.version ?? null,
        updated_at: now,
      };
      if (entity.deleted_at === null) delete entity.deleted_at;

      await enqueuePendingOp(db, {
        entity: tableName,
        id: entity.id,
        base_version: prior?.version ?? null,
        data: entity,
      });
      await table().put(entity);
      return entity;
    }));
  }

  return {
    async list() {
      return active().toArray();
    },
    async listBy(field, value) {
      return active().filter((item) => item[field] === value).toArray();
    },
    async get(id) {
      const item = await table().get(id);
      return item && item.deleted_at == null ? item : undefined;
    },
    async getRaw(id) {
      return table().get(id);
    },
    save,
    async remove(id) {
      const existing = await table().get(id);
      if (!existing || existing.deleted_at != null) return undefined;
      return save({ ...existing, deleted_at: new Date().toISOString() });
    },
  };
}
