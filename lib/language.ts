import { pageForPath, routes } from "./content";

/**
 * The site is in English. A guide for one market may be in the language people
 * there read: its record in content/route-manifest.json then has another
 * `locale`, and these are the few fixed words around its text. The menu, the
 * footer and the form stay in English, and say so with `lang="en"`.
 */
export const words = {
  en: {
    name: "English",
    /** For `lang`, `hreflang` and structured data. */
    tag: "en",
    /** For link cards. */
    card: "en_US",
    picture:
      "VolumeRail. Move value. Open markets. Manta flies along a lime rail that carries a payment out of a phone.",
    home: "Home",
    guides: "Guides",
    crumbs: "Breadcrumb",
    contents: "On this page",
    updated: "Updated on",
    plain: "In plain words. This is not legal or tax advice.",
    questions: "Straight answers.",
    source: "Source",
    check: "Check us.",
    opened: (days: string) =>
      `We opened every document ${days}. Rules and limits change, so look at the original before you rely on a figure.`,
    undated: "no date on the page",
    itself: "a company about itself",
    next: "Read next",
    /** Said of a document or a page, by the name of its language. */
    foreign: { English: "", Spanish: "in Spanish" } as Record<string, string>,
  },
  es: {
    name: "Spanish",
    tag: "es-PE",
    card: "es_PE",
    picture:
      "VolumeRail. Move value. Open markets. Manta vuela sobre un riel de color lima que saca un pago de un celular.",
    home: "Inicio",
    guides: "Guías",
    crumbs: "Ruta de navegación",
    contents: "En esta página",
    updated: "Actualizado el",
    plain: "En palabras sencillas. Esto no es asesoría legal ni tributaria.",
    questions: "Respuestas directas.",
    source: "Fuente",
    check: "Compruébelo.",
    opened: (days: string) =>
      `Abrimos cada documento ${days}. Las reglas y los límites cambian, así que revise el original antes de usar una cifra.`,
    undated: "sin fecha en la página",
    itself: "dato de la propia empresa",
    next: "Siga leyendo",
    foreign: { English: "en inglés", Spanish: "" } as Record<string, string>,
  },
};
export type Spoken = keyof typeof words;

/** The language of the page at an address. */
export const localeOf = (path: string) =>
  (pageForPath(path)?.locale ?? "en") as Spoken;

/** For a link: the language of its page, if the words around it are in another. */
export function foreign(path: string, around: Spoken = "en") {
  const locale = localeOf(path);
  return locale === around ? undefined : words[locale].tag;
}

/** Every address that is not in English, for the `<html>` element. */
export const languages = Object.fromEntries(
  routes
    .filter((route) => route.locale !== "en")
    .map((route) => [route.path, words[route.locale as Spoken].tag]),
);
