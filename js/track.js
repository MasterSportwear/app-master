/* Motor do treino: distância, tempo, pace e parciais. Sem tela, para poder ser testado sozinho. */
(function (root) {
  const R = 6371008.8, rad = Math.PI / 180;

  function metros(a, b) {
    const dLa = (b.la - a.la) * rad, dLn = (b.ln - a.ln) * rad;
    const s = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * rad) * Math.cos(b.la * rad) * Math.sin(dLn / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  // Velocidade máxima aceita (m/s). Acima disso é salto do GPS, não movimento.
  const VMAX = { corrida: 10, caminhada: 4, bike: 25 };
  const PRECISAO_MAX = 30; // metros

  class Treino {
    constructor(o) {
      Object.assign(this, {
        tipo: 'corrida', modo: 'gps', inicio: 0, rodando: false, base: 0, retomada: 0,
        dist: 0, segs: [], parciais: [], rejeitados: 0,
        vel: 0, incl: 0, eBase: 0, dBase: 0, exercicios: [], salvoEm: 0
      }, o);
    }
    iniciar(t) { this.inicio = t; this.retomar(t); }
    retomar(t) {
      if (this.rodando) return;
      this.rodando = true; this.retomada = t; this.rejeitados = 0;
      if (this.modo === 'gps') this.segs.push([]); // trecho novo: o que andou pausado não conta
    }
    pausar(t) {
      if (!this.rodando) return;
      this.atualizar(t);
      this.base = this.decorrido(t); this.rodando = false;
    }
    decorrido(t) { return this.base + (this.rodando ? Math.max(0, t - this.retomada) : 0); }

    ponto(p) {
      if (!this.rodando || this.modo !== 'gps') return 'parado';
      if (!(p.acc <= PRECISAO_MAX)) return 'fraco';
      const seg = this.segs[this.segs.length - 1], e = this.decorrido(p.t), u = seg[seg.length - 1];
      if (!u) { seg.push({ la: p.la, ln: p.ln, e, d: this.dist }); return 'ok'; }
      const dt = (e - u.e) / 1000, d = metros(u, p);
      if (dt <= 0) return 'parado';
      // Parado, o GPS "treme" alguns metros. Só conta o deslocamento maior que esse tremor.
      if (d < Math.max(5, Math.min(p.acc, 20) * 0.5)) return 'parado';
      if (d / dt > (VMAX[this.tipo] || 10)) {
        if (++this.rejeitados >= 4) { // a posição nova se confirmou: recomeça dali sem somar o salto
          this.rejeitados = 0; this.segs.push([{ la: p.la, ln: p.ln, e, d: this.dist }]);
        }
        return 'salto';
      }
      this.rejeitados = 0;
      const antes = this.dist; this.dist += d;
      this._parciais(antes, u.e, this.dist, e);
      seg.push({ la: p.la, ln: p.ln, e, d: this.dist });
      return 'ok';
    }

    atualizar(t) {
      if (this.modo !== 'esteira' || !this.rodando) return;
      const e = this.decorrido(t), d = this.dBase + this.vel / 3.6 * (e - this.eBase) / 1000;
      this._parciais(this.dBase, this.eBase, d, e);
      this.dist = d;
    }
    velocidade(v, t) {
      this.atualizar(t);
      this.eBase = this.decorrido(t); this.dBase = this.dist;
      this.vel = Math.min(25, Math.max(0, Math.round(v * 10) / 10));
    }
    _parciais(d0, e0, d1, e1) {
      for (let km = this.parciais.length + 1; km * 1000 <= d1; km++) {
        const em = e0 + (e1 - e0) * Math.max(0, (km * 1000 - d0) / (d1 - d0));
        const ant = this.parciais.length ? this.parciais[this.parciais.length - 1].e : 0;
        this.parciais.push({ km, ms: Math.round(em - ant), e: Math.round(em) });
      }
    }

    paceMedio(t) { return this.dist >= 20 ? this.decorrido(t) / this.dist : null; } // ms por metro = s por km
    paceAgora(t) {
      if (this.modo === 'esteira') return this.rodando && this.vel > 0 ? 3600 / this.vel : null;
      const seg = this.segs[this.segs.length - 1];
      if (!this.rodando || !seg || seg.length < 2) return null;
      const E = this.decorrido(t);
      let i = seg.length - 1;
      while (i > 0 && seg[i - 1].e >= E - 30000) i--;
      const d = this.dist - seg[i].d, dt = E - seg[i].e;
      return d >= 10 && dt > 0 ? dt / d : null;
    }
    rota() { return this.segs.filter(s => s.length > 1).map(s => s.map(p => [+p.la.toFixed(6), +p.ln.toFixed(6)])); }
    volume() { return this.exercicios.reduce((n, x) => n + x.series.reduce((m, s) => m + s.kg * s.reps, 0), 0); }
  }

  const MET = { bike: 7.5, musculacao: 5, funcional: 7, futebol: 7, volei: 4, basquete: 6.5, luta: 8, outro: 5 };
  function calorias(tipo, peso, dist, ms) {
    if (!peso) return null;
    if (tipo === 'corrida') return Math.round(1.036 * peso * dist / 1000);
    if (tipo === 'caminhada') return Math.round(0.75 * peso * dist / 1000);
    return Math.round((MET[tipo] || 5) * peso * ms / 3600000);
  }

  const dois = n => String(n).padStart(2, '0');
  const fmt = {
    tempo(ms) { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return (h ? h + ':' : '') + dois(Math.floor(s / 60) % 60) + ':' + dois(s % 60); },
    pace(s) { if (!s || !isFinite(s) || s > 3599) return '--:--'; s = Math.round(s); return Math.floor(s / 60) + ':' + dois(s % 60); },
    km(m, c = 2) { return (Math.floor(m / 10 ** (3 - c) + 1e-6) / 10 ** c).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }); }
  };

  root.Motor = { Treino, metros, calorias, fmt };
  if (typeof module !== 'undefined') module.exports = root.Motor;
})(typeof self !== 'undefined' ? self : globalThis);
