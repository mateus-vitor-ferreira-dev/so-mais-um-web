import type { ReactNode } from 'react'

/** Gera ids locais para recortes e máscaras sem colisão entre ícones na tela. */
export type Id = (nome: string) => string

export interface Desenho {
  conteudo: (id: Id) => ReactNode
}

/**
 * Os doze desenhos aprovados para as modalidades.
 *
 * Todos usam a mesma linguagem: viewBox 24, traço de 1,6 px, pontas redondas
 * e `currentColor`. Máscaras apagam os trechos que ficariam visíveis por trás
 * de formas sobrepostas sem presumir qual é a cor do fundo.
 */
export const DESENHOS: Record<string, Desenho> = {
  society: {
    conteudo: () => <><circle cx="12" cy="12" r="9" /><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 8.2V3.2M15.6 10.8l4.9-1.5M14.2 15l2.9 4.2M9.8 15l-2.9 4.2M8.4 10.8L3.5 9.3" /></>,
  },
  'futebol-campo': {
    conteudo: () => <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M12 5v14M2.5 9.3h3v5.4h-3M21.5 9.3h-3v5.4h3" /><circle cx="12" cy="12" r="2.4" /></>,
  },
  futsal: {
    conteudo: () => <><circle cx="18.9" cy="6" r="2.4" /><path d="M3 8.2c.4 1.5 1.3 2.2 2.6 2.2 1.6 0 2.7-.9 3.2-2.7l1.7-.4 3.5 4c.9 1 2 1.4 3.3 1.7 1.9.4 2.8 1.4 2.8 3.2H2.8c-.4-2.8-.4-5.4.2-8z" /><path d="M2.4 19.2h16c1 0 1.7-.6 1.7-1.6v-1.4M12.2 9.4l-1.7 1.3M14 11.4l-1.7 1.3" /></>,
  },
  futevolei: {
    conteudo: () => <><circle cx="18.6" cy="4" r="2.1" /><circle cx="4" cy="8.4" r="2" /><path d="M6.4 10.4l5 1.2 4.7-5M11.4 11.6l4.2.7 1.6 2.2M6.4 10.4l-.3 4.1M2.5 17.6h19M2.5 21.2h19M7.3 17.6v3.6M12 17.6v3.6M16.7 17.6v3.6" /></>,
  },
  volei: {
    conteudo: () => <><circle cx="12" cy="12" r="9" />{[0, 120, 240].map((giro) => <g key={giro} transform={`rotate(${giro} 12 12)`}><path d="M12 12c-.4-3.6.9-6.7 3.9-8.1M7.9 10.9c-.3-3.1.8-5.9 3-7.8" /></g>)}</>,
  },
  'volei-areia': {
    conteudo: () => <><circle cx="12" cy="8.5" r="6" /><path d="M12 8.5c-.3-2.4.6-4.5 2.6-5.4M12 8.5c2.2.9 3.6 2.7 3.4 4.9M12 8.5c-1.9 1.5-4.2 1.8-5.9.5M2.5 18.5c1.6-1.3 3.2-1.3 4.75 0s3.2 1.3 4.75 0 3.2-1.3 4.75 0 3.2 1.3 4.75 0M7.25 21.5c1.6-1.2 3.2-1.2 4.75 0s3.2 1.2 4.75 0" /></>,
  },
  handebol: {
    conteudo: () => <><circle cx="9.5" cy="5.2" r="2.2" /><circle cx="19" cy="4.5" r="2" /><path d="M9.8 10l4.7-.3 2.7-3M9.8 10l-1 5.7M9.8 10l-4.3 1.2L4.3 14M8.8 15.7l4.2 1.7.8 3.9M8.8 15.7l-2 2.9-3.5.7" /></>,
  },
  peteca: {
    conteudo: (id) => <>
      <defs>
        <mask id={id('penas-laterais')} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white" stroke="none" /><path d="M12 15.5c-2.7-3.3-3-8.5 0-13 3 4.5 2.7 9.7 0 13zM8.3 15.5h7.4v2.3a3.7 3.7 0 0 1-7.4 0z" fill="black" stroke="black" strokeWidth="3.2" /></mask>
        <mask id={id('pena-central')} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white" stroke="none" /><path d="M8.3 15.5h7.4v2.3a3.7 3.7 0 0 1-7.4 0z" fill="black" stroke="black" strokeWidth="3.2" /></mask>
      </defs>
      <g mask={`url(#${id('penas-laterais')})`}><path d="M9.2 15.5C6.3 12.9 4.6 9 5.2 4.5c2.3 1 3.9 2.7 4.7 5.2M14.8 15.5c2.9-2.6 4.6-6.5 4-11-2.3 1-3.9 2.7-4.7 5.2" /></g>
      <path mask={`url(#${id('pena-central')})`} d="M12 15.5c-2.7-3.3-3-8.5 0-13 3 4.5 2.7 9.7 0 13z" />
      <path d="M8.3 15.5h7.4v2.3a3.7 3.7 0 0 1-7.4 0z" />
    </>,
  },
  'beach-tennis': {
    conteudo: (id) => <>
      <defs><mask id={id('cabo')} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white" stroke="none" /><path transform="rotate(40 12 12) translate(0 -1)" d="M12 2a6.5 6.5 0 0 1 6.5 6.5c0 3.2-2 5.5-4.5 7h-4c-2.5-1.5-4.5-3.8-4.5-7A6.5 6.5 0 0 1 12 2z" fill="black" stroke="black" strokeWidth="3.2" /></mask></defs>
      <g transform="rotate(40 12 12) translate(0 -1)"><rect mask={`url(#${id('cabo')})`} x="10.5" y="15.5" width="3" height="7" rx="1.3" /><path d="M12 2a6.5 6.5 0 0 1 6.5 6.5c0 3.2-2 5.5-4.5 7h-4c-2.5-1.5-4.5-3.8-4.5-7A6.5 6.5 0 0 1 12 2z" /><path strokeWidth="1.9" d="M12 5.7v0M9.3 8.5v0M12 8.5v0M14.7 8.5v0M12 11.3v0" /></g>
      <circle cx="19.3" cy="19.3" r="2" />
    </>,
  },
  basquete: {
    conteudo: () => <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3v18M5.7 5.6c3.5 3.5 3.5 9.3 0 12.8M18.3 5.6c-3.5 3.5-3.5 9.3 0 12.8" /></>,
  },
  tenis: {
    conteudo: () => <><circle cx="12" cy="12" r="9" /><path d="M3.1 10.7c5.3 0 10.2 4.9 10.2 10.2M10.7 3.1c0 5.3 4.9 10.2 10.2 10.2" /></>,
  },
  poker: {
    conteudo: (id) => <>
      <defs><mask id={id('carta-tras')} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white" stroke="none" /><rect x="10" y="6" width="10" height="14" rx="2" transform="rotate(8 15 13)" fill="black" stroke="black" strokeWidth="3.2" /></mask></defs>
      <rect mask={`url(#${id('carta-tras')})`} x="4" y="4" width="10" height="14" rx="2" transform="rotate(-12 9 11)" />
      <rect x="10" y="6" width="10" height="14" rx="2" transform="rotate(8 15 13)" />
      <path transform="rotate(8 15 13)" d="M15 15.8l-2.5-2.6a1.6 1.6 0 0 1 2.5-2 1.6 1.6 0 0 1 2.5 2z" />
    </>,
  },
}

/** Modalidade ainda desconhecida: bola neutra em traço, sem sumir da lista. */
export const GENERICO: Desenho = {
  conteudo: () => <><circle cx="12" cy="12" r="9" /><path d="M8.8 8.7a3.4 3.4 0 0 1 6.4 1.6c0 2.4-3.2 2.7-3.2 4.8M12 18.2v0" /></>,
}
