import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type jsPDF from "jspdf";
import { generatePdf, type PdfConfig, type PdfData } from "./pdfGenerator";
import { moveMenuItem } from "./menuItemOrder";

type PageSize = { width: number; height: number };

const { pages, pdfContents, textRuns } = vi.hoisted(() => ({ pages: [] as PageSize[], pdfContents: [] as string[], textRuns: [] as { text: string; color: string; x: number; y: number; width: number; pageWidth: number }[] }));

vi.mock("jspdf", async (importOriginal) => {
  const module = await importOriginal<typeof import("jspdf")>();
  const ActualJsPDF = module.default;
  return {
    default: class extends ActualJsPDF {
      constructor(...args: ConstructorParameters<typeof ActualJsPDF>) {
        super(...args);
        const originalText = this.text.bind(this);
        this.text = ((...params: Parameters<jsPDF["text"]>) => {
          const [text, x, y] = params;
          if (typeof text === "string") textRuns.push({ text, x, y, color: this.getTextColor(), width: this.getTextWidth(text), pageWidth: this.internal.pageSize.getWidth() });
          return originalText(...params);
        }) as jsPDF["text"];
      }
      save = ((_filename?: string, options?: { returnPromise: true }) => {
        pdfContents.push(this.output());
        for (let page = 1; page <= this.getNumberOfPages(); page++) {
          this.setPage(page);
          pages.push({
            width: this.internal.pageSize.getWidth(),
            height: this.internal.pageSize.getHeight(),
          });
        }
        return options?.returnPromise ? Promise.resolve() : this;
      }) as jsPDF["save"];
    },
  };
});

const config: PdfConfig = {
  estilo: "grid",
  generalidades: "Tomar agua",
  snacksColaciones: "Fruta de temporada",
  recomendaciones: "Incluir vegetales",
  mensajeAgradecimiento: "Gracias por confiar en mí.",
  contacto: "ND. Lissette Gutiérrez",
};

function makeData(): PdfData {
  return {
    plan: {
      nombre_paciente: "Paciente de prueba",
      dias: 14,
      tiempos_comida: ["Desayuno", "Comida"],
    } as PdfData["plan"],
    items: [1, 8].map((dia) => ({
      dia,
      tiempo_comida: "Comida",
      tipo: "receta",
      item_id: "recipe-1",
      porcion: "1 porción",
      incluir_detalle_pdf: true,
    })) as PdfData["items"],
    alimentos: [],
    recetas: [{
      id: "recipe-1",
      nombre: "Porridge de avena",
      ingredientes: "Avena; Leche",
      preparacion: "Cocinar la avena. Servir tibio.",
      imagen_url: null,
    }] as PdfData["recetas"],
  };
}

function expectPortrait(size: PageSize) {
  expect(size.width).toBeCloseTo(210, 0);
  expect(size.height).toBeCloseTo(297, 0);
}

function expectLandscape(size: PageSize) {
  expect(size.width).toBeCloseTo(297, 0);
  expect(size.height).toBeCloseTo(210, 0);
}

describe("PDF page orientation", () => {
  beforeEach(() => {
    pages.length = 0;
    pdfContents.length = 0;
    textRuns.length = 0;
    vi.stubGlobal("Image", class {
      onload: (() => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      crossOrigin: string | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onerror?.(new Event("error")));
      }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps only consecutive weekly menu pages landscape", async () => {
    await generatePdf(makeData(), config);

    expect(pages).toHaveLength(8);
    pages.slice(0, 2).forEach(expectPortrait);
    pages.slice(2, 4).forEach(expectLandscape);
    pages.slice(4).forEach(expectPortrait);
  });

  it("returns the final page to portrait when optional sections are absent", async () => {
    const data = makeData();
    data.items = data.items.map((item) => ({ ...item, incluir_detalle_pdf: false }));

    await generatePdf(data, {
      ...config,
      generalidades: "",
      snacksColaciones: "",
      recomendaciones: "",
    });

    expect(pages).toHaveLength(4);
    expectPortrait(pages[0]);
    pages.slice(1, 3).forEach(expectLandscape);
    expectPortrait(pages[3]);
  });

  it("keeps every page portrait in list mode", async () => {
    await generatePdf(makeData(), { ...config, estilo: "lista" });

    expect(pages).toHaveLength(8);
    pages.forEach(expectPortrait);
  });

  for (const estilo of ["lista", "grid"] as const) {
    it(`prints moved items in their new order in ${estilo} mode`, async () => {
      const data = makeData();
      const original = ["PrimeroOriginal", "SegundoOriginal"].map((name, orden) => ({
        id: name, plan_id: "plan", dia: 1, tiempo_comida: "Comida", tipo: "personalizado", item_id: name,
        nombre_override: name, orden, porcion: "2", nota_menu: "", marca: null,
        incluir_detalle_pdf: false, created_at: "2026-12-07",
      }));
      data.items = moveMenuItem(original, "SegundoOriginal", 1, { meal: "Comida", beforeId: "PrimeroOriginal" });
      await generatePdf(data, { ...config, estilo });
      const output = pdfContents[0] ?? "";
      expect(output.indexOf("SegundoOriginal")).toBeGreaterThan(-1);
      expect(output.indexOf("PrimeroOriginal")).toBeGreaterThan(output.indexOf("SegundoOriginal"));
    });
  }

  for (const [marca, color] of [["alergeno", "#d9480f"], ["blw", "#6d28d9"], [null, "#282828"]] as const) {
    it(`includes wrapped notes and quantities in horizontal cells with mark ${marca}`, async () => {
      const data = makeData();
      data.items = [{ ...data.items[0], tipo: "alimento", nombre_override: "Pollo", porcion: "2", nota_menu: "triturado suave sin trozos grandes", marca }];
      data.alimentos = [{ id: "recipe-1", nombre: "Pechuga de pollo sin piel", porcion: "1 taza" }] as PdfData["alimentos"];
      await generatePdf(data, { ...config, generalidades: "", snacksColaciones: "", recomendaciones: "" });
      const cellRight = 11 + 26 + (297 - 22 - 26) / 7;
      const runs = textRuns.filter((run) => run.pageWidth > 290 && run.y > 24 && run.y < 190 && run.x > 37 && run.x < cellRight);
      const text = runs.map((run) => run.text).join(" ");
      expect(text).toContain("Pollo");
      expect(text).toContain("(2 taza)");
      expect(text).toContain("(triturado");
      expect(text).toContain("grandes)");
      const noteRuns = runs.filter((run) => /triturado|suave|trozos|grandes/.test(run.text));
      expect(noteRuns.length).toBeGreaterThan(1);
      // jsPDF's RGB getter truncates normalized channels by up to one unit.
      for (const run of noteRuns) for (const offset of [1, 3, 5]) {
        expect(Math.abs(parseInt(run.color.slice(offset, offset + 2), 16) - parseInt(color.slice(offset, offset + 2), 16))).toBeLessThanOrEqual(1);
      }
      expect(runs.filter((run) => run.x > 37).every((run) => run.x + run.width < cellRight)).toBe(true);
    });
  }

  for (const tipo of ["alimento", "receta", "personalizado"]) {
    it(`prints a parenthesized note without a quantity for ${tipo} in the table`, async () => {
      const data = makeData();
      data.items = [{ ...data.items[0], tipo, nombre_override: "Pollo", porcion: "", nota_menu: "triturado", marca: null, incluir_detalle_pdf: false }];
      await generatePdf(data, config);
      expect(textRuns.some((run) => run.pageWidth > 290 && run.text === "• Pollo (triturado)")).toBe(true);
    });
  }
});
