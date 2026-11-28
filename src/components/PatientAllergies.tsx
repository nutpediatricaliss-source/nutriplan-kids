import { Badge } from "@/components/ui/badge";

export default function PatientAllergies({ allergies, revisedPalette = false }: { allergies: string[] | null; revisedPalette?: boolean }) {
  if (!allergies?.length) return null;
  return <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Alergias del paciente">
    {allergies.map((tag) => <Badge key={tag} variant="outline" className={`${revisedPalette ? "patient-tag-allergy" : "support-rose"} max-w-full whitespace-normal break-words rounded-lg`}>{tag}</Badge>)}
  </div>;
}