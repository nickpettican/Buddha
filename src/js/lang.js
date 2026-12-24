// Language state + UI chrome strings. Page content lives in
// public/content/{lang}/… ; these are only the interface strings.
export const LANGS = ['en', 'es'];

// Each language named in its own tongue, for the picker.
export const LANG_NAMES = { en: 'English', es: 'Español' };

const STRINGS = {
  en: {
    'siteTitle': 'The Awakened One',
    'siteDescription': 'An interactive, source-based exploration of the Buddha through three traditions: Śrāvakayāna, Mahāyāna and Vajrayāna.',
    'ogImageAlt': 'Painting of the Buddha by Prasad Medakubura',
    'title.index': 'an interactive life of the Buddha',
    'title.marks': 'The 32 Marks and 80 Signs of the Buddha',
    'title.deeds': 'Deeds of the Buddha',
    'title.teachings': 'What the Buddha Taught',
    'title.tripitaka': 'The Buddhist Canon',
    'title.travels': 'Where the Buddha’s Teaching Travelled',
    'title.kayas': 'The Kāyas, Bodies of the Buddha',
    'nav.index': 'Buddha',
    'nav.marks': 'Marks & Signs',
    'nav.deeds': 'Deeds',
    'nav.teachings': 'Teachings',
    'nav.tripitaka': 'The Canon',
    'nav.travels': 'Travels',
    'nav.kayas': 'Kāyas',
    'menu': 'Menu',
    'yanaWheelLabel': 'Vehicle — switching changes the content and look of the whole site',
    'langSwitch': 'Cambiar a español',
    'scrollHint': 'Scroll ↓',
    'goDeeper': 'Go deeper',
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
    'tantraP1': 'Some passages on this site touch on subjects that the Vajrayāna tradition holds to be secret—the inner workings of tantric practice. Traditionally such material is received through empowerment and studied under the guidance of a qualified teacher, and reading it is understood to carry commitments.',
    'tantraP2': 'If you practise within a lineage and are unsure whether this material is for you, ask its holders before reading further. Choosing to reveal it, and to share it, is a responsibility that rests with you alone.',
    'returnHome': 'Return to the Buddha',
    'tantraDecline': 'Leave concealed',
    'tantraAccept': 'I understand — reveal',
    'cookieTitle': 'Cookies',
    'cookieBody': 'With your permission, this site uses Google Analytics to count visits and see which pages are read. It places cookies in your browser, and it loads only if you accept. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">How Google uses this data</a>',
    'cookieAccept': 'Accept',
    'cookieDecline': 'Decline',
    'cookieSettings': 'Cookie settings',
  },
  es: {
    'siteTitle': 'El Despierto',
    'siteDescription': 'Una exploración interactiva del Buda, basada en las fuentes, a través de tres tradiciones: Śrāvakayāna, Mahāyāna y Vajrayāna.',
    'ogImageAlt': 'Pintura del Buda, de Prasad Medakubura',
    'title.index': 'una vida interactiva del Buda',
    'title.marks': 'Las 32 marcas y 80 señales del Buda',
    'title.deeds': 'Los hechos del Buda',
    'title.teachings': 'Lo que el Buda enseñó',
    'title.tripitaka': 'El canon budista',
    'title.travels': 'Adónde viajó la enseñanza del Buda',
    'title.kayas': 'Los kāyas, cuerpos del Buda',
    'nav.index': 'El Buda',
    'nav.marks': 'Marcas y señales',
    'nav.deeds': 'Hechos',
    'nav.teachings': 'Enseñanzas',
    'nav.tripitaka': 'El canon',
    'nav.travels': 'Viajes',
    'nav.kayas': 'Kāyas',
    'menu': 'Menú',
    'yanaWheelLabel': 'Vehículo: cambiarlo transforma el contenido y el aspecto de todo el sitio',
    'langSwitch': 'Switch to English',
    'scrollHint': 'Desliza ↓',
    'goDeeper': 'Profundizar',
    'pending': 'Texto pendiente de extracción de la fuente.',
    'prev': '← Anterior',
    'next': 'Siguiente →',
    'minorMark': 'Señal menor',
    'majorTab': '32 marcas mayores',
    'minorTab': '80 señales menores',
    'deedOf': 'Hecho {n} de {total}',
    'inherited': 'fundamento heredado',
    'readInFull': 'Leer completo en modo {mode} →',
    'source': 'Fuente:',
    'framework': 'Marco:',
    'restrictedTag': '☸ Restringido: toca para leer el aviso',
    'restrictedAria': 'Contenido tántrico restringido: actívalo para leer el aviso',
    'tantraTitle': 'Una nota antes de leer',
    'tantraP1': 'Algunos pasajes de este sitio tratan temas que la tradición Vajrayāna considera secretos: el funcionamiento interno de la práctica tántrica. Tradicionalmente, este material se recibe mediante iniciación y se estudia bajo la guía de un maestro cualificado, y se entiende que leerlo conlleva compromisos.',
    'tantraP2': 'Si practicas dentro de un linaje y dudas de si este material es para ti, consulta a sus sostenedores antes de seguir leyendo. Decidir revelarlo y compartirlo es una responsabilidad que recae únicamente en ti.',
    'returnHome': 'Volver al Buda',
    'tantraDecline': 'Dejar oculto',
    'tantraAccept': 'Lo entiendo: revelar',
    'cookieTitle': 'Cookies',
    'cookieBody': 'Con tu permiso, este sitio usa Google Analytics para contar las visitas y saber qué páginas se leen. Coloca cookies en tu navegador y solo se carga si aceptas. <a href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener">Cómo usa Google estos datos</a>',
    'cookieAccept': 'Aceptar',
    'cookieDecline': 'Rechazar',
    'cookieSettings': 'Configurar cookies',
  },
};

// Languages and vehicles are directories in the address (/es/sravaka/deeds.html).
// What the address says wins over the choice saved in localStorage.
export const inPath = (options) => location.pathname.split('/').find((s) => options.includes(s));

export function getLang() {
  const l = inPath(LANGS) ?? localStorage.getItem('lang');
  return LANGS.includes(l) ? l : 'en';
}

export function t(key, vars, lang = getLang()) {
  let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
