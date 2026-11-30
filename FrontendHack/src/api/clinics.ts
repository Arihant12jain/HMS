import { api, asArray, sanitizeUser, statusOf } from './client';
import { parseDurationMinutes, toIsoMinutes } from '../lib/duration';
import { normalizeLocalIso } from '../lib/datetime';
import { filterClinics } from '../lib/specialities';
import { distanceKm } from '../lib/geo';
import type { Clinic, CreateClinicRequest, Slot } from '../types';

type RawClinic = Omit<Clinic, 'slotLength'> & { slotLength?: unknown };

export function normalizeClinic(raw: RawClinic): Clinic {
  return {
    ...raw,
    id: Number(raw.id),
    slotLength: parseDurationMinutes(raw.slotLength),
    doctor: sanitizeUser(raw.doctor),
    address: raw.address ?? null,
  };
}

const normalizeList = (data: unknown) => asArray<RawClinic>(data).filter(Boolean).map(normalizeClinic);

/**
 * Several clinic endpoints call `.get(0)` on the result and throw a 500 when the
 * list is empty. Treat that specific case as "no results" instead of an error.
 */
async function emptyOn500<T>(fn: () => Promise<T[]>): Promise<T[]> {
  try {
    return await fn();
  } catch (err) {
    if (statusOf(err) === 500) return [];
    throw err;
  }
}

/** GET /api/clinic/findall */
export function findAllClinics(): Promise<Clinic[]> {
  return emptyOn500(async () => normalizeList((await api.get('/api/clinic/findall')).data));
}

/** Clinics within `radiusKm` of a point, computed here from /findall. Skips clinics with no usable coordinates. */
async function nearestFromAll(lat: number, lng: number, radiusKm: number): Promise<Clinic[]> {
  const all = await findAllClinics();
  return all
    .filter((c) => Number.isFinite(c.address?.latitude) && Number.isFinite(c.address?.longitude))
    .map((c) => ({ ...c, distance: distanceKm(lat, lng, c.address!.latitude!, c.address!.longitude!) }))
    .filter((c) => c.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}

/**
 * GET /api/clinic/getnearest/{lat}/{lng}/{radiusKm}, sorted by distance.
 *
 * The backend handler dereferences every clinic's address without a null check, so a single
 * clinic with no address (or an empty table) turns the whole call into a 500. When that happens
 * we fall back to /findall and compute the distances here, rather than showing a false "no results".
 */
export async function getNearestClinics(lat: number, lng: number, radiusKm: number): Promise<Clinic[]> {
  try {
    const { data } = await api.get(`/api/clinic/getnearest/${lat}/${lng}/${radiusKm}`);
    return normalizeList(data).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  } catch (err) {
    const s = statusOf(err);
    if (s === 401 || s === 403 || s === undefined) throw err; // auth / network problems are not ours to mask
    console.warn(`getnearest failed (HTTP ${s}); computing nearby clinics from /findall instead.`);
    return nearestFromAll(lat, lng, radiusKm);
  }
}

// The spec mentions GET /api/clinic/search, but the current backend has no such route.
// Try it once; if it isn't there, remember that for the session and search client-side.
let searchEndpointAvailable = true;

/** GET /api/clinic/search?query=…, falling back to /findall plus a client-side symptom→speciality filter. */
export async function searchClinics(query: string): Promise<Clinic[]> {
  const q = query.trim();
  if (searchEndpointAvailable && q) {
    try {
      const { data } = await api.get('/api/clinic/search', { params: { query: q } });
      if (Array.isArray(data)) return normalizeList(data);
      searchEndpointAvailable = false;
    } catch (err) {
      const s = statusOf(err);
      if (s === 404 || s === 405 || s === 400 || (s !== undefined && s >= 500)) {
        searchEndpointAvailable = false;
      } else {
        throw err;
      }
    }
  }
  return filterClinics(await findAllClinics(), q);
}

/** GET /api/clinic/doctorId/{id}. The backend returns 200 with an empty body when there's no clinic. */
export async function getClinicByDoctor(doctorId: number): Promise<Clinic | null> {
  const { data } = await api.get(`/api/clinic/doctorId/${doctorId}`);
  return data && typeof data === 'object' && 'id' in data ? normalizeClinic(data as RawClinic) : null;
}

/** POST /api/clinic/create. The doctor is taken from the JWT. slotLength is sent as an ISO duration. */
export async function createClinic(body: CreateClinicRequest): Promise<Clinic> {
  const { data } = await api.post('/api/clinic/create', { ...body, slotLength: toIsoMinutes(body.slotLength) });
  return normalizeClinic(data as RawClinic);
}

/** PUT /api/clinic/update. Updates the signed-in doctor's own clinic (404 if none). */
export async function updateClinic(body: CreateClinicRequest): Promise<Clinic> {
  const { data } = await api.put('/api/clinic/update', { ...body, slotLength: toIsoMinutes(body.slotLength) });
  return normalizeClinic(data as RawClinic);
}

/** GET /api/clinic/{doctorId}/slots?date=YYYY-MM-DD. Free, future slots. 404 (no clinic) and the 500-on-empty quirk mean no slots. */
export function getAvailableSlots(doctorId: number, date: string): Promise<Slot[]> {
  return emptyOn500(async () => {
    try {
      const { data } = await api.get(`/api/clinic/${doctorId}/slots`, { params: { date } });
      return asArray<Slot>(data).map((s) => ({
        id: Number(s.id),
        startTime: normalizeLocalIso(s.startTime),
        endTime: normalizeLocalIso(s.endTime),
      }));
    } catch (err) {
      if (statusOf(err) === 404) return [];
      throw err;
    }
  });
}
