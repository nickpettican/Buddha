// Language state + UI chrome strings. Page content lives in
// public/content/{lang}/… ; these are only the interface strings.
export const LANGS = ['en', 'es'];

// Each language named in its own tongue, for the picker.
export const LANG_NAMES = { en: 'English', es: 'Español' };

const STRINGS = {
  en: {
    'siteTitle': 'The Awakened One',
    'nav.index': 'Buddha',
    'nav.marks': 'Marks & Signs',
    'nav.deeds': 'Deeds',
    'nav.teachings': 'Teachings',
    'nav.tripitaka': 'The Canon',
    'nav.kayas': 'Three Kāyas',
    'menu': 'Menu',
    'yanaWheelLabel': 'Vehicle — switching changes the content and look of the whole site',
    'langSwitch': 'Cambiar a español',
    'scrollHint': 'Scroll ↓',
    'goDeeper': 'Go deeper',
    'goDeeperBody': 'Explore the <a href="marks.html">marks and signs</a> of a great being, the <a href="deeds.html">deeds</a> of his life, and <a href="teachings.html">what he taught</a>.',
    'pending': 'Text pending extraction from the source.',
    'prev': '← Previous',
    'next': 'Next →',
    'minorMark': 'Minor mark',
    'majorTab': '32 major marks',
    'minorTab': '80 minor signs',
    'deedOf': 'Deed {n} of {total}',
    'inherited': 'inherited foundation',
    'readInFull': 'Read in full in {mode} mode →',
    'source': 'Source:',
    'framework': 'Framework:',
    'restrictedTag': '☸ Restricted — tap to read the notice',
    'restrictedAria': 'Restricted tantric content — activate to read the notice',
    'tantraTitle': 'A note before reading',
    'tantraP1': 'Some passages on this site touch on subjects that the Vajrayāna tradition holds to be secret — the inner workings of tantric practice. Traditionally such material is received through empowerment and studied under the guidance of a qualified teacher, and reading it is understood to carry commitments.',
    'tantraP2': 'If you practise within a lineage and are unsure whether this material is for you, ask its holders before reading further. Choosing to reveal it, and to share it, is a responsibility that rests with you alone.',
    'returnHome': 'Return to the Buddha',
    'tantraDecline': 'Leave concealed',
    'tantraAccept': 'I understand — reveal',
  },
  es: {
    'siteTitle': 'El Despierto',
    'nav.index': 'El Buda',
    'nav.marks': 'Marcas y señales',
    'nav.deeds': 'Hechos',
    'nav.teachings': 'Enseñanzas',
    'nav.tripitaka': 'El Canon',
    'nav.kayas': 'Los Tres Kāyas',
    'menu': 'Menú',
    'yanaWheelLabel': 'Vehículo: cambiarlo transforma el contenido y el aspecto de todo el sitio',
    'langSwitch': 'Switch to English',
    'scrollHint': 'Desliza ↓',
    'goDeeper': 'Ir más allá',
    'goDeeperBody': 'Explora las <a href="marks.html">marcas y señales</a> de un gran ser, los <a href="deeds.html">hechos</a> de su vida y <a href="teachings.html">lo que enseñó</a>.',
    'pending': 'Texto pendiente de extracción de la fuente.',
    'prev': '← Anterior',
    'next': 'Siguiente →',
    'minorMark': 'Señal menor',
    'majorTab': '32 marcas mayores',
    'minorTab': '80 señales menores',
    'deedOf': 'Hecho {n} de {total}',
    'inherited': 'fundamento heredado',
    'readInFull': 'Léelo completo en el modo {mode} →',
    'source': 'Fuente:',
    'framework': 'Marco:',
    'restrictedTag': '☸ Restringido — toca para leer el aviso',
    'restrictedAria': 'Contenido tántrico restringido: actívalo para leer el aviso',
    'tantraTitle': 'Una nota antes de leer',
    'tantraP1': 'Algunos pasajes de este sitio tocan temas que la tradición Vajrayāna considera secretos: el funcionamiento interno de la práctica tántrica. Tradicionalmente este material se recibe mediante una iniciación y se estudia bajo la guía de un maestro cualificado, y se entiende que leerlo conlleva compromisos.',
    'tantraP2': 'Si practicas dentro de un linaje y no estás seguro de si este material es para ti, consulta a sus responsables antes de seguir leyendo. Revelarlo, y compartirlo, es una responsabilidad que recae únicamente en ti.',
    'returnHome': 'Volver al Buda',
    'tantraDecline': 'Dejar oculto',
    'tantraAccept': 'Lo entiendo: revelar',
  },
};

export function getLang() {
  const l = localStorage.getItem('lang');
  return LANGS.includes(l) ? l : 'en';
}

// Language changes are rare; a reload is the simplest way to re-render
// every injected string and re-fetch content.
export function setLang(lang) {
  if (!LANGS.includes(lang) || lang === getLang()) return;
  localStorage.setItem('lang', lang);
  location.reload();
}

export function t(key, vars) {
  let s = STRINGS[getLang()][key] ?? STRINGS.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
