import type { Clinic } from '../types';

export const SPECIALITIES = [
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Neurology',
  'Dentist',
  'Pediatrics',
  'Gynecology',
  'Psychiatry',
  'Endocrinology',
  'General',
] as const;

/** Symptom / keyword → speciality. Used by the client-side search fallback. */
const SYMPTOM_MAP: Record<string, string[]> = {
  Cardiology: ['heart', 'chest', 'blood pressure', 'bp', 'hypertension', 'palpitation', 'cardiac', 'cholesterol'],
  Dermatology: ['skin', 'rash', 'acne', 'eczema', 'itch', 'hair', 'allergy', 'psoriasis', 'pimple', 'mole'],
  Orthopedics: ['bone', 'joint', 'knee', 'back', 'fracture', 'spine', 'shoulder', 'sprain', 'arthritis', 'ortho'],
  Neurology: ['headache', 'migraine', 'brain', 'seizure', 'nerve', 'stroke', 'dizziness', 'numbness', 'epilepsy', 'neuro'],
  Dentist: ['tooth', 'teeth', 'dental', 'gum', 'cavity', 'toothache', 'mouth', 'braces'],
  Pediatrics: ['child', 'children', 'kid', 'baby', 'infant', 'vaccination', 'paediatric', 'pediatric'],
  Gynecology: ['pregnancy', 'pregnant', 'period', 'menstrual', 'women', 'pcos', 'fertility', 'gynae'],
  Psychiatry: ['anxiety', 'depression', 'stress', 'mental', 'sleep', 'insomnia', 'panic', 'mood'],
  Endocrinology: ['diabetes', 'sugar', 'thyroid', 'hormone', 'obesity', 'weight', 'insulin'],
  General: ['fever', 'cold', 'cough', 'flu', 'fatigue', 'weakness', 'body pain', 'infection', 'checkup', 'physician'],
};

/** Specialities a free-text query points to, by name or by symptom. */
export function specialitiesForQuery(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits = new Set<string>();
  for (const [spec, words] of Object.entries(SYMPTOM_MAP)) {
    const s = spec.toLowerCase();
    if (s.includes(q) || q.includes(s)) hits.add(spec);
    if (words.some((w) => q.includes(w) || (q.length >= 3 && w.startsWith(q)))) hits.add(spec);
  }
  return [...hits];
}

/** Loose speciality equality: "Dentist" ~ "Dental", "Pediatrics" ~ "Paediatrician". */
function specMatches(clinicSpec: string, target: string): boolean {
  const a = clinicSpec.toLowerCase();
  const b = target.toLowerCase();
  if (!a) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const stem = (x: string) => x.replace(/[^a-z]/g, '').replace('paed', 'ped').slice(0, 5);
  return stem(a) === stem(b);
}

/** Client-side search over all clinics: speciality (direct or via symptom), clinic/doctor name, or city. */
export function filterClinics(clinics: Clinic[], query: string): Clinic[] {
  const q = query.trim().toLowerCase();
  if (!q) return clinics;
  const specs = specialitiesForQuery(q);
  return clinics.filter((c) => {
    const spec = c.speciality ?? '';
    return (
      spec.toLowerCase().includes(q) ||
      specs.some((s) => specMatches(spec, s)) ||
      (c.clinicName ?? '').toLowerCase().includes(q) ||
      (c.doctor?.fullName ?? '').toLowerCase().includes(q) ||
      (c.address?.city ?? '').toLowerCase().includes(q)
    );
  });
}
