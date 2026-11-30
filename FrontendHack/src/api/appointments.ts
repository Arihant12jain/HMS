import { api, asArray, sanitizeUser } from './client';
import { normalizeLocalIso } from '../lib/datetime';
import type { Appointment, TimeSlot } from '../types';

type RawAppointment = Appointment & { Status?: boolean };

export function normalizeAppointment(raw: RawAppointment): Appointment {
  return {
    id: Number(raw.id),
    doctor: sanitizeUser(raw.doctor),
    patient: sanitizeUser(raw.patient),
    startTime: normalizeLocalIso(raw.startTime),
    endTime: normalizeLocalIso(raw.endTime),
    status: Boolean(raw.status ?? raw.Status),
  };
}

const normalizeList = (data: unknown) =>
  asArray<RawAppointment>(data)
    .filter(Boolean)
    .map(normalizeAppointment)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

/** POST /appointments/book. Claims the slot atomically; the patient comes from the JWT. */
export async function bookAppointment(slotId: number): Promise<Appointment | null> {
  const { data } = await api.post('/appointments/book', { slotId });
  return data && typeof data === 'object' ? normalizeAppointment(data as RawAppointment) : null;
}

/** DELETE /appointments/cancel/{id} */
export async function cancelAppointment(id: number): Promise<void> {
  await api.delete(`/appointments/cancel/${id}`);
}

/** POST /appointments/complete/{id}. NOTE: this TOGGLES status server-side, so never call it twice. */
export async function toggleAppointmentStatus(id: number): Promise<void> {
  await api.post(`/appointments/complete/${id}`);
}

/** GET /appointments/patient/{patientId}. Only this patient's appointments. */
export async function getPatientAppointments(patientId: number): Promise<Appointment[]> {
  return normalizeList((await api.get(`/appointments/patient/${patientId}`)).data);
}

/** GET /appointments/doctor/{doctorId}. Only this doctor's appointments. */
export async function getDoctorAppointments(doctorId: number): Promise<Appointment[]> {
  return normalizeList((await api.get(`/appointments/doctor/${doctorId}`)).data);
}

/** GET /appointments/patient/{patientId}/doctor/{doctorId} */
export async function getPatientDoctorAppointments(patientId: number, doctorId: number): Promise<Appointment[]> {
  return normalizeList((await api.get(`/appointments/patient/${patientId}/doctor/${doctorId}`)).data);
}

/**
 * GET /appointments/pending. WARNING: the current backend returns pending appointments for ALL
 * users (it isn't JWT-scoped). The UI uses the per-user endpoints instead.
 */
export async function getPendingAppointments(): Promise<Appointment[]> {
  return normalizeList((await api.get('/appointments/pending')).data);
}

/** GET /appointments/completed. Same caveat as getPendingAppointments. */
export async function getCompletedAppointments(): Promise<Appointment[]> {
  return normalizeList((await api.get('/appointments/completed')).data);
}

/** GET /appointments/doctor/{doctorId}/conflicts?start=…&end=… (BETWEEN is inclusive on both ends). */
export async function getDoctorConflicts(doctorId: number, start: string, end: string): Promise<TimeSlot[]> {
  const { data } = await api.get(`/appointments/doctor/${doctorId}/conflicts`, { params: { start, end } });
  return asArray<TimeSlot>(data);
}
