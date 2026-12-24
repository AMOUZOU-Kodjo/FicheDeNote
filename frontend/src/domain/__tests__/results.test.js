import { describe, expect, it } from 'vitest';
import { GRADE_STATUSES } from '../constants.js';
import { appreciate, computePeriodSheet, sortStudents } from '../results.js';
import { COURSE, PERIOD, makeAssessment, makeGrade, makeStudent } from './fixtures.js';

function sheetFor(students, assessments, grades, course = COURSE, period = PERIOD) {
  return computePeriodSheet({ course, period, students, assessments, grades });
}

describe('computePeriodSheet — formule par défaut', () => {
  it('valide le cas obligatoire : I = 14 et 16, D = 13, Compo = 15 → MC 14,00, Moy 14,50, Total 58', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('i2', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 14),
      makeGrade('i2', 's1', 16),
      makeGrade('d1', 's1', 13),
      makeGrade('c1', 's1', 15),
    ];

    const sheet = sheetFor(students, assessments, grades);
    const row = sheet.rows[0];
    expect(row.categories).toEqual({ interrogation: 15, devoir: 13, composition: 15 });
    expect(row.mc).toBe(14);
    expect(row.moyenne).toBe(14.5);
    expect(row.total).toBe(58);
    expect(row.appreciation).toBe('Bien');
    expect(row.rank).toBe(1);
    expect(row.classified).toBe(true);
    expect(row.incomplete).toBe(false);
    expect(row.provisoire).toBe(false);
  });

  it('valide le tableau de référence (ex æquo et absence non justifiée)', () => {
    // Élève | I1 | I2                  | Devoir | Compo | Moyenne | Total | Rang
    // A     | 14 | 16                  | 13     | 15    | 14,50   | 58    | 1er
    // B     | 10 | 12                  | 12     | 10,5  | 11,00   | 44    | 2e ex
    // C     | 10 | 12                  | 12     | 10,5  | 11,00   | 44    | 2e ex
    // D     | 8  | absent non justifié | 9      | 7     | 6,75    | 27    | 4e
    const students = [
      makeStudent('A', 'A', 'A'),
      makeStudent('B', 'B', 'B'),
      makeStudent('C', 'C', 'C'),
      makeStudent('D', 'D', 'D'),
    ];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('i2', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 'A', 14), makeGrade('i2', 'A', 16), makeGrade('d1', 'A', 13), makeGrade('c1', 'A', 15),
      makeGrade('i1', 'B', 10), makeGrade('i2', 'B', 12), makeGrade('d1', 'B', 12), makeGrade('c1', 'B', 10.5),
      makeGrade('i1', 'C', 10), makeGrade('i2', 'C', 12), makeGrade('d1', 'C', 12), makeGrade('c1', 'C', 10.5),
      makeGrade('i1', 'D', 8),
      makeGrade('i2', 'D', null, GRADE_STATUSES.ABSENT_UNJUSTIFIED),
      makeGrade('d1', 'D', 9), makeGrade('c1', 'D', 7),
    ];

    const sheet = sheetFor(students, assessments, grades);
    expect(
      sheet.rows.map(({ student_id, moyenne, total, rank, mention }) => [
        student_id, moyenne, total, rank, mention,
      ]),
    ).toEqual([
      ['A', 14.5, 58, 1, ''],
      ['B', 11, 44, 2, 'ex'],
      ['C', 11, 44, 2, 'ex'],
      ['D', 6.75, 27, 4, ''],
    ]);
    expect(sheet.rows[3].categories.interrogation).toBe(4); // (8 + 0) / 2
    expect(sheet.rows[3].mc).toBe(6.5);
  });

  it('utilise l’autre catégorie quand MI ou MD est vide et moyenne les compositions multiples', () => {
    const students = [makeStudent('s1', 'Aka', 'Koffi'), makeStudent('s2', 'Bedi', 'Ama')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
      makeAssessment('c2', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 12),
      makeGrade('c1', 's1', 14),
      makeGrade('c2', 's1', 16),
      makeGrade('d1', 's2', 10),
      makeGrade('c1', 's2', 12),
    ];

    const sheet = sheetFor(students, assessments, grades);
    const s1 = sheet.rows.find((row) => row.student_id === 's1');
    const s2 = sheet.rows.find((row) => row.student_id === 's2');
    expect(s1.categories.interrogation).toBe(12);
    expect(s1.categories.devoir).toBeNull();
    expect(s1.mc).toBe(12);
    expect(s1.categories.composition).toBe(15);
    expect(s1.moyenne).toBe(13.5);

    expect(s2.categories.interrogation).toBeNull();
    expect(s2.mc).toBe(10);
    expect(s2.moyenne).toBe(11);
  });

  it('rend provisoire et Moy = MC sans composition saisie pour la classe', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [makeAssessment('i1', 'interrogation'), makeAssessment('c1', 'composition')];
    const grades = [makeGrade('i1', 's1', 13)];

    const row = sheetFor(students, assessments, grades).rows[0];
    expect(row.moyenne).toBe(13);
    expect(row.total).toBe(52);
    expect(row.provisoire).toBe(true);
    expect(row.incomplete).toBe(false);
    expect(row.flags).toContain('provisoire');
  });

  it('applique le barème propre à chaque évaluation', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation', { max_score: 10 }),
      makeAssessment('d1', 'devoir', { max_score: 20 }),
      makeAssessment('c1', 'composition', { max_score: 50 }),
    ];
    const grades = [
      makeGrade('i1', 's1', '7,5'), // 15/20
      makeGrade('d1', 's1', 13), // 13/20
      makeGrade('c1', 's1', 35), // 14/20
    ];

    const row = sheetFor(students, assessments, grades).rows[0];
    expect(row.categories).toEqual({ interrogation: 15, devoir: 13, composition: 14 });
    expect(row.mc).toBe(14);
    expect(row.moyenne).toBe(14);
  });
});

