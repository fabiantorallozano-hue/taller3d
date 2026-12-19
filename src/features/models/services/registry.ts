import type {ModelId,ModelConfig,ModelUI,Printer,Parameter,ParamKey} from '../types';
export const FONTS:string[] = [
  "Bagel Fat One",
  "Pacifico",
  "Lobster",
  "Bangers",
  "Permanent Marker",
  "Orbitron",
  "Righteous",
  "Bebas Neue",
  "Dancing Script",
  "Fredoka",
  "Press Start 2P",
  "Rubik"
];
export const NOMBRES:Record<ModelId,string> = {
  maria: "Llavero Bubble",
  standmando: "Soporte modular para mandos",
  "qrcode": "Código QR personalizable",
  "vicky": "Llavero con nombre en relieve",
  "bolalazo": "Bola de Navidad con lazo y arbolito",
  "disco": "Adorno de Navidad",
  "copo": "Copo de nieve",
  "bola": "Bola de Navidad calada con nombre",
  "matricula": "Matrícula española personalizable"
};
// Stable, unique download titles (at most two words); catalogue labels remain unchanged.
export const DOWNLOAD_TITLES:Record<ModelId,string> = {
  maria: "Llavero Bubble",
  standmando: "Soporte mando",
  qrcode: "Código QR",
  vicky: "Llavero relieve",
  bolalazo: "Bola lazo",
  disco: "Adorno navideño",
  copo: "Copo nieve",
  bola: "Bola calada",
  matricula: "Matrícula española"
};
export const DESC:Record<ModelId,string> = {
  maria: "Llavero personalizable con letras abombadas en relieve, base de silueta y anilla integrada. Elige nombre, tamaño, tipografía y colores.",
  standmando: "Soporte para mandos con figura intercambiable. Elige un diseño de videojuegos o series y personaliza sus colores.",
  "qrcode": "Placa con código QR en relieve para enlaces y textos. Ajusta las medidas y los colores para imprimirla en 3D.",
  "vicky": "Nombre en relieve sobre una base que sigue su silueta, con anilla lateral. Personaliza el texto, la letra, el tamaño y los dos colores.",
  "bolalazo": "Bola con marco calado: lazo, copo de nieve y arbolito, y una banda central con tu nombre en relieve.",
  "bola": "Bola redonda calada con tu nombre en relieve, decoraciones recortadas (copos, estrellas o árboles) y un lazo opcional.",
  "disco": "Bola plana con tu nombre en relieve y anilla para colgarla del árbol. Un adorno para cada persona.",
  "copo": "Copo de nieve de seis puntas con el nombre en el centro y anilla. Se imprime plano.",
  "matricula": "Llavero con formato de matrícula española, banda azul, estrellas, letra del país y anilla integrada. Personaliza la numeración, colores, tamaño y grosor."
};
export const TAGS:Record<ModelId,string[]> = {
  maria: ["Llaveros","Nombre","Relieve","Bubble","Multicolor"],
  standmando: ["Utilidades","Gaming","Mandos","Multicolor"],
  "qrcode": ["Utilidades","QR","Multicolor","Relieve"],
  "vicky": [
    "Llaveros",
    "Nombre",
    "Relieve"
  ],
  "bolalazo": [
    "Navidad",
    "Nombre",
    "Adorno"
  ],
  "bola": [
    "Navidad",
    "Nombre",
    "Adorno"
  ],
  "disco": [
    "Navidad",
    "Nombre",
    "Adorno"
  ],
  "copo": [
    "Navidad",
    "Nombre",
    "Adorno"
  ],
  "matricula": [
    "Llaveros",
    "Coche",
    "Matrícula"
  ]
};
export const ALL:ModelId[] = [
  "disco",
  "copo",
  "bola",
  "bolalazo",
  "matricula",
  "vicky",
  "qrcode",
  "standmando",
  "maria"
];
export const KT:ModelId[] = [
  "maria",
  "bola",
  "bolalazo",
  "matricula",
  "vicky",
  "qrcode",
  "standmando"
];
export const DEF:Record<ModelId,Partial<ModelConfig>> = {
  maria: {t:"Vicky",font:"Bagel Fat One",rel:3.2,cl:"#ffffff",cb:"#e241f9",base:2.7,esc:100,borde:3.5,agj:4.5,lado:false,versionMaria:3},
  standmando: {t:"Spider-Man",figure:"spiderman",figureScale:100,rel:2,cl:"#d72638",cb:"#25272c"},
  "qrcode": {"t":"https://makerworld.com/en","font":"Arial","rel":0.8,"cl":"#000000","cb":"#ffffff","base":1.6,"qrSize":62,"qrCorrection":"M"},
  "vicky": {
    "t": "Vicky",
    "font": "Original 3MF",
    "rel": 1.2,
    "cl": "#ffffff",
    "cb": "#1f2a44",
    "base": 3,
    "esc": 100,
    "borde": 3,
    "agj": 4.5,
    "lado": false
  },
  "bolalazo": {
    "t": "Vicky",
    "font": "Lobster",
    "rel": 1,
    "cl": "#d61f1f",
    "cb": "#ffffff"
  },
  "bola": {
    "t": "Vicky",
    "font": "Pacifico",
    "rel": 2,
    "cl": "#c62828",
    "cb": "#ffffff",
    "cx": "#2e7d32"
  },
  "disco": {
    "t": "Vicky",
    "font": "Pacifico",
    "rel": 2,
    "cl": "#f6e27a",
    "cb": "#b3261e"
  },
  "copo": {
    "t": "Vicky",
    "font": "Pacifico",
    "rel": 2,
    "cl": "#0b3d66",
    "cb": "#cfeaf7"
  },
  "matricula": {
    "t": "1234 BCD",
    "font": "Original 3MF",
    "rel": 0.8,
    "cl": "#1b1b1f",
    "cb": "#f5f5f2",
    "cx": "#1f4fa8",
    "ce": "#ffcc00",
    "base": 2.4,
    "esc": 100,
    "banda": true,
    "pais": "E",
    "versionMatricula": 2
  }
};
export const IMPS:Printer[] = [
  [
    "Mi impresora",
    330,
    320,
    325
  ],
  [
    "Bambu Lab A1 mini",
    180,
    180,
    180
  ],
  [
    "Bambu Lab A1 / P1S / X1C",
    256,
    256,
    256
  ],
  [
    "Prusa MK4",
    250,
    210,
    220
  ],
  [
    "Creality K1 / Ender-3",
    220,
    220,
    250
  ]
];
export const PARAMS:Partial<Record<ModelId,Parameter[]>> = {
  maria: [
    {k:"esc",t:"Tamaño",min:75,max:160,st:5,d:100,u:"%"},
    {k:"borde",t:"Borde de la silueta",min:2,max:5,st:.25,d:3.5,u:"mm"},
    {k:"agj",t:"Diámetro del agujero",min:3,max:7,st:.5,d:4.5,u:"mm"},
    {k:"lado",t:"Anilla a la derecha",c:1,d:false},
    {k:"base",t:"Grosor de la base",min:1.5,max:5,st:.1,d:2.7,u:"mm"}
  ],
  "qrcode": [{"k":"qrSize","t":"Tamaño de la placa","min":40,"max":150,"st":1,"d":62,"u":"mm"},{"k":"base","t":"Grosor de la base","min":1,"max":6,"st":0.2,"d":1.6,"u":"mm"}],
  "vicky": [
    {
      "k": "esc",
      "t": "Tamaño",
      "min": 75,
      "max": 160,
      "st": 5,
      "d": 100,
      "u": "%"
    },
    {
      "k": "borde",
      "t": "Borde de la silueta",
      "min": 2,
      "max": 5,
      "st": 0.25,
      "d": 3,
      "u": "mm"
    },
    {
      "k": "agj",
      "t": "Diámetro del agujero",
      "min": 3,
      "max": 7,
      "st": 0.5,
      "d": 4.5,
      "u": "mm"
    },
    {
      "k": "lado",
      "t": "Anilla a la derecha",
      "c": 1,
      "d": false
    },
    {
      "k": "base",
      "t": "Grosor de la base",
      "min": 1.5,
      "max": 5,
      "st": 0.1,
      "d": 3,
      "u": "mm"
    }
  ],
  "bolalazo": [
    {
      "k": "esc",
      "t": "Tamaño",
      "min": 70,
      "max": 130,
      "st": 5,
      "d": 100,
      "u": "%"
    },
    {
      "k": "base",
      "t": "Grosor del marco",
      "min": 1.5,
      "max": 4,
      "st": 0.1,
      "d": 2.3,
      "u": "mm"
    }
  ],
  "bola": [
    {
      "k": "dec",
      "t": "Decoración recortada",
      "sel": [
        [
          "copos",
          "Copos de nieve"
        ],
        [
          "estrellas",
          "Estrellas"
        ],
        [
          "arboles",
          "Árboles"
        ]
      ],
      "d": "copos"
    },
    {
      "k": "ndec",
      "t": "Decoraciones por zona",
      "min": 0,
      "max": 5,
      "st": 1,
      "d": 3,
      "u": ""
    },
    {
      "k": "tdec",
      "t": "Tamaño de las decoraciones",
      "min": 6,
      "max": 12,
      "st": 0.5,
      "d": 9,
      "u": "mm"
    },
    {
      "k": "lazo",
      "t": "Lazo en la parte superior",
      "c": 1,
      "d": true
    },
    {
      "k": "base",
      "t": "Grosor de la bola",
      "min": 1.5,
      "max": 5,
      "st": 0.5,
      "d": 3,
      "u": "mm"
    }
  ],
  "matricula": [
    {
      "k": "esc",
      "t": "Tamaño de la matrícula",
      "min": 80,
      "max": 160,
      "st": 5,
      "d": 100,
      "u": "%"
    },
    {
      "k": "banda",
      "t": "Banda europea (12 estrellas)",
      "c": 1,
      "d": true
    },
    {
      "k": "pais",
      "t": "Código del país (E, P, F, D...)",
      "txt": 1,
      "d": "E"
    },
    {
      "k": "base",
      "t": "Grosor de la placa",
      "min": 1.5,
      "max": 5,
      "st": 0.1,
      "d": 2.4,
      "u": "mm"
    }
  ]
};
export const UI:Record<ModelId,ModelUI> = {
  maria: {nom:1,font:1,rel:1,nomT:"Nombres (uno por línea)",ph:"Vicky",cl:"Letras",cb:"Base"},
  standmando: {cl:"Figura",cb:"Soporte"},
  "qrcode": {"cl":"Código QR","cb":"Base"},
  "vicky": {
    "nom": 1,
    "font": 1,
    "rel": 1,
    "nomT": "Nombres (uno por línea)",
    "ph": "Vicky",
    "cl": "Letras",
    "cb": "Base"
  },
  "disco": {
    "nom": 1,
    "font": 1,
    "gr": 1,
    "rel": 1,
    "n75": 1,
    "cl": "Letras",
    "cb": "Pieza"
  },
  "copo": {
    "nom": 1,
    "font": 1,
    "gr": 1,
    "rel": 1,
    "n75": 1,
    "cl": "Letras",
    "cb": "Pieza"
  },
  "bola": {
    "nom": 1,
    "font": 1,
    "rel": 1,
    "cl": "Nombre",
    "cb": "Bola",
    "cx": "Lazo"
  },
  "bolalazo": {
    "nom": 1,
    "font": 1,
    "rel": 1,
    "cl": "Nombre",
    "cb": "Marco"
  },
  "matricula": {
    "nom": 1,
    "font": 1,
    "rel": 1,
    "nomT": "Matrículas (una por línea)",
    "ph": "1234 BCD",
    "cl": "Texto",
    "cb": "Placa",
    "cx": "Banda"
  }
};
export function pv(o:ModelConfig,k:ParamKey){return o[k]??PARAMS[o.tipo??o.forma]?.find(p=>p.k===k)?.d;}
