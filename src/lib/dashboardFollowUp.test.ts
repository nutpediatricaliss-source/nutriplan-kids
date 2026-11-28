import { describe, expect, it } from "vitest";
import { followUpAppointmentCounts, followUpWhatsappUrl, pendingFollowUps, type FollowUpPatient } from "./dashboardFollowUp";

const patients: FollowUpPatient[] = [
  { id: "old", nombre: "Ana", fecha_nacimiento: "2020-01-01", contacto_celular: "0991234567" },
  { id: "boundary", nombre: "Luis", fecha_nacimiento: "2021-01-01", contacto_celular: null },
  { id: "scheduled", nombre: "Sol", fecha_nacimiento: "2019-01-01", contacto_celular: null },
  { id: "none", nombre: "Sin consulta", fecha_nacimiento: "2022-01-01", contacto_celular: null },
];
const consultations = [
  { paciente_id: "old", fecha: "2026-10-01" },
  { paciente_id: "old", fecha: "2026-10-20" },
  { paciente_id: "boundary", fecha: "2026-10-29" },
  { paciente_id: "scheduled", fecha: "2026-09-01" },
];
const appointments = [
  { paciente_id: "scheduled", fecha: "2026-11-29", estado: "programada" },
  { paciente_id: "old", fecha: "2026-11-28", estado: "cancelada" },
];

describe("Dashboard follow-up rules", () => {
  it("includes only patients whose latest consultation is more than N days old", () => {
    const result = pendingFollowUps(patients, consultations, appointments, "2026-11-28", 30);
    expect(result.map((item) => item.patient.id)).toEqual(["old"]);
    expect(result[0]).toMatchObject({ lastConsultation: "2026-10-20", daysSince: 39 });
  });

  it("sorts pending patients from oldest to most recent consultation", () => {
    const result = pendingFollowUps(patients, consultations, [], "2026-11-28", 15);
    expect(result.map((item) => item.patient.id)).toEqual(["scheduled", "old", "boundary"]);
  });

  it("counts scheduled appointments today and through Sunday of this week", () => {
    const counts = followUpAppointmentCounts([
      { paciente_id: "a", fecha: "2026-11-28", estado: "programada" },
      { paciente_id: "b", fecha: "2026-11-29", estado: "programada" },
      { paciente_id: "c", fecha: "2026-11-30", estado: "programada" },
      { paciente_id: "d", fecha: "2026-11-28", estado: "cancelada" },
    ], "2026-11-28");
    expect(counts).toEqual({ today: 1, thisWeek: 2 });
  });

  it("uses the Ecuador phone prefix and preloads the requested WhatsApp text", () => {
    const url = followUpWhatsappUrl("Ana", "0991234567");
    expect(url).toContain("https://wa.me/593991234567?text=");
    expect(decodeURIComponent(url!.split("?text=")[1])).toBe("Buen día, le escribo para coordinar la consulta de seguimiento de Ana. ¿Qué día y horario le vendría bien?");
    expect(followUpWhatsappUrl("Ana", null)).toBeNull();
  });
});