describe('computePeriodSheet — rangs et ex æquo', () => {
  it('applique la méthode 1, 2, 2, 4 avec la mention « ex » et le tri alphabétique français', () => {
    const students = [
      makeStudent('a', 'Fifi', 'A'),
      makeStudent('b', 'Zouna', 'B'),
      makeStudent('c', 'Été', 'C'),
      makeStudent('d', 'Aka', 'D'),
    ];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const scores = { a: 16, b: 14, c: 14, d: 12 };
    const grades = Object.entries(scores).flatMap(([id, value]) => [
      makeGrade('i1', id, value),
      makeGrade('d1', id, value),
      makeGrade('c1', id, value),
    ]);

    const rows = sheetFor(students, assessments, grades).rows;
    expect(rows.map((row) => [row.student_id, row.moyenne, row.rank, row.mention])).toEqual([
      ['a', 16, 1, ''],
      ['c', 14, 2, 'ex'],
      ['b', 14, 2, 'ex'],
      ['d', 12, 4, ''],
    ]);
    expect(rows[1].ex_aequo).toBe(true);
    expect(rows[0].ex_aequo).toBe(false);
  });

  it('place les non classés en fin de liste, même si leur nom précède alphabétiquement', () => {
    const students = [makeStudent('nc', 'Aaa', 'Z'), makeStudent('c1', 'Zzz', 'A')];
    const assessments = [makeAssessment('i1', 'interrogation'), makeAssessment('c1', 'composition')];
    const grades = [
      makeGrade('i1', 'nc', 20),
      makeGrade('d1', 'nc', 20),
      makeGrade('c1', 'nc', null, GRADE_STATUSES.ABSENT_JUSTIFIED),
      makeGrade('i1', 'c1', 10),
      makeGrade('d1', 'c1', 10),
      makeGrade('c1', 'c1', 10),
    ];

    const rows = sheetFor(students, assessments, grades).rows;
    expect(rows.map((row) => row.student_id)).toEqual(['c1', 'nc']);
    expect(rows[0].rank).toBe(1);
    expect(rows[1].rank).toBeNull();
    expect(rows[1].non_classe).toBe(true);
    expect(rows[1].flags).toEqual(['non_classe']);
  });

  it('trie les élèves avec Intl.Collator("fr")', () => {
    const students = [makeStudent('f', 'Fifi', 'A'), makeStudent('e', 'Été', 'B'), makeStudent('z', 'Zoé', 'C')];
    expect(sortStudents(students).map((student) => student.student_id ?? student.id)).toEqual(['e', 'f', 'z']);
  });
});

