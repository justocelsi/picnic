/**
 * Achica una foto en el navegador, antes de subirla.
 *
 * Una foto de celular pesa entre 2 y 5 MB. En diciembre de 2026 las fotos
 * enteras se comieron los 5 GB por mes del plan gratis de Supabase y la base
 * quedó cortada. Achicada acá pesa unos cientos de KB: aunque falle todo lo
 * demás (el optimizador, las copias guardadas), una visita gasta poco.
 *
 * Nunca rompe una subida: si el navegador no puede con la foto, o si achicarla
 * no la hace más liviana, devuelve el archivo original.
 */

export const LADO_MAXIMO = 2000;
const LIVIANA = 400 * 1024;
const CALIDAD = 0.85;
const ACHICABLES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** El tamaño nuevo, con la misma proporción y sin agrandar nunca. */
export function medidas(ancho, alto, maximo = LADO_MAXIMO) {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
    achica: escala < 1,
  };
}

/** La extensión que corresponde al contenido, no al nombre del archivo. */
export function extensionDe(tipo) {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif", "image/svg+xml": "svg" }[tipo] ?? null;
}

const aBlob = (lienzo, tipo) => new Promise((listo) => lienzo.toBlob(listo, tipo, CALIDAD));

export async function achicarImagen(archivo) {
  if (!ACHICABLES.includes(archivo?.type)) return archivo;

  let mapa;
  try {
    // from-image: respeta la rotación con la que se sacó la foto.
    mapa = await createImageBitmap(archivo, { imageOrientation: "from-image" });
    const { ancho, alto, achica } = medidas(mapa.width, mapa.height);
    if (!achica && archivo.size <= LIVIANA) return archivo;

    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    const pincel = lienzo.getContext("2d");
    pincel.imageSmoothingQuality = "high";
    pincel.drawImage(mapa, 0, 0, ancho, alto);

    let nueva = await aBlob(lienzo, "image/webp");
    // Safari no sabe escribir WEBP y devuelve un PNG. Va JPG, salvo que la
    // foto pueda tener transparencia: en JPG el fondo quedaría negro.
    if (nueva?.type !== "image/webp") {
      if (archivo.type !== "image/jpeg") return archivo;
      nueva = await aBlob(lienzo, "image/jpeg");
    }
    return nueva && nueva.size < archivo.size ? nueva : archivo;
  } catch {
    return archivo;
  } finally {
    mapa?.close?.();
  }
}
