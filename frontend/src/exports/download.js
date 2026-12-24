/** Téléchargement local d'un fichier généré sur l'appareil, sans réseau. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function documentFilename(meta, extension) {
  const parts = [meta.prefix, meta.class_name, meta.subject_name, meta.period_order ? `periode-${meta.period_order}` : null, meta.student_name]
    .filter((part) => part !== null && part !== undefined && String(part).trim() !== '')
    .map((part) =>
      String(part)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
    )
    .filter(Boolean);
  return `${parts.join('-') || 'fiche'}.${extension}`;
}