describe('computePeriodSheet — notes spéciales et cases vides', () => {
  const students = [
    makeStudent('just', 'Just', 'A'),
    makeStudent('exempt', 'Exempt', 'B'),
    makeStudent('unjust', 'Unjust', 'C'),
    makeStudent('just_i', 'JustI', 'D'),
    makeStudent('blank', 'Blank', 'E'),
  ];
  const assessments = [
    makeAssessment('i1', 'interrogation'),
    makeAssessment('i2', 'interrogation'),
    makeAssessment('d1', 'devoir'),
    makeAssessment('c1', 'composition'),
  ];
  const grades = [
    makeGrade('i1', 'just', 14),
    makeGrade('d1', 'just', 14),
    makeGrade('c1', 'just', null, GRADE_STATUSES.ABSENT_JUSTIFIED),

    makeGrade('i1', 'exempt', 14),
    makeGrade('d1', 'exempt', 14),
    makeGrade('c1', 'exempt', null, GRADE_STATUSES.EXEMPT),

    makeGrade('i1', 'unjust', 10),
    makeGrade('d1', 'unjust', 10),
    makeGrade('c1', 'unjust', null, GRADE_STATUSES.ABSENT_UNJUSTIFIED),

    makeGrade('i1', 'just_i', null, GRADE_STATUSES.ABSENT_JUSTIFIED),
    makeGrade('i2', 'just_i', 12),
    makeGrade('d1', 'just_i', 12),
    makeGrade('c1', 'just_i', 14),

    makeGrade('i1', 'blank', ''),
    makeGrade('d1', 'blank', 14),
    makeGrade('c1', 'blank', 16),
  ];

  it('marque « non classé » l’absence justifiée et la dispense à la composition', () => {
    const rows = sheetFor(students, assessments, grades).rows;
    const byId = Object.fromEntries(rows.map((row) => [row.student_id, row]));

    expect(byId.just.non_classe).toBe(true);
    expect(byId.just.non_classe_reason).toBe(GRADE_STATUSES.ABSENT_JUSTIFIED);
    expect(byId.just.moyenne).toBeNull();
    expect(byId.just.rank).toBeNull();

    expect(byId.exempt.non_classe).toBe(true);
    expect(byId.exempt.non_classe_reason).toBe(GRADE_STATUSES.EXEMPT);
    expect(byId.exempt.moyenne).toBeNull();
  });

  it('compte l’absence non justifiée pour 0 et exclut les absences justifiées des moyennes', () => {
    const rows = sheetFor(students, assessments, grades).rows;
    const byId = Object.fromEntries(rows.map((row) => [row.student_id, row]));

    expect(byId.unjust.categories.composition).toBe(0);
    expect(byId.unjust.moyenne).toBe(5);
    expect(byId.unjust.rank).not.toBeNull();

    expect(byId.just_i.categories.interrogation).toBe(12);
    expect(byId.just_i.mc).toBe(12);
    expect(byId.just_i.moyenne).toBe(13);
  });

  it('exclut les cases vides, signale la fiche incomplète et calcule le reste', () => {
    const sheet = sheetFor(students, assessments, grades);
    const blank = sheet.rows.find((row) => row.student_id === 'blank');

    expect(blank.categories.interrogation).toBeNull();
    expect(blank.mc).toBe(14);
    expect(blank.moyenne).toBe(15);
    expect(blank.incomplete).toBe(true);
    expect(blank.empty_cells).toEqual(['i1', 'i2']);
    expect(sheet.statistics.non_classes).toBe(2);
  });
});

