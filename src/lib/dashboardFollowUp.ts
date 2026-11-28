import { monday, shiftDay } from "./agenda";
import { whatsappUrl } from "./patientHistory";

export type FollowUpPatient = { id: string; nombre: string; fecha_nacimiento: string; contacto_celular: string | null };
export type FollowUpConsultation = { paciente_id: string; fecha: string };
export type FollowUpAppointment = { paciente_id: string; fecha: string; estado: string };
export type PendingFollowUp = { patient: FollowUpPatient; lastConsultation: string; daysSince: number };

const utcDay = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.floor((utcDay(to) - utcDay(from)) / 86400000);

export function pendingFollowUps(
  patients: FollowUpPatient[],
  consultations: FollowUpConsultation[],
  appointments: FollowUpAppointment[],
  today: string,
  thresholdDays = 30,
): PendingFollowUp[] {
  const latest = new Map<string, string>();
  for (const consultation of consultations) {
    const current = latest.get(consultation.paciente_id);
    if (!current || consultation.fecha > current) latest.set(consultation.paciente_id, consultation.fecha);
  }
  const scheduled = new Set(appointments.filter((appointment) =>
    appointment.estado === "programada" && appointment.fecha >= today
  ).map((appointment) => appointment.paciente_id));

  return patients.flatMap((patient) => {
    const lastConsultation = latest.get(patient.id);
    if (!lastConsultation || scheduled.has(patient.id)) return [];
    const daysSince = daysBetween(lastConsultation, today);
    return daysSince > thresholdDays ? [{ patient, lastConsultation, daysSince }] : [];
  }).sort((a, b) => a.lastConsultation.localeCompare(b.lastConsultation) || a.patient.nombre.localeCompare(b.patient.nombre));
}

export function followUpAppointmentCounts(appointments: FollowUpAppointment[], today: string) {
  const weekEnd = shiftDay(monday(today), 6);
  const scheduled = appointments.filter((appointment) => appointment.estado === "programada");
  return {
    today: scheduled.filter((appointment) => appointment.fecha === today).length,
    thisWeek: scheduled.filter((appointment) => appointment.fecha >= today && appointment.fecha <= weekEnd).length,
  };
}

export function followUpWhatsappUrl(patientName: string, phone: string | null) {
  const base = whatsappUrl(phone);
  if (!base) return null;
  const message = `Buen día, le escribo para coordinar la consulta de seguimiento de ${patientName}. ¿Qué día y horario le vendría bien?`;
  return `${base}?text=${encodeURIComponent(message)}`;
}
