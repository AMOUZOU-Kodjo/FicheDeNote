/** Jeu déterministe de 60 élèves pour le pré-contrôle de bout en bout (M7). */
import { GRADE_STATUSES } from '../../domain/index.js';

const LAST_NAMES = [
  'Adjoa', 'Agbéyomé', 'Aholou', 'Akakpo', 'Akouété', 'Alipui', 'Ameganvi', 'Ametepe',
  'Amuzu', 'Anani', 'Apevosso', 'Assogba', 'Atakora', 'Atsou', 'Ayité', 'Bada',
  'Ballo', 'Batawui', 'Boko', 'Boukpessi', 'Dabla', 'Dagba', 'Dakpo', 'Daninyo',
  'Dassi', 'Djié', 'Dossou', 'Edoh', 'Ekoué', 'Fiawoo', 'Foli', 'Gadzgbo',
  'Gbaguidi', 'Gbocho', 'Gnansounou', 'Hounsa', 'Hountondji', 'Ihou', 'Kaboudja',
  'Kadja', 'Kamga', 'Kpatcha', 'Kprou', 'Kuassi', 'Lalè', 'Lawson', 'Mawussi',
  'Mensah', 'N’Djeri', 'Naron', 'Noudjo', 'Nubukpo', 'Ocloo', 'Ouattara', 'Pagnoul',
  'Sambali', 'Sèna', 'Tchala', 'Tchangai', 'Togbé', 'Zinsou',
];

const FIRST_NAMES_F = [
  'Afiavi', 'Akuavi', 'Amélie', 'Awa', 'Ayaba', 'Bénédicte', 'Chantal', 'Clarisse',
  'Délali', 'Dorothée', 'Élise', 'Estelle', 'Fatimata', 'Grâce', 'Hélène', 'Irène',
  'Jeanne', 'Kafui', 'Kédjéna', 'Léa', 'Lydie', 'Mado', 'Mariam', 'Mireille',
  'Nadège', 'Nana', 'Odette', 'Paulette', 'Rosine', 'Sonia',
];

const FIRST_NAMES_M = [
  'Ablam', 'Adama', 'Aklesso', 'Alexis', 'Anicet', 'Arnaud', 'Barthélemy', 'Brice',
  'Cédric', 'Christian', 'Davy', 'Didier', 'Emmanuel', 'Evariste', 'Fabrice', 'Francois',
  'Gildas', 'Hervé', 'Ibrahim', 'Jean-Marc', 'Kévin', 'Kodjo', 'Landry', 'Luc',
  'Mamadou', 'Mathieu', 'Moussa', 'Noël', 'Olivier', 'Pascal',
];

/** Générateur linéaire déterministe : même jeu à chaque exécution. */
function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function score(random, min = 6, max = 19.5) {
  const value = min + random() * (max - min);
  return (Math.round(value * 4) / 4).toFixed(2).replace('.', ',');
}

export function buildDataset60() {
  const random = makeRandom(20261225);
  const year = { id: 'y1', label: '2026-2027', period_type: 'trimestre', formula: 'default' };
  const periods = [1, 2, 3].map((order) => ({
    id: `p${order}`,
    year_id: year.id,
    order,
    weight: 1,
    status: 'open',
  }));
  const classGroup = { id: 'cl1', year_id: year.id, name: '6e A' };
  const subject = { id: 'su1', name: 'Mathématiques' };
  const course = { id: 'co1', class_id: classGroup.id, subject_id: subject.id, coefficient: 4, formula: 'default' };

  // Ordre volontairement non alphabétique pour vérifier le tri Intl.Collator('fr').
  const students = Array.from({ length: 60 }, (_, index) => {
    const sex = index % 2 === 0 ? 'F' : 'M';
    const names = sex === 'F' ? FIRST_NAMES_F : FIRST_NAMES_M;
    return {
      id: `s${String(index + 1).padStart(2, '0')}`,
      class_id: classGroup.id,
      last_name: LAST_NAMES[(index * 17 + 5) % LAST_NAMES.length],
      first_names: names[Math.floor(index / 2)],
      number: `E${String(index + 1).padStart(3, '0')}`,
      sex,
    };
  });

  const assessments = periods.flatMap((period) => [
    { id: `i1-${period.id}`, course_id: course.id, period_id: period.id, type: 'interrogation', label: 'Interro 1', max_score: 20 },
    { id: `i2-${period.id}`, course_id: course.id, period_id: period.id, type: 'interrogation', label: 'Interro 2', max_score: 20 },
    { id: `d1-${period.id}`, course_id: course.id, period_id: period.id, type: 'devoir', label: 'Devoir 1', max_score: 20 },
    { id: `compo-${period.id}`, course_id: course.id, period_id: period.id, type: 'composition', label: 'Composition', max_score: 20 },
  ]);

  const grades = [];
  for (const period of periods) {
    for (const student of students) {
      const index = Number(student.id.slice(1)) - 1;
      const values = [score(random), score(random), score(random), score(random)];
      const status = ['present', 'present', 'present', 'present'];
      if (period.id === 'p1') {
        // Cas limites ciblés sur la période auditée.
        if (index === 0 || index === 1) values.splice(0, 4, '14', '14', '14', '14'); // ex æquo
        if (index === 2) values[0] = '22'; // note hors barème
        if (index === 3) values[2] = null; // case vide
        if (index === 4) status[3] = GRADE_STATUSES.ABSENT_JUSTIFIED; // non classé
        if (index === 5) status[3] = GRADE_STATUSES.EXEMPT; // non classé
        if (index === 6) {
          status[0] = GRADE_STATUSES.ABSENT_UNJUSTIFIED;
          values[0] = null;
          status[2] = GRADE_STATUSES.ABSENT_UNJUSTIFIED;
          values[2] = null;
        }
        if (index === 7) status[1] = GRADE_STATUSES.ABSENT_JUSTIFIED;
        if (index === 8) values[0] = '13,75'; // virgule décimale
      } else if (period.id === 'p2' && index % 15 === 0) {
        values[3] = null; // trou en période 2 → annuelle incomplète pour ces élèves
      }
      ['i1', 'i2', 'd1', 'compo'].forEach((prefix, position) => {
        grades.push({
          id: `${prefix}-${period.id}::${student.id}`,
          assessment_id: `${prefix}-${period.id}`,
          student_id: student.id,
          value: values[position],
          status: status[position],
        });
      });
    }
  }

  const meta = {
    class_name: classGroup.name,
    subject_name: subject.name,
    period_order: 1,
    year_label: year.label,
    coefficient: course.coefficient,
    establishment: 'Lycée de Lomé',
    assessments: assessments.filter((item) => item.period_id === 'p1'),
  };

  return { year, periods, classGroup, subject, course, students, assessments, grades, meta };
}