describe('computePeriodSheet — arrondis et appréciations', () => {
  it('conserve la précision jusqu’à la moyenne finale puis arrondit (5 vers le haut)', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 12),
      makeGrade('d1', 's1', 12),
      makeGrade('c1', 's1', 13.01),
    ];

    const row = sheetFor(students, assessments, grades, { ...COURSE, coefficient: 3 }).rows[0];
    expect(row.moyenne_exacte).toBeCloseTo(12.505, 10);
    expect(row.moyenne).toBe(12.51);
    // Total part de la moyenne arrondie : 12,51 × 3 = 37,53 (et non 12,505 × 3 = 37,515 → 37,52)
    expect(row.total).toBe(37.53);
  });

  it('arrondit 12,625 à 12,63 (interrogation 13, devoir 12,5, compo 12,5)', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 13),
      makeGrade('d1', 's1', 12.5),
      makeGrade('c1', 's1', 12.5),
    ];

    const row = sheetFor(students, assessments, grades).rows[0];
    expect(row.mc).toBe(12.75);
    expect(row.moyenne_exacte).toBeCloseTo(12.625, 10);
    expect(row.moyenne).toBe(12.63);
  });

  it('calcule l’appréciation sur la moyenne arrondie', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 16),
      makeGrade('d1', 's1', 16),
      makeGrade('c1', 's1', 15.99),
    ];

    const row = sheetFor(students, assessments, grades).rows[0];
    expect(row.moyenne_exacte).toBeCloseTo(15.995, 10);
    expect(row.moyenne).toBe(16);
    expect(row.appreciation).toBe('Très bien');
  });

  it('applique les seuils d’appréciation', () => {
    expect(appreciate(16)).toBe('Très bien');
    expect(appreciate(14)).toBe('Bien');
    expect(appreciate(12)).toBe('Assez bien');
    expect(appreciate(10)).toBe('Passable');
    expect(appreciate(8)).toBe('Insuffisant');
    expect(appreciate(7.99)).toBe('Faible');
    expect(appreciate(null)).toBeNull();
  });
});

describe('computePeriodSheet — diagnostics et périmètre', () => {
  it('signale les valeurs invalides, hors barème, types inconnus et doublons', () => {
    const students = [makeStudent('s1', 'Doe', 'Jean')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('x1', 'projet'),
    ];
    const grades = [
      makeGrade('i1', 's1', 'abc'),
      makeGrade('i1', 's1', 21),
    ];

    const sheet = sheetFor(students, assessments, grades);
    expect(sheet.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'unknown_assessment_type', assessment_id: 'x1' }),
        expect.objectContaining({ code: 'duplicate_grade', assessment_id: 'i1', student_id: 's1' }),
      ]),
    );
    // Le dernier doublon (21) reste inclus et est signalé hors barème.
    expect(sheet.diagnostics).toContainEqual(
      expect.objectContaining({ code: 'out_of_range', assessment_id: 'i1', student_id: 's1' }),
    );
    expect(sheet.rows[0].moyenne).toBe(21);
  });

  it('ignore les évaluations et élèves hors du cours, de la période ou de la classe', () => {
    const students = [
      makeStudent('s1', 'Doe', 'Jean'),
      makeStudent('s2', 'Other', 'Classe', { class_id: 'class-2' }),
    ];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('other-course', 'interrogation', { course_id: 'course-autre' }),
      makeAssessment('other-period', 'interrogation', { period_id: 'period-2' }),
    ];
    const grades = [
      makeGrade('i1', 's1', 14),
      makeGrade('other-course', 's1', 20),
      makeGrade('other-period', 's1', 20),
      makeGrade('i1', 's2', 20),
    ];

    const sheet = sheetFor(students, assessments, grades);
    expect(sheet.rows.map((row) => row.student_id)).toEqual(['s1']);
    expect(sheet.rows[0].moyenne).toBe(14);
  });

  it('refuse une formule non définie', () => {
    expect(() =>
      sheetFor([], [], [], { ...COURSE, formula: 'moyenne_ponderee_custom' }),
    ).toThrow(/Unsupported formula/);
  });
});
