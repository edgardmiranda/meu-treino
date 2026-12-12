/* Bonequinho animado: esqueleto 2D com cinemática inversa (IK) de dois segmentos.
   Cada padrão de movimento define poses-chave (posição do quadril, ângulo do tronco,
   alvos das mãos e dos pés) e os acessórios (banco, cabo, máquina). */
const ANIM = (() => {
  const L = { ua: 24, fa: 22, th: 36, sh: 34, tr: 46, nk: 5, hd: 8, ft: 11, hn: 7 };
  const R = Math.PI / 180;
  const dir = a => [Math.cos(a * R), Math.sin(a * R)];
  const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
  const len = v => Math.hypot(v[0], v[1]);
  const unit = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };

  function ik(a, t, l1, l2, pref) {
    const v = sub(t, a), d = len(v) || 0.001;
    const dc = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, d));
    const ang = Math.atan2(v[1], v[0]);
    const c = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
    const A = Math.acos(Math.max(-1, Math.min(1, c)));
    const j1 = [a[0] + l1 * Math.cos(ang + A), a[1] + l1 * Math.sin(ang + A)];
    const j2 = [a[0] + l1 * Math.cos(ang - A), a[1] + l1 * Math.sin(ang - A)];
    const m = [(a[0] + t[0]) / 2, (a[1] + t[1]) / 2];
    const j = dot(sub(j1, m), pref) >= dot(sub(j2, m), pref) ? j1 : j2;
    return [j, [a[0] + Math.cos(ang) * dc, a[1] + Math.sin(ang) * dc]];
  }
  function limb(root, joint, target, l1, l2, pref) {
    if (joint) { const e = add(joint, unit(sub(target, joint)), l2); return [joint, e]; }
    return ik(root, target, l1, l2, pref);
  }

  /* ---------- padrões ---------- */
  const F = 150;
  const ST = { h: [96, 80], t: -90, fn: [100, 150] };
  const FS = { h: [100, 80], t: -90, fn: [112, 150] };
  const floor = { t: 'line', p: [-20, F + 1, 220, F + 1], w: 2, c: 'line' };
  const bench = (x1, y, x2) => ({ t: 'bench', p: [x1, y, x2, y], fy: F });
  const S = (o) => Object.assign({ v: 'S', hold: 'hands' }, o);
  const Fv = (o) => Object.assign({ v: 'F', hold: 'hands' }, o);
  const barBack = { hb: 1 };

  const P = {
    'agacha': S({ k: [{ ...ST, fn: [102, 150], hb: 1 }, { h: [76, 118], t: -58, fn: [102, 150], hb: 1 }], hold: 's',
      c: ['Pés na largura dos ombros, pontas levemente para fora', 'Desça levando o quadril para trás, joelhos alinhados com os pés', 'Coluna neutra; suba empurrando o chão com o pé inteiro'] }),
    'agacha-frontal': S({ k: [{ ...ST, fn: [102, 150], hr: [9, 3], e: [1, -0.1] }, { h: [80, 118], t: -70, fn: [102, 150], hr: [9, 3], e: [1, -0.1] }],
      c: ['Barra apoiada na frente dos ombros, cotovelos altos', 'Tronco mais vertical que no agachamento de costas', 'Desça controlando e suba sem deixar os cotovelos caírem'] }),
    'agacha-goblet': S({ k: [{ ...ST, fn: [102, 150], hr: [9, 16], e: [0.2, 1] }, { h: [80, 118], t: -68, fn: [102, 150], hr: [9, 16], e: [0.2, 1] }], hold: 'mid',
      c: ['Segure o peso junto ao peito', 'Desça entre as pernas mantendo o tronco ereto', 'Joelhos acompanham a direção dos pés'] }),
    'agacha-halter': S({ k: [{ ...ST, fn: [102, 150], hh: 1 }, { h: [78, 118], t: -62, fn: [102, 150], hh: 1 }],
      c: ['Halteres ao lado do corpo, braços relaxados', 'Desça com o quadril para trás e o peito aberto', 'Suba empurrando o chão'] }),
    'agacha-livre': S({ k: [{ ...ST, fn: [102, 150], hr: [44, 2] }, { h: [76, 118], t: -60, fn: [102, 150], hr: [44, 6] }], hold: 'none',
      c: ['Braços à frente para equilibrar', 'Desça até onde mantiver a coluna neutra', 'Suba empurrando o chão'] }),
    'agacha-sumo': Fv({ k: [{ ...FS, fn: [128, 150], hn: [103, 96], e: [0.2, 1] }, { ...FS, h: [100, 110], fn: [128, 150], hn: [103, 126], e: [0.2, 1] }], hold: 'mid',
      c: ['Base bem afastada, pontas dos pés para fora', 'Desça com o tronco ereto, joelhos apontando para os pés', 'Peso pendurado entre as pernas'] }),
    'hack': S({ k: [{ h: [88, 84], t: -105, fn: [106, 150], hr: [6, -2], fa: -10 }, { h: [97, 114], t: -105, fn: [106, 150], hr: [6, -2], fa: -10 }], hold: 'none',
      props: [{ t: 'line', p: [64, 26, 92, 128], w: 7, c: 'mach' }, { t: 'roller', at: 's', off: [3, -4], r: 5 }],
      c: ['Costas e ombros bem apoiados no encosto', 'Desça controlando, joelhos alinhados com os pés', 'Não tire o quadril do apoio na subida'] }),
    'leg-press': S({ k: [{ h: [70, 120], t: -150, fn: [114, 70], hn: [76, 124], k: [0, -1], fa: -140, e: [0, 1] }, { h: [70, 120], t: -150, fn: [92, 92], hn: [76, 124], k: [0, -1], fa: -140, e: [0, 1] }], hold: 'none',
      props: [{ t: 'line', p: [86, 110, 150, 46], w: 2, c: 'line' }, { t: 'line', p: [20, 101, 78, 133], w: 8, c: 'mach' }, { t: 'line', p: [76, 133, 84, F], w: 3, c: 'line' }, { t: 'line', p: [24, 104, 20, F], w: 3, c: 'line' }, { t: 'barat', at: 'an', dir: [-0.77, -0.64], len: 36, off: [3, -2], w: 5 }],
      c: ['Lombar e quadril sempre colados no banco', 'Desça até onde o quadril não descolar', 'Empurre com o pé inteiro, sem travar os joelhos no final'] }),
    'leg-press-h': S({ k: [{ h: [60, 120], t: -108, fn: [128, 116], hn: [64, 126], k: [0, -1], fa: -95 }, { h: [60, 120], t: -108, fn: [100, 110], hn: [64, 126], k: [0, -1], fa: -95 }], hold: 'none',
      props: [{ t: 'line', p: [40, 128, 74, 128], w: 6, c: 'mach' }, { t: 'line', p: [44, 126, 32, 72], w: 7, c: 'mach' }, { t: 'barat', at: 'an', dir: [0, 1], len: 34, off: [4, -4], w: 5 }],
      c: ['Costas apoiadas no encosto', 'Empurre a plataforma sem travar os joelhos', 'Volte devagar até o joelho dobrar cerca de 90°'] }),
    'afundo': S({ k: [{ h: [96, 82], t: -90, fn: [120, 150], ff: [70, 146], fa2: 25, hh: 1 }, { h: [96, 114], t: -90, fn: [120, 150], ff: [70, 146], fa2: 25, hh: 1, k2: [0.6, 1] }],
      bar: { hb: 1, hold: 's' },
      c: ['Um pé à frente e outro atrás, tronco ereto', 'Desça na vertical até o joelho de trás quase tocar o chão', 'Suba empurrando com a perna da frente'] }),
    'bulgaro': S({ k: [{ h: [92, 84], t: -88, fn: [116, 150], ff: [56, 118], fa2: 175, hh: 1, k2: [0.3, 1] }, { h: [88, 114], t: -84, fn: [116, 150], ff: [56, 118], fa2: 175, hh: 1, k2: [0.3, 1] }],
      bar: { hb: 1, hold: 's' }, props: [bench(28, 122, 62)],
      c: ['Peito do pé de trás apoiado no banco', 'Desça na vertical sobre a perna da frente', 'Joelho da frente alinhado com o pé'] }),
    'stepup': S({ k: [{ h: [92, 98], t: -84, fn: [120, 126], ff: [84, 150], hh: 1 }, { h: [114, 64], t: -88, fn: [120, 126], ff: [110, 112], hh: 1 }],
      props: [{ t: 'rect', x: 104, y: 127, w: 46, h: 23 }],
      c: ['Pé inteiro apoiado no banco ou caixa', 'Suba empurrando com a perna de cima, sem impulso da de baixo', 'Desça devagar'] }),
    'terra': S({ k: [{ h: [78, 112], t: -30, fn: [100, 150], hn: [110, 142], e: [0, 1] }, { ...ST, hn: [99, 80] }],
      c: ['Barra perto da canela, coluna neutra', 'Empurre o chão e estenda quadril e joelhos juntos', 'Barra sobe rente ao corpo'] }),
    'stiff': S({ k: [{ ...ST, hn: [100, 82] }, { h: [80, 86], t: -14, fn: [100, 150], hh: 1 }],
      c: ['Joelhos levemente flexionados e fixos', 'Leve o quadril para trás com a coluna neutra', 'Desça até sentir alongar atrás da coxa e volte'] }),
    'stiff-unil': S({ k: [{ ...ST, hn: [100, 82], ff: [96, 150] }, { h: [82, 86], t: -10, fn: [100, 150], ff: [16, 78], k2: [0, 1], hh: 1 }],
      c: ['Apoio em uma perna, joelho levemente flexionado', 'A perna de trás sobe alinhada com o tronco', 'Quadril nivelado, sem girar'] }),
    'bomdia': S({ k: [{ ...ST, hb: 1 }, { h: [80, 86], t: -12, fn: [100, 150], hb: 1 }], hold: 's',
      c: ['Barra apoiada nas costas', 'Incline o tronco levando o quadril para trás', 'Joelhos levemente flexionados, coluna neutra'] }),
    'pullthrough': S({ k: [{ h: [80, 86], t: -18, fn: [104, 150], hn: [90, 126], e: [0, 1] }, { ...ST, fn: [104, 150], hn: [102, 84] }], cable: [10, 146],
      c: ['De costas para a polia, corda entre as pernas', 'Leve o quadril para trás e estenda contraindo os glúteos', 'Braços apenas seguram a corda'] }),
    'swing': S({ k: [{ h: [80, 88], t: -26, fn: [104, 150], hn: [94, 120] }, { ...ST, fn: [102, 150], hr: [44, 2] }], hold: 'mid',
      c: ['Movimento de quadril, não de agachamento', 'Estenda o quadril com força e deixe o peso subir até o peito', 'Braços relaxados'] }),
    'pelvica': S({ k: [{ h: [70, 139], t: -150, fn: [106, 150], hn: [72, 132], k: [0.2, -1], e: [0, 1], hd: -25 }, { h: [76, 116], t: 180, fn: [106, 150], hn: [78, 110], k: [0.2, -1], e: [0, 1], hd: -50 }],
      props: [bench(0, 120, 38)],
      c: ['Parte de cima das costas apoiada no banco', 'Suba o quadril até alinhar com o tronco', 'Queixo levemente recolhido, contraia os glúteos no topo'] }),
    'ponte': S({ k: [{ h: [88, 146], t: 180, fn: [112, 150], hn: [86, 140], k: [0.2, -1] }, { h: [84, 128], t: 160, fn: [112, 150], hn: [82, 122], k: [0.2, -1] }],
      c: ['Deitado, pés apoiados perto do quadril', 'Suba o quadril contraindo os glúteos', 'Desça devagar'] }),
    'extensora': S({ k: [{ h: [66, 104], t: -96, fn: [100, 142], hn: [72, 112], k: [1, -0.6], fa: 70 }, { h: [66, 104], t: -96, fn: [134, 106], hn: [72, 112], k: [1, -0.6], fa: -10 }], hold: 'none',
      props: [bench(44, 110, 96), { t: 'line', p: [46, 110, 40, 58], w: 7, c: 'mach' }, { t: 'roller', at: 'an', seg: 1, side: 1, d: 6, r: 5 }],
      c: ['Joelho alinhado com o eixo da máquina', 'Estenda a perna sem tirar o quadril do banco', 'Desça controlando, sem soltar o peso'] }),
    'flexora-deit': S({ k: [{ h: [96, 104], t: 180, fn: [164, 106], hn: [34, 114], k: [0, 1], fa: 90, e: [0, 1], hd: 10 }, { h: [96, 104], t: 180, fn: [126, 70], hn: [34, 114], k: [0, 1], fa: 0, e: [0, 1], hd: 10 }], hold: 'none',
      props: [bench(26, 110, 142), { t: 'roller', at: 'an', seg: 1, side: 1, d: 6, r: 5 }],
      c: ['Quadril colado no banco', 'Flexione os joelhos levando o rolo em direção ao glúteo', 'Volte devagar, sem trancos'] }),
    'flexora-sent': S({ k: [{ h: [66, 104], t: -96, fn: [134, 106], hn: [72, 112], fa: -10 }, { h: [66, 104], t: -96, fn: [100, 142], hn: [72, 112], k: [1, -0.6], fa: 60 }], hold: 'none',
      props: [bench(44, 110, 96), { t: 'line', p: [46, 110, 40, 58], w: 7, c: 'mach' }, { t: 'line', p: [78, 93, 100, 93], w: 6, c: 'mach' }, { t: 'roller', at: 'an', seg: 1, side: -1, d: 6, r: 5 }],
      c: ['Coxa presa pelo apoio, joelho alinhado com o eixo', 'Puxe o rolo para baixo e para trás', 'Volte controlando'] }),
    'flexora-pe': S({ k: [{ h: [96, 80], t: -82, fn: [98, 150], ff: [96, 150], hn: [118, 60] }, { h: [96, 80], t: -82, fn: [74, 106], ff: [96, 150], hn: [118, 60], k: [1, 0.4], fa: 150 }], hold: 'none',
      props: [{ t: 'line', p: [126, 36, 126, F], w: 4, c: 'mach' }, { t: 'roller', at: 'an', seg: 1, side: -1, d: 6, r: 5 }],
      c: ['Tronco apoiado e quadril parado', 'Flexione o joelho trazendo o calcanhar para o glúteo', 'Desça devagar'] }),
    'pant-pe': S({ k: [{ h: [97, 80], t: -90, fn: [100, 147], fa: 0, hh: 1 }, { h: [97, 72], t: -90, fn: [101.5, 140], fa: 40, hh: 1 }],
      props: [{ t: 'rect', x: 92, y: 147, w: 26, h: 4 }, { t: 'roller', at: 's', off: [0, -5], r: 5, eq: ['Máquina'] }],
      c: ['Pontas dos pés no degrau, calcanhares livres', 'Suba o máximo na ponta dos pés', 'Desça alongando a panturrilha, sem quicar'] }),
    'pant-sent': S({ k: [{ h: [60, 108], t: -90, fn: [100, 150], fa: 0, hn: [88, 100] }, { h: [60, 108], t: -90, fn: [101, 143], fa: 40, hn: [88, 100] }], hold: 'none',
      props: [bench(38, 114, 80), { t: 'roller', at: 'kn', off: [-2, -7], r: 5 }],
      c: ['Joelhos a 90°, apoio sobre as coxas', 'Suba os calcanhares o máximo possível', 'Desça devagar, alongando'] }),
    'pant-leg': S({ k: [{ h: [70, 120], t: -150, fn: [114, 70], hn: [76, 124], k: [0, -1], fa: -150, e: [0, 1] }, { h: [70, 120], t: -150, fn: [114, 70], hn: [76, 124], k: [0, -1], fa: -105, e: [0, 1] }], hold: 'none',
      props: [{ t: 'line', p: [86, 110, 150, 46], w: 2, c: 'line' }, { t: 'line', p: [20, 101, 78, 133], w: 8, c: 'mach' }, { t: 'line', p: [76, 133, 84, F], w: 3, c: 'line' }, { t: 'barat', at: 'tn', dir: [-0.77, -0.64], len: 34, off: [2, -2], w: 5 }],
      c: ['Só a ponta dos pés na plataforma', 'Joelhos estendidos e fixos, mova apenas o tornozelo', 'Amplitude completa, sem quicar'] }),
    'coice-cabo': S({ k: [{ h: [96, 82], t: -68, ff: [96, 150], fn: [100, 146], hn: [128, 66] }, { h: [96, 82], t: -68, ff: [96, 150], fn: [48, 118], k: [0, 1], hn: [128, 66] }], hold: 'none',
      props: [{ t: 'line', p: [136, 30, 136, F], w: 4, c: 'mach' }, { t: 'cable', from: [150, 148], to: 'an' }],
      c: ['Tronco levemente inclinado, apoiado na máquina', 'Leve a perna para trás contraindo o glúteo', 'Sem arquear a lombar'] }),
    'coice-4ap': S({ k: [{ h: [70, 106], t: 0, hn: [118, 150], fn: [38, 148], ff: [38, 148], k: [0.2, 1], k2: [0.2, 1], fa: 180, fa2: 180, e: [-1, 0], hd: 10 }, { h: [70, 106], t: 0, hn: [118, 150], fn: [10, 84], ff: [38, 148], k: [0, 1], k2: [0.2, 1], fa: 180, fa2: 180, e: [-1, 0], hd: 10 }], hold: 'ankle',
      c: ['Quatro apoios: mãos sob os ombros, joelhos sob o quadril', 'Eleve a perna para trás contraindo o glúteo', 'Abdômen firme, sem arquear a lombar'] }),
    'hiperext': S({ k: [{ h: [96, 84], t: 72, fn: [48, 140], ff: [48, 140], hc: 1, k: [1, -0.5], fa: -40 }, { h: [96, 84], t: -44, fn: [48, 140], ff: [48, 140], hc: 1, k: [1, -0.5], fa: -40 }], hold: 'none',
      props: [{ t: 'line', p: [36, 148, 56, 132], w: 4, c: 'mach' }, { t: 'line', p: [92, 104, 70, F], w: 3, c: 'line' }, { t: 'line', p: [103, 87, 90, 102], w: 7, c: 'mach' }],
      c: ['Quadril na borda do apoio', 'Suba até alinhar o tronco com as pernas, sem hiperestender', 'Desça devagar'] }),
    'supino': S({ k: [{ h: [90, 110], t: 180, fn: [116, 150], hn: [52, 90], k: [0.2, -1], e: [0, 1] }, { h: [90, 110], t: 180, fn: [116, 150], hn: [47, 66], k: [0.2, -1], e: [0, 1] }],
      props: [bench(14, 116, 104)],
      c: ['Escápulas retraídas e apoiadas no banco, pés firmes no chão', 'Desça o peso até a linha do peito', 'Empurre para cima sem tirar o quadril do banco'] }),
    'supino-incl': S({ k: [{ h: [96, 114], t: -142, fn: [124, 150], hn: [70, 74], e: [-0.3, 1], k: [0.3, -1] }, { h: [96, 114], t: -142, fn: [124, 150], hn: [62, 42], e: [-0.3, 1], k: [0.3, -1] }],
      props: [{ t: 'line', p: [98, 124, 47, 85], w: 7, c: 'mach' }, { t: 'line', p: [92, 122, 120, 122], w: 6, c: 'mach' }, { t: 'line', p: [104, 124, 104, F], w: 3, c: 'line' }, { t: 'line', p: [60, 96, 58, F], w: 3, c: 'line' }],
      c: ['Banco inclinado entre 30° e 45°', 'Desça o peso até a parte alta do peito', 'Empurre para cima mantendo as escápulas apoiadas'] }),
    'supino-decl': S({ k: [{ h: [96, 102], t: 166, fn: [126, 112], ff: [126, 112], k: [0, -1], k2: [0, -1], hn: [56, 96], e: [0, 1] }, { h: [96, 102], t: 166, fn: [126, 112], ff: [126, 112], k: [0, -1], k2: [0, -1], hn: [52, 68], e: [0, 1] }],
      props: [{ t: 'line', p: [104, 107, 40, 123], w: 7, c: 'mach' }, { t: 'circle', x: 128, y: 104, r: 5 }, { t: 'line', p: [100, 110, 108, F], w: 3, c: 'line' }, { t: 'line', p: [50, 122, 46, F], w: 3, c: 'line' }],
      c: ['Pernas presas no apoio', 'Desça o peso até a parte baixa do peito', 'Empurre para cima com controle'] }),
    'supino-maq': S({ k: [{ h: [64, 106], t: -96, fn: [100, 150], hn: [78, 64], e: [-1, 0.3] }, { h: [64, 106], t: -96, fn: [100, 150], hn: [108, 62], e: [-1, 0.3] }], hold: 'none',
      props: [{ t: 'line', p: [52, 112, 46, 50], w: 7, c: 'mach' }, bench(48, 112, 84), { t: 'lever', from: [98, 14], to: 'hn' }],
      c: ['Pegadas na altura do meio do peito', 'Empurre à frente sem tirar as costas do encosto', 'Volte devagar até sentir alongar o peito'] }),
    'press-cabo': S({ k: [{ h: [96, 82], t: -86, fn: [118, 150], ff: [76, 150], hn: [110, 40], e: [-1, 0.3] }, { h: [96, 82], t: -86, fn: [118, 150], ff: [76, 150], hn: [142, 38], e: [-1, 0.3] }], cable: [12, 42], landmine: [20, 150],
      c: ['Base firme, um pé à frente', 'Empurre à frente na altura do peito', 'Volte controlando, sem deixar o ombro subir'] }),
    'flexao': S({ k: [{ h: [84, 121], t: -21, fn: [22, 146], ff: [22, 146], fa: 70, fa2: 70, hn: [128, 150], e: [-1, -0.4] }, { h: [89, 140], t: -5, fn: [22, 146], ff: [22, 146], fa: 70, fa2: 70, hn: [128, 150], e: [-1, -0.4] }], hold: 'none',
      c: ['Mãos um pouco mais abertas que os ombros', 'Corpo alinhado da cabeça aos pés, abdômen firme', 'Desça o peito até perto do chão e empurre'] }),
    'paralelas': S({ k: [{ h: [90, 82], t: -80, fn: [76, 128], ff: [72, 126], k: [0.6, 1], k2: [0.6, 1], hn: [100, 84], e: [-1, 0], fa: 40, fa2: 40 }, { h: [78, 106], t: -70, fn: [62, 146], ff: [58, 144], k: [0.6, 1], k2: [0.6, 1], hn: [100, 84], e: [-1, 0], fa: 40, fa2: 40 }], hold: 'none',
      props: [{ t: 'line', p: [86, 86, 116, 86], w: 4, c: 'mach' }, { t: 'line', p: [112, 86, 112, F], w: 3, c: 'line' }],
      c: ['Braços estendidos sem travar os cotovelos', 'Desça até o braço ficar paralelo ao chão', 'Tronco inclinado à frente foca o peito; mais reto, o tríceps'] }),
    'pullover': S({ k: [{ h: [90, 110], t: 180, fn: [116, 150], hn: [6, 118], e: [0, -1], k: [0.2, -1] }, { h: [90, 110], t: 180, fn: [116, 150], hn: [46, 66], e: [0, -1], k: [0.2, -1] }], hold: 'mid',
      props: [bench(14, 116, 104)],
      c: ['Cotovelos levemente flexionados e fixos', 'Leve o peso para trás da cabeça até alongar', 'Volte até a linha do peito'] }),
    'crucifixo': Fv({ k: [{ h: [100, 88], t: -90, fn: [112, 150], hn: [156, 46], e: [1, 0.4] }, { h: [100, 88], t: -90, fn: [112, 150], hn: [106, 42], as: 0.6, e: [1, 0.4] }], cable: [-6, 60],
      props: [{ t: 'rect', x: 88, y: 12, w: 24, h: 96 }], view: 'de cima',
      c: ['Deitado no banco, cotovelos levemente flexionados', 'Abra os braços em arco até alongar o peito', 'Feche como se abraçasse um barril'] }),
    'crossover': Fv({ k: [{ ...FS, hn: [158, 22], e: [0.2, 1] }, { ...FS, hn: [106, 76], as: 0.75, e: [0.2, 1] }], cable: [198, -10],
      c: ['Um passo à frente, tronco levemente inclinado', 'Traga as mãos em arco até se encontrarem à frente', 'Cotovelos levemente flexionados e fixos'] }),
    'crossover-baixo': Fv({ k: [{ ...FS, hn: [154, 92], e: [0.2, 1] }, { ...FS, hn: [106, 30], as: 0.7, e: [0.2, 1] }], cable: [198, 148],
      c: ['Polias embaixo, palmas para cima', 'Suba as mãos em arco até a altura do queixo', 'Foco na parte alta do peito'] }),
    'peckdeck': Fv({ k: [{ h: [100, 96], t: -90, fn: [114, 150], ts: 0.3, hn: [154, 48], e: [0.2, 1] }, { h: [100, 96], t: -90, fn: [114, 150], ts: 0.3, hn: [108, 44], as: 0.55, e: [1, 0.4] }], hold: 'none',
      props: [{ t: 'rect', x: 86, y: 28, w: 28, h: 68 }, { t: 'rect', x: 82, y: 96, w: 36, h: 8 }, { t: 'roller', at: 'hn', off: [0, 0], r: 4, mirror: 1 }],
      c: ['Costas apoiadas, pegadas na altura do peito', 'Feche os braços à frente contraindo o peito', 'Abra devagar até sentir alongar'] }),
    'remada-curv': S({ k: [{ h: [80, 84], t: -20, fn: [100, 150], hh: 1, e: [-0.5, -1] }, { h: [80, 84], t: -20, fn: [100, 150], hn: [98, 86], e: [-0.5, -1] }],
      c: ['Tronco inclinado, coluna neutra, joelhos levemente flexionados', 'Puxe o peso em direção ao umbigo', 'Aproxime as escápulas no final'] }),
    'remada-unil': S({ k: [{ h: [72, 76], t: -8, fn: [86, 144], ff: [40, 110], k2: [0, 1], fa2: 180, hn: [119, 114], hf: [124, 112], e: [-0.5, -1] }, { h: [72, 76], t: -8, fn: [86, 144], ff: [40, 110], k2: [0, 1], fa2: 180, hn: [100, 84], hf: [124, 112], e: [-0.5, -1] }],
      props: [bench(30, 114, 132)], hold: 'near',
      c: ['Joelho e mão do mesmo lado apoiados no banco', 'Puxe o halter em direção ao quadril', 'Cotovelo perto do corpo, sem girar o tronco'] }),
    'remada-baixa': S({ k: [{ h: [64, 120], t: -72, fn: [128, 128], fa: -80, hn: [142, 92], e: [0, 1], k: [0, -1] }, { h: [64, 120], t: -96, fn: [128, 128], fa: -80, hn: [82, 96], e: [-1, 0], k: [0, -1] }], cable: [182, 104],
      props: [bench(40, 126, 90), { t: 'line', p: [134, 140, 138, 104], w: 5, c: 'mach' }],
      c: ['Sente com a coluna ereta e joelhos levemente flexionados', 'Puxe até o abdômen levando os cotovelos para trás', 'Volte alongando as costas sem curvar a lombar'] }),
    'remada-apoio': S({ k: [{ h: [74, 104], t: -48, fn: [78, 150], hh: 1, e: [-0.5, -1] }, { h: [74, 104], t: -48, fn: [78, 150], hn: [98, 96], e: [-0.5, -1] }],
      props: [{ t: 'line', p: [76, 110, 117, 69], w: 7, c: 'mach' }, { t: 'line', p: [92, 98, 92, F], w: 3, c: 'line' }],
      c: ['Peito apoiado no banco inclinado', 'Puxe os pesos em direção ao quadril', 'Aproxime as escápulas sem tirar o peito do apoio'] }),
    'remada-inv': S({ k: [{ h: [84, 134], t: -10, fn: [16, 146], ff: [16, 146], fa: -60, fa2: -60, hn: [126, 80], e: [-1, 0.2] }, { h: [78, 116], t: -26, fn: [16, 146], ff: [16, 146], fa: -60, fa2: -60, hn: [126, 80], e: [-1, 0.2] }], hold: 'none',
      props: [{ t: 'line', p: [100, 80, 166, 80], w: 4, c: 'mach' }, { t: 'line', p: [160, 80, 160, F], w: 3, c: 'line' }],
      c: ['Corpo reto como uma prancha', 'Puxe o peito até a barra', 'Desça controlando'] }),
    'puxada': Fv({ k: [{ h: [100, 98], t: -90, fn: [114, 150], ts: 0.3, hn: [140, 8], e: [0.6, 1] }, { h: [100, 98], t: -90, fn: [114, 150], ts: 0.3, hn: [142, 50], e: [0.6, 1] }], cable: [100, -26], bar2: 1,
      props: [{ t: 'rect', x: 82, y: 98, w: 36, h: 8 }, { t: 'roller', at: 'kn', off: [0, -6], r: 5, mirror: 1 }],
      c: ['Coxas presas pelo apoio, tronco levemente inclinado para trás', 'Puxe a barra até a parte alta do peito', 'Leve os cotovelos para baixo e para trás'] }),
    'barra-fixa': Fv({ k: [{ h: [100, 76], t: -90, fn: [104, 118], hn: [140, -6], e: [0.6, 1], k: [0.3, 0.2] }, { h: [100, 48], t: -90, fn: [104, 90], hn: [140, -6], e: [0.6, 1], k: [0.3, 0.2] }], hold: 'none',
      props: [{ t: 'line', p: [30, -8, 170, -8], w: 4, c: 'mach' }],
      c: ['Pendure com os braços estendidos', 'Puxe até o queixo passar a barra', 'Desça controlando, sem balançar'] }),
    'hang': Fv({ k: [{ h: [100, 76], t: -90, fn: [104, 118], hn: [140, -6], e: [0.6, 1], k: [0.3, 0.2] }], iso: 1, hold: 'none',
      props: [{ t: 'line', p: [30, -8, 170, -8], w: 4, c: 'mach' }],
      c: ['Pendure com os braços estendidos', 'Ombros ativos, sem relaxar totalmente', 'Mantenha pelo tempo definido'] }),
    'puxada-neutra': S({ k: [{ h: [70, 106], t: -94, fn: [104, 150], hn: [90, -2], e: [0, 1], k: [1, -0.3] }, { h: [70, 106], t: -100, fn: [104, 150], hn: [88, 56], e: [-0.6, 1], k: [1, -0.3] }], cable: [96, -26],
      props: [bench(52, 110, 86), { t: 'roller', at: 'kn', off: [0, -6], r: 5 }],
      c: ['Tronco levemente inclinado para trás', 'Puxe o triângulo até a parte alta do peito', 'Cotovelos para baixo, perto do corpo'] }),
    'pulldown-reto': S({ k: [{ h: [96, 84], t: -76, fn: [104, 150], hn: [150, 6], e: [0, 1] }, { h: [96, 84], t: -76, fn: [104, 150], hn: [116, 90], e: [0, 1] }], cable: [176, -22],
      c: ['Braços estendidos, cotovelos levemente flexionados', 'Leve a barra em arco até as coxas', 'Volte devagar até alongar as costas'] }),
    'desenv': Fv({ k: [{ ...FS, hn: [134, 24], e: [0.6, 1] }, { ...FS, hn: [122, -14], e: [0.6, 1] }], bar2: 1,
      c: ['Costas apoiadas se estiver sentado', 'Empurre o peso acima da cabeça', 'Desça até a altura das orelhas'] }),
    'elev-lat': Fv({ k: [{ ...FS, hn: [117, 80], e: [0.4, 1] }, { ...FS, hn: [156, 40], e: [0, 1] }],
      c: ['Cotovelos levemente flexionados', 'Suba os braços pelas laterais até a linha dos ombros', 'Desça devagar, sem balançar o tronco'] }),
    'elev-front': S({ k: [{ ...ST, hh: 1 }, { ...ST, hn: [142, 34], e: [0, 1] }], bar2: 1,
      c: ['Braços quase estendidos', 'Suba o peso à frente até a altura dos ombros', 'Desça controlando'] }),
    'crucif-inv': Fv({ k: [{ ...FS, h: [100, 88], tl: 26, hn: [106, 108], e: [0.6, 0.6] }, { ...FS, h: [100, 88], tl: 26, hn: [150, 70], e: [0.6, 0.6] }], view: 'tronco inclinado',
      c: ['Tronco inclinado à frente ou peito no apoio', 'Abra os braços pelas laterais', 'Aproxime as escápulas no final'] }),
    'facepull': S({ k: [{ h: [96, 82], t: -88, fn: [110, 150], ff: [84, 150], hn: [140, 34], e: [0, 1] }, { h: [96, 82], t: -88, fn: [110, 150], ff: [84, 150], hn: [104, 24], e: [-1, -0.4] }], cable: [182, 30],
      c: ['Polia na altura do rosto, pegada na corda', 'Puxe em direção ao rosto abrindo as mãos', 'Cotovelos altos, escápulas juntas no final'] }),
    'remada-alta': Fv({ k: [{ ...FS, hn: [104, 84], e: [1, 0] }, { ...FS, hn: [106, 32], e: [1, -0.3] }], bar2: 1,
      c: ['Pegada na largura dos ombros', 'Suba o peso rente ao corpo, cotovelos à frente das mãos', 'Pare na altura do peito'] }),
    'rot-ext': Fv({ k: [{ ...FS, en: [114, 58], hn: [106, 62], fs: 0.35 }, { ...FS, en: [114, 58], hn: [136, 58] }], one: 1, cable: [4, 60],
      c: ['Cotovelo colado ao corpo e dobrado a 90°', 'Gire o antebraço para fora', 'Carga leve, movimento controlado'] }),
    'rot-int': Fv({ k: [{ ...FS, en: [114, 58], hn: [136, 58] }, { ...FS, en: [114, 58], hn: [106, 62], fs: 0.35 }], one: 1, cable: [196, 60],
      c: ['Cotovelo colado ao corpo e dobrado a 90°', 'Gire o antebraço para dentro', 'Carga leve, movimento controlado'] }),
    'encolh': Fv({ k: [{ ...FS, hh: 1 }, { ...FS, hh: 1, sh: 7 }], bar2: 1,
      c: ['Braços estendidos segurando o peso', 'Eleve os ombros em direção às orelhas', 'Segure um instante e desça'] }),
    'caminhada': S({ k: [{ ...ST, fn: [118, 150], ff: [80, 146], fa2: 25, hh: 1 }, { ...ST, fn: [82, 146], fa: 25, ff: [116, 150], hh: 1 }], dur: 700, hold0: 0,
      c: ['Pesos ao lado do corpo', 'Caminhe com passos curtos e tronco ereto', 'Ombros para trás e abdômen firme'] }),
    'rosca': S({ k: [{ ...ST, hh: 1, e: [0, 1] }, { ...ST, hn: [108, 42], e: [-0.2, 1] }], bar2: 1,
      c: ['Cotovelos fixos ao lado do tronco', 'Suba o peso flexionando o cotovelo', 'Desça devagar, sem balançar o corpo'] }),
    'rosca-incl': S({ k: [{ h: [96, 112], t: -120, fn: [126, 150], k: [0.3, -1], hn: [74, 118], e: [0, 1] }, { h: [96, 112], t: -120, fn: [126, 150], k: [0.3, -1], hn: [86, 82], e: [0, 1] }],
      props: [{ t: 'line', p: [96, 119, 62, 66], w: 7, c: 'mach' }, { t: 'line', p: [92, 120, 118, 120], w: 6, c: 'mach' }, { t: 'line', p: [100, 122, 100, F], w: 3, c: 'line' }],
      c: ['Costas apoiadas no banco inclinado, braços pendurados', 'Suba sem mover os cotovelos para a frente', 'Desça até estender os braços'] }),
    'rosca-scott': S({ k: [{ h: [90, 100], t: -82, fn: [102, 150], en: [113.4, 71.4], hn: [126, 92] }, { h: [90, 100], t: -82, fn: [102, 150], en: [113.4, 71.4], hn: [117, 49] }], bar2: 1,
      props: [{ t: 'line', p: [98, 64, 126, 92], w: 6, c: 'mach' }, { t: 'line', p: [112, 90, 112, F], w: 3, c: 'line' }],
      c: ['Braços totalmente apoiados no banco Scott', 'Suba o peso sem tirar os cotovelos do apoio', 'Desça até quase estender, sem soltar'] }),
    'rosca-conc': S({ k: [{ h: [66, 112], t: -62, fn: [104, 150], en: [91.8, 95], hn: [93.7, 117] }, { h: [66, 112], t: -62, fn: [104, 150], en: [91.8, 95], hn: [99.3, 74.3] }],
      props: [bench(38, 118, 80)],
      c: ['Sentado, cotovelo apoiado na parte interna da coxa', 'Suba o halter em direção ao ombro', 'Desça até estender o braço'] }),
    'rosca-spider': S({ k: [{ h: [74, 104], t: -48, fn: [78, 150], en: [104.8, 93.8], hn: [104.8, 116] }, { h: [74, 104], t: -48, fn: [78, 150], en: [104.8, 93.8], hn: [116, 75] }], bar2: 1,
      props: [{ t: 'line', p: [76, 110, 117, 69], w: 7, c: 'mach' }, { t: 'line', p: [92, 98, 92, F], w: 3, c: 'line' }],
      c: ['Peito apoiado no banco inclinado, braços pendurados', 'Flexione os cotovelos sem movê-los', 'Desça até estender'] }),
    'rosca-alta': Fv({ k: [{ ...FS, en: [134, 34], hn: [156, 34] }, { ...FS, en: [134, 34], hn: [126, 14] }], cable: [198, 30],
      c: ['Braços abertos na altura dos ombros', 'Flexione os cotovelos trazendo as mãos para a cabeça', 'Cotovelos parados'] }),
    'triceps-pulley': S({ k: [{ h: [96, 82], t: -84, fn: [102, 150], en: [103, 60], hn: [118, 48] }, { h: [96, 82], t: -84, fn: [102, 150], en: [103, 60], hn: [106, 82] }], cable: [114, -24],
      c: ['Cotovelos fixos ao lado do tronco', 'Estenda os cotovelos até os braços ficarem retos', 'Volte devagar até a altura do peito'] }),
    'triceps-testa': S({ k: [{ h: [90, 110], t: 180, fn: [116, 150], k: [0.2, -1], en: [48.2, 86.4], hn: [29, 97] }, { h: [90, 110], t: 180, fn: [116, 150], k: [0.2, -1], en: [48.2, 86.4], hn: [50, 64.5] }], bar2: 1, cable: [-6, 100],
      props: [bench(14, 116, 104)],
      c: ['Deitado, braços apontando para cima', 'Flexione só os cotovelos levando o peso à testa', 'Estenda sem abrir os cotovelos'] }),
    'triceps-frances': S({ k: [{ ...ST, en: [100.2, 10.4], hn: [83.3, 24.5] }, { ...ST, en: [100.2, 10.4], hn: [102, -11.5] }], hold: 'mid', cable: [40, 150],
      c: ['Cotovelos apontando para cima, perto da cabeça', 'Desça o peso atrás da cabeça', 'Estenda os cotovelos sem abrir os braços'] }),
    'triceps-coice': S({ k: [{ h: [80, 86], t: -16, fn: [100, 150], en: [100.7, 78.3], hn: [100.7, 100.3] }, { h: [80, 86], t: -16, fn: [100, 150], en: [100.7, 78.3], hn: [79, 82] }], hold: 'near', cable: [150, 150],
      c: ['Tronco inclinado, braço colado ao corpo', 'Estenda o cotovelo levando o peso para trás', 'Só o antebraço se move'] }),
    'triceps-banco': S({ k: [{ h: [56, 112], t: -92, fn: [118, 146], hn: [44, 110], e: [-1, 0], k: [0, -1], fa: -60 }, { h: [58, 136], t: -92, fn: [118, 146], hn: [44, 110], e: [-1, 0], k: [0, -1], fa: -60 }], hold: 'none',
      props: [bench(4, 112, 46)],
      c: ['Mãos na borda do banco, quadril perto dele', 'Desça flexionando os cotovelos para trás', 'Empurre até estender os braços'] }),
    'punho': S({ k: [{ h: [60, 108], t: -50, fn: [100, 150], en: [80, 96], hn: [102, 96], wr: 50 }, { h: [60, 108], t: -50, fn: [100, 150], en: [80, 96], hn: [102, 96], wr: -40 }], hold: 'tip',
      props: [bench(36, 114, 80)],
      c: ['Antebraço apoiado na coxa ou no banco', 'Mova só o punho', 'Amplitude completa e lenta'] }),
    'prancha': S({ k: [{ h: [90, 133], t: -11, fn: [22, 146], ff: [22, 146], fa: 70, fa2: 70, en: [134, 148], hn: [156, 148] }], iso: 1, hold: 'none',
      c: ['Antebraços sob os ombros', 'Corpo reto da cabeça aos pés', 'Abdômen e glúteos contraídos, respire normalmente'] }),
    'prancha-lat': Fv({ k: [{ h: [72, 122], t: -10, fn: [6, 146], ff: [8, 140], en: [124, 148], hn: [146, 148], hf: [74, 112], e2: [0, -1] }], iso: 1, hold: 'none', view: 'de frente',
      c: ['Antebraço apoiado sob o ombro', 'Quadril elevado, corpo alinhado', 'Mantenha sem deixar o quadril cair'] }),
    'abdominal': S({ k: [{ h: [90, 142], t: 180, fn: [116, 148], k: [0.2, -1], hc: 1 }, { h: [90, 142], t: -152, fn: [116, 148], k: [0.2, -1], hc: 1 }], hold: 'none',
      c: ['Deitado, joelhos flexionados', 'Enrole o tronco tirando as escápulas do chão', 'Desça devagar, sem puxar o pescoço'] }),
    'abd-infra': S({ k: [{ h: [96, 142], t: 180, fn: [164, 140], hn: [28, 142], e: [0, -1], k: [0, -1] }, { h: [96, 142], t: 180, fn: [100, 74], hn: [28, 142], e: [0, -1], k: [0, -1] }], hold: 'none',
      c: ['Deitado, mãos segurando o apoio atrás da cabeça', 'Eleve as pernas até ficarem verticais', 'Desça sem arquear a lombar'] }),
    'elev-pernas': S({ k: [{ h: [98, 76], t: -90, fn: [100, 146], hn: [100, -14], e: [0, 1] }, { h: [98, 76], t: -90, fn: [164, 74], hn: [100, -14], e: [0, 1], k: [0, 1] }], hold: 'none',
      props: [{ t: 'line', p: [60, -16, 150, -16], w: 4, c: 'mach' }],
      c: ['Pendurado, sem balançar', 'Eleve as pernas (ou joelhos) à frente', 'Desça controlando'] }),
    'abd-polia': S({ k: [{ h: [96, 108], t: -90, fn: [62, 148], ff: [62, 148], k: [0.4, 1], k2: [0.4, 1], fa: 180, fa2: 180, hn: [104, 52], e: [0, 1] }, { h: [96, 108], t: -28, fn: [62, 148], ff: [62, 148], k: [0.4, 1], k2: [0.4, 1], fa: 180, fa2: 180, hn: [140, 80], e: [0, 1] }], cable: [92, -26],
      c: ['Ajoelhado, corda ao lado da cabeça', 'Enrole o tronco levando os cotovelos aos joelhos', 'O quadril fica parado'] }),
    'birddog': S({ k: [{ h: [70, 106], t: 0, hn: [118, 150], fn: [38, 148], ff: [38, 148], k: [0.2, 1], k2: [0.2, 1], fa: 180, fa2: 180, e: [-1, 0], hd: 10 }, { h: [70, 106], t: 0, hn: [160, 104], fn: [38, 148], ff: [10, 96], k: [0.2, 1], k2: [0, 1], fa: 180, fa2: 180, e: [0, 1], hd: 10 }], hold: 'none',
      c: ['Quatro apoios, coluna neutra', 'Estenda o braço e a perna opostos', 'Quadril nivelado, sem girar'] }),
    'roda': S({ k: [{ h: [64, 118], t: -30, fn: [34, 148], ff: [34, 148], k: [0.3, 1], k2: [0.3, 1], fa: 180, fa2: 180, hn: [106, 142], e: [0, 1] }, { h: [76, 130], t: -6, fn: [34, 148], ff: [34, 148], k: [0.3, 1], k2: [0.3, 1], fa: 180, fa2: 180, hn: [164, 142], e: [0, 1] }], hold: 'none',
      props: [{ t: 'roller', at: 'hn', off: [0, 2], r: 6 }],
      c: ['Ajoelhado, mãos na roda', 'Role à frente com o abdômen firme', 'Volte sem arquear a lombar'] }),
    'deadbug': S({ k: [{ h: [96, 140], t: 180, fn: [130, 104], ff: [130, 104], k: [0, -1], k2: [0, -1], hn: [50, 96], hf: [52, 96], fa: 0 }, { h: [96, 140], t: 180, fn: [130, 104], ff: [164, 128], k: [0, -1], k2: [0, -1], hn: [6, 136], hf: [52, 96], fa: 0 }], hold: 'none',
      c: ['Deitado, braços para cima e joelhos a 90°', 'Estenda o braço e a perna opostos', 'Lombar sempre encostada no chão'] }),
    'escalador': S({ k: [{ h: [84, 121], t: -21, fn: [22, 146], ff: [22, 146], fa: 70, fa2: 70, hn: [128, 150], e: [-1, -0.4] }, { h: [84, 121], t: -21, fn: [96, 128], ff: [22, 146], fa: 60, fa2: 70, hn: [128, 150], k: [1, 0.6], e: [-1, -0.4] }], hold: 'none', dur: 600,
      c: ['Posição de prancha alta', 'Leve um joelho ao peito e alterne', 'Quadril baixo e abdômen firme'] }),
    'adutora': Fv({ k: [{ h: [100, 96], t: -90, kn: [140, 104], fn: [148, 140], hn: [124, 98] }, { h: [100, 96], t: -90, kn: [110, 104], fn: [112, 140], hn: [124, 98] }], hold: 'none',
      props: [{ t: 'rect', x: 84, y: 30, w: 32, h: 64 }, { t: 'rect', x: 78, y: 94, w: 44, h: 10 }, { t: 'roller', at: 'kn', off: [-6, 0], r: 5, mirror: 1 }],
      c: ['Costas apoiadas, coxas abertas', 'Feche as pernas contraindo a parte interna da coxa', 'Abra devagar'] }),
    'abdutora': Fv({ k: [{ h: [100, 96], t: -90, kn: [110, 104], fn: [112, 140], hn: [124, 98] }, { h: [100, 96], t: -90, kn: [140, 104], fn: [148, 140], hn: [124, 98] }], hold: 'none',
      props: [{ t: 'rect', x: 84, y: 30, w: 32, h: 64 }, { t: 'rect', x: 78, y: 94, w: 44, h: 10 }, { t: 'roller', at: 'kn', off: [6, 0], r: 5, mirror: 1 }],
      c: ['Costas apoiadas, pernas juntas', 'Abra as pernas contraindo os glúteos laterais', 'Feche devagar'] }),
    'abducao-pe': Fv({ k: [{ ...FS, fn: [108, 150], ff: [92, 150], hn: [118, 78], hf: [56, 66] }, { ...FS, fn: [146, 142], ff: [92, 150], hn: [118, 78], hf: [56, 66] }], hold: 'ankle',
      props: [{ t: 'line', p: [48, 30, 48, F], w: 4, c: 'mach' }, { t: 'cable', from: [6, 148], to: 'an', eq: ['Polia'] }],
      c: ['Apoie-se para equilibrar', 'Afaste a perna para o lado sem inclinar o tronco', 'Volte devagar'] }),
    'aducao-pe': Fv({ k: [{ ...FS, fn: [146, 142], ff: [92, 150], hn: [118, 78], hf: [56, 66] }, { ...FS, fn: [104, 150], ff: [92, 150], hn: [118, 78], hf: [56, 66] }], hold: 'ankle',
      props: [{ t: 'line', p: [48, 30, 48, F], w: 4, c: 'mach' }, { t: 'cable', from: [196, 148], to: 'an' }],
      c: ['Polia presa no tornozelo do lado de fora', 'Traga a perna para dentro, cruzando à frente', 'Volte devagar'] }),
    'afundo-lat': Fv({ k: [{ ...FS, fn: [114, 150], ff: [86, 150], hh: 1 }, { ...FS, h: [124, 110], fn: [156, 150], ff: [66, 150], hh: 1 }], hold: 'mid',
      c: ['Dê um passo largo para o lado', 'Flexione o joelho desse lado, a outra perna fica estendida', 'Volte empurrando o chão'] }),
    'flex-lat': Fv({ k: [{ ...FS, hh: 1 }, { ...FS, t: -76, hh: 1 }], hold: 'right',
      c: ['Halter em uma mão, ao lado do corpo', 'Incline o tronco para o lado do peso e volte', 'Sem girar o tronco'] }),
    'mob-braco': Fv({ k: [{ ...FS, hn: [117, 80], e: [0.3, 1] }, { ...FS, hn: [156, 36], e: [0, 1] }, { ...FS, hn: [118, -12], e: [0, 1] }, { ...FS, hn: [156, 36], e: [0, 1] }], hold: 'none', dur: 900,
      c: ['Braços estendidos', 'Faça círculos amplos e lentos', 'Repita no sentido contrário'] }),
    'nordica': S({ k: [{ h: [80, 110], t: -90, kn: [80, 146], kf: [78, 146], fn: [44, 146], ff: [42, 146], fa: 180, fa2: 180, hc: 1 }, { h: [109.5, 125.4], t: -35, kn: [80, 146], kf: [78, 146], fn: [44, 146], ff: [42, 146], fa: 180, fa2: 180, hn: [150, 136], e: [0, 1] }], hold: 'none',
      props: [{ t: 'rect', x: 60, y: 146, w: 40, h: 4 }, { t: 'roller', at: 'an', off: [0, -6], r: 5 }],
      c: ['Ajoelhado, tornozelos presos', 'Incline o corpo à frente o mais devagar possível', 'Use as mãos para amortecer no final'] }),
    'superman': S({ k: [{ h: [80, 142], t: 0, fn: [12, 144], ff: [12, 144], fa: 90, fa2: 90, hn: [170, 144], e: [0, -1], k: [0, 1] }, { h: [80, 142], t: -6, fn: [14, 132], ff: [14, 132], fa: 90, fa2: 90, hn: [168, 128], e: [0, -1], k: [0, 1] }], hold: 'none',
      c: ['Deitado de bruços', 'Eleve braços e pernas ao mesmo tempo', 'Segure um instante e desça'] }),
    'wallsit': S({ k: [{ h: [64, 108], t: -90, fn: [104, 150], hn: [92, 104], k: [1, -0.3] }], iso: 1, hold: 'none',
      props: [{ t: 'line', p: [56, -10, 56, F], w: 4, c: 'mach' }],
      c: ['Costas apoiadas na parede', 'Joelhos a cerca de 90°, alinhados com os pés', 'Mantenha pelo tempo definido'] })
  };

  /* ---------- solução de uma pose ---------- */
  const lerp = (a, b, t) => a + (b - a) * t;
  const DEF = { as: 1, fs: 1, ls: 1, ts: 1, sh: 0, tl: 46, hd: 0, wr: 0, t: -90, fa: 0 };
  function mix(A, B, t) {
    const o = {};
    const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
    for (const k of keys) {
      let a = A[k], b = B[k];
      if (a === undefined && k in DEF) a = k === 'fs' ? (A.as ?? 1) : DEF[k];
      if (b === undefined && k in DEF) b = k === 'fs' ? (B.as ?? 1) : DEF[k];
      if (k === 'fa2') { if (a === undefined) a = A.fa ?? 0; if (b === undefined) b = B.fa ?? 0; }
      if (a === undefined) { o[k] = b; continue; }
      if (b === undefined) { o[k] = a; continue; }
      if (Array.isArray(a)) o[k] = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      else if (typeof a === 'number') o[k] = lerp(a, b, t);
      else o[k] = t < 0.5 ? a : b;
    }
    return o;
  }

  function solve(p, P0) {
    const v = P0.v;
    const ta = p.t ?? -90, td = dir(ta), tl = p.tl ?? L.tr;
    const h = p.h, s = add(h, td, tl);
    const perp = [-td[1], td[0]];
    const fr = dir(ta + 90);
    const as = p.as ?? 1, fs = p.fs ?? as, ls = p.ls ?? 1, ts = p.ts ?? ls;
    const refl = (pt, c) => { const q = sub(pt, c); return add(add(c, td, dot(q, td)), perp, -dot(q, perp)); };
    const reflV = (vv) => add(vv, perp, -2 * dot(vv, perp));
    let shN, shF, hpN, hpF;
    if (v === 'F') { shN = add(s, perp, 11); shF = add(s, perp, -11); hpN = add(h, perp, 7); hpF = add(h, perp, -7); }
    else { shN = s; shF = add(s, [-1.5, -1]); hpN = h; hpF = add(h, [-1.5, -1]); }
    if (p.sh) { shN = [shN[0], shN[1] - p.sh]; shF = [shF[0], shF[1] - p.sh]; }
    // mãos
    let hn = p.hn;
    if (!hn && p.hr) hn = add(shN, p.hr);
    if (!hn && p.hh) hn = [shN[0] + (v === 'F' ? 3 : 1), shN[1] + 44];
    if (!hn && p.hb) hn = v === 'F' ? add(add(shN, perp, 8), td, 2) : add(add(s, fr, -5), td, -3);
    if (!hn && p.hc) hn = v === 'F' ? add(add(s, td, -12), perp, 3) : add(add(s, td, -13), fr, 7);
    if (!hn) hn = [shN[0], shN[1] + 44];
    let hf = p.hf;
    if (!hf) {
      if (v === 'F') hf = P0.one ? [shF[0] - 3, shF[1] + 44] : refl(hn, s);
      else hf = add(hn, [-2, -1]);
    }
    const eN = p.e ?? (v === 'F' ? [1, 0.6] : [-0.3, 1]);
    const eF = p.e2 ?? (v === 'F' ? reflV(eN) : eN);
    let enJ = p.en, efJ = p.ef;
    if (enJ && !efJ && !P0.one) efJ = v === 'F' ? refl(enJ, s) : add(enJ, [-2, -1]);
    const [elN, hnN] = limb(shN, enJ, hn, L.ua * as, L.fa * fs, eN);
    const [elF, hfF] = limb(shF, efJ, hf, L.ua * as, L.fa * fs, eF);
    // pés
    const fn = p.fn ?? [h[0] + 4, F];
    let ff = p.ff;
    if (!ff) ff = v === 'F' ? refl(fn, h) : add(fn, [-4, 0]);
    const kN = p.k ?? [1, 0];
    const kF = p.k2 ?? (v === 'F' ? reflV(kN) : kN);
    let knJ = p.kn, kfJ = p.kf;
    if (knJ && !kfJ) kfJ = v === 'F' ? refl(knJ, h) : add(knJ, [-3, 0]);
    const [knN, anN] = limb(hpN, knJ, fn, L.th * ts, L.sh * ls, kN);
    const [knF, anF] = limb(hpF, kfJ, ff, L.th * ts, L.sh * ls, kF);
    const faN = p.fa ?? 0, faF = p.fa2 ?? faN;
    const toeN = v === 'F' ? add(anN, unit(add(perp, [0, 0.6])), 6) : add(anN, dir(faN), L.ft);
    const toeF = v === 'F' ? add(anF, unit(add([-perp[0], -perp[1]], [0, 0.6])), 6) : add(anF, dir(faF), L.ft);
    const head = add(s, dir(ta + (p.hd ?? 0)), L.nk + L.hd);
    const wr = p.wr ?? 0;
    const faDir = unit(sub(hnN, elN));
    const htN = add(hnN, dir(Math.atan2(faDir[1], faDir[0]) / R + wr), L.hn);
    return { v, s, h, td, perp, shN, shF, hpN, hpF, elN, hnN, elF, hfF, knN, anN, knF, anF, toeN, toeF, head, htN };
  }

  /* ---------- desenho ---------- */
  const f1 = n => Math.round(n * 10) / 10;
  const ln = (a, b, w, c, extra = '') => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  const ci = (p, r, c, extra = '') => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${c}"${extra}/>`;
  const COL = { ink: 'var(--fig,#1d1d1f)', far: 'var(--fig2,#8a8a8e)', mach: 'var(--mach,#c9c9cc)', line: 'var(--mach2,#a5a5aa)', load: 'var(--load,#d62828)', cab: 'var(--cab,#7a7a7f)' };

  function pt(J, at) {
    return { s: J.s, h: J.h, hn: J.hnN, hf: J.hfF, an: J.anN, af: J.anF, kn: J.knN, kf: J.knF, tn: J.toeN, en: J.elN }[at];
  }
  function mirrorPt(J, at) {
    return { hn: J.hfF, an: J.anF, kn: J.knF, en: J.elF }[at];
  }

  function drawProp(pr, J, eq, P0) {
    if (pr.eq && !pr.eq.includes(eq)) return '';
    const c = COL[pr.c || 'mach'];
    switch (pr.t) {
      case 'line': return ln([pr.p[0], pr.p[1]], [pr.p[2], pr.p[3]], pr.w || 3, c);
      case 'rect': return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="3" fill="${COL.mach}"/>`;
      case 'circle': return ci([pr.x, pr.y], pr.r, COL.mach);
      case 'bench': {
        const [x1, y1, x2, y2] = pr.p;
        return ln([x1, y1 + 3], [x2, y2 + 3], 7, COL.mach) + ln([x1 + 6, y1 + 5], [x1 + 6, pr.fy], 3, COL.line) + ln([x2 - 6, y2 + 5], [x2 - 6, pr.fy], 3, COL.line);
      }
      case 'roller': {
        let o = '';
        const one = (base, mir) => {
          let p0;
          if (pr.seg) { // rolo encostado na canela
            const u = unit(sub(J.anN, J.knN)); const nrm = [u[1] * pr.side, -u[0] * pr.side];
            p0 = add(add(J.anN, u, -4), nrm, pr.d);
          } else {
            const off = mir && J.v === 'F' ? [-pr.off[0], pr.off[1]] : pr.off;
            p0 = add(base, off);
          }
          return ci(p0, pr.r, COL.mach, ` stroke="${COL.line}" stroke-width="1.5"`);
        };
        o += one(pt(J, pr.at), false);
        if (pr.mirror && J.v === 'F') o += one(mirrorPt(J, pr.at), true);
        return o;
      }
      case 'barat': {
        const c0 = add(pt(J, pr.at), pr.off);
        return ln(add(c0, pr.dir, -pr.len / 2), add(c0, pr.dir, pr.len / 2), pr.w || 5, COL.mach);
      }
      case 'cable': return ln(pr.from, pt(J, pr.to), 1.5, COL.cab) + ci(pr.from, 3, COL.line);
      case 'lever': return ln(pr.from, J.hnN, 4, COL.line) + ci(J.hnN, 3.5, COL.line);
    }
    return '';
  }

  function drawLoad(P0, J, eq) {
    let hold = P0.hold;
    if (P0.bar && ['Barra', 'Smith', 'Barra W'].includes(eq)) hold = P0.bar.hold || hold;
    const F_ = J.v === 'F';
    const L_ = COL.load;
    let o = '';
    // cabos
    if (P0.cable && ['Polia', 'Elástico'].includes(eq)) {
      if (F_ && !P0.one) {
        const mid = [(J.hnN[0] + J.hfF[0]) / 2, (J.hnN[1] + J.hfF[1]) / 2];
        if (P0.bar2) o += ln(P0.cable, mid, 1.5, COL.cab) + ln(add(J.hnN, J.perp, 10), add(J.hfF, J.perp, -10), 3, COL.line);
        else { const c2 = [200 - P0.cable[0], P0.cable[1]]; o += ln(P0.cable, J.hnN, 1.5, COL.cab) + ln(c2, J.hfF, 1.5, COL.cab) + ci(c2, 3, COL.line); }
      } else o += ln(P0.cable, J.hnN, 1.5, COL.cab);
      o += ci(P0.cable, 3, COL.line) + ci(J.hnN, 2.5, COL.cab);
      return o;
    }
    if (eq === 'Landmine' && P0.landmine) return ln(P0.landmine, J.hnN, 3, COL.line) + ci(add(J.hnN, unit(sub(J.hnN, P0.landmine)), 6), 9, L_);
    if (hold === 'none') return '';
    if (hold === 'ankle') return eq === 'Caneleira' ? `<rect x="${f1(J.anN[0] - 5)}" y="${f1(J.anN[1] - 4)}" width="10" height="7" rx="2" fill="${L_}"/>` : '';
    let at = J.hnN;
    if (hold === 's') at = F_ ? J.s : add(add(J.s, dir(Math.atan2(J.td[1], J.td[0]) / R + 90), -6), J.td, -3);
    if (hold === 'mid') at = [(J.hnN[0] + J.hfF[0]) / 2, (J.hnN[1] + J.hfF[1]) / 2];
    if (hold === 'tip') at = J.htN;
    const bar = ['Barra', 'Smith', 'Barra W'].includes(eq);
    if (bar) {
      if (eq === 'Smith') o += ln([at[0], -26], [at[0], F], 2, COL.line);
      if (F_) {
        const a = hold === 's' ? add(J.shN, J.perp, 14) : add(J.hnN, J.perp, 12), b = hold === 's' ? add(J.shF, J.perp, -14) : add(J.hfF, J.perp, -12);
        o += ln(add(a, J.perp, 6), add(b, J.perp, -6), 3, COL.cab);
        o += ln(add(a, [0, -9]), add(a, [0, 9]), 5, L_) + ln(add(b, [0, -9]), add(b, [0, 9]), 5, L_);
        return o;
      }
      return o + ci(at, 11, L_, ' fill-opacity=".9"') + ci(at, 2.5, COL.cab);
    }
    if (eq === 'Halteres' || eq === 'Kettlebell' || eq === 'Anilha' || eq === 'Medicine ball') {
      const pts = (F_ && hold !== 'mid' && hold !== 'right') ? [J.hnN, J.hfF] : [at];
      for (const q of pts) {
        if (eq === 'Halteres') o += F_ ? ln(add(q, [-6, 0]), add(q, [6, 0]), 2.5, COL.cab) + ln(add(q, [-6, -4]), add(q, [-6, 4]), 4, L_) + ln(add(q, [6, -4]), add(q, [6, 4]), 4, L_) : ci(q, 5, L_);
        else if (eq === 'Kettlebell') o += ci(add(q, [0, 7]), 6.5, L_) + `<path d="M${f1(q[0] - 4)} ${f1(q[1] + 3)} Q${f1(q[0])} ${f1(q[1] - 4)} ${f1(q[0] + 4)} ${f1(q[1] + 3)}" stroke="${L_}" stroke-width="2" fill="none"/>`;
        else if (eq === 'Anilha') o += ci(q, 9, L_, ' fill-opacity=".9"') + ci(q, 2.5, 'var(--bg,#fff)');
        else o += ci(q, 7, L_);
      }
    }
    return o;
  }

  function draw(P0, p, eq) {
    const J = solve(p, P0);
    const ink = COL.ink, far = J.v === 'F' ? COL.ink : COL.far;
    let o = ln([-20, F + 2], [220, F + 2], 2, COL.line);
    for (const pr of P0.props || []) if (pr.t !== 'roller' && pr.t !== 'barat' && pr.t !== 'cable' && pr.t !== 'lever') o += drawProp(pr, J, eq, P0);
    // membros do lado de trás
    o += ln(J.hpF, J.knF, 6, far) + ln(J.knF, J.anF, 5.5, far) + ln(J.anF, J.toeF, 4.5, far);
    o += ln(J.shF, J.elF, 5.5, far) + ln(J.elF, J.hfF, 5, far);
    // tronco e cabeça
    if (J.v === 'F') o += `<path d="M${f1(J.shN[0])} ${f1(J.shN[1])}L${f1(J.shF[0])} ${f1(J.shF[1])}L${f1(J.hpF[0])} ${f1(J.hpF[1])}L${f1(J.hpN[0])} ${f1(J.hpN[1])}Z" fill="${ink}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`;
    else o += ln(J.h, J.s, 10, ink);
    o += ln(J.s, add(J.s, sub(J.head, J.s), 0.5), 5, ink) + ci(J.head, L.hd, ink);
    // membros da frente
    o += ln(J.hpN, J.knN, 7, ink) + ln(J.knN, J.anN, 6, ink) + ln(J.anN, J.toeN, 5, ink);
    for (const pr of P0.props || []) if (pr.t === 'roller' || pr.t === 'barat' || pr.t === 'cable' || pr.t === 'lever') o += drawProp(pr, J, eq, P0);
    o += ln(J.shN, J.elN, 6.5, ink) + ln(J.elN, J.hnN, 6, ink);
    if (P0.hold === 'tip') o += ln(J.hnN, J.htN, 5, ink);
    o += drawLoad(P0, J, eq);
    return o;
  }

  const ease = t => 0.5 - Math.cos(Math.PI * t) / 2;
  function norm(P0, eq) {
    const key = '_n' + eq;
    if (P0[key]) return P0[key];
    const useBar = P0.bar && ['Barra', 'Smith', 'Barra W'].includes(eq) && P0.bar.hb;
    P0[key] = P0.k.map(p => {
      let q = useBar ? Object.assign({}, p, { hb: 1, hh: 0, hn: undefined, hr: undefined }) : p;
      if (q.hn && !q.hr) return q;
      const J = solve(q, P0);
      const o = Object.assign({}, q, { hn: J.hnN, hh: 0, hr: undefined, hb: 0, hc: 0 });
      if (q.en) o.hn = J.hnN;
      return o;
    });
    return P0[key];
  }
  function poseAt(P0, ms, eq) {
    const K = norm(P0, eq);
    if (K.length === 1 || P0.iso) return K[0];
    const d = P0.dur ?? 2000, hold = P0.hold0 ?? 350;
    if (K.length === 2) {
      const cyc = 2 * (d + hold), t = ms % cyc;
      if (t < d) return mix(K[0], K[1], ease(t / d));
      if (t < d + hold) return K[1];
      if (t < 2 * d + hold) return mix(K[1], K[0], ease((t - d - hold) / d));
      return K[0];
    }
    const n = K.length, t = (ms % (n * d)) / d, i = Math.floor(t);
    return mix(K[i], K[(i + 1) % n], ease(t - i));
  }

  function svg(id, eq, ms = 0) {
    const P0 = P[id]; if (!P0) return '';
    return draw(P0, poseAt(P0, ms, eq), eq);
  }

  function play(el, id, eq) {
    const P0 = P[id];
    if (!P0) { el.innerHTML = ''; return () => {}; }
    el.innerHTML = `<svg viewBox="-10 -30 220 186" role="img" aria-label="Animação da execução"><g></g></svg>`;
    const g = el.querySelector('g');
    let raf = 0, t0 = performance.now(), alive = true;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = (now) => {
      if (!alive) return;
      g.innerHTML = draw(P0, poseAt(P0, reduce ? (P0.dur ?? 2000) : now - t0, eq), eq);
      if (!reduce && !P0.iso) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }

  return { P, svg, play, has: id => !!P[id], cues: id => (P[id] && P[id].c) || [], view: id => (P[id] && (P[id].view || (P[id].v === 'F' ? 'de frente' : 'de lado'))) || '', iso: id => !!(P[id] && P[id].iso) };
})();
if (typeof module !== 'undefined') module.exports = ANIM;
