import { describe, expect, it } from "vitest";
import { achicarImagen, extensionDe, medidas } from "./achicarImagen";

describe("achicarImagen", () => {
  it("lleva el lado más largo al máximo y mantiene la proporción", () => {
    expect(medidas(4000, 3000)).toEqual({ ancho: 2000, alto: 1500, achica: true });
    expect(medidas(3000, 4000)).toEqual({ ancho: 1500, alto: 2000, achica: true });
  });

  it("no agranda una foto chica", () => {
    expect(medidas(800, 600)).toEqual({ ancho: 800, alto: 600, achica: false });
  });

  it("si el navegador no puede, devuelve el archivo original", async () => {
    const archivo = { type: "image/jpeg", size: 3_000_000 };
    expect(await achicarImagen(archivo)).toBe(archivo);
  });

  it("no toca lo que no es una foto achicable", async () => {
    const svg = { type: "image/svg+xml", size: 9_000_000 };
    expect(await achicarImagen(svg)).toBe(svg);
  });

  it("la extensión sale del tipo", () => {
    expect(extensionDe("image/webp")).toBe("webp");
    expect(extensionDe("application/pdf")).toBeNull();
  });
});
