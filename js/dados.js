/* Camada de dados. Com config.js preenchido usa o Supabase; vazio, roda em demonstração só neste aparelho. */
(function () {
  const C = self.APP_CONFIG || {}, demo = !C.supabaseUrl;
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('ms:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ms:' + k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem('ms:' + k); } catch { } }
  };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

  const ERROS = [
    [/invalid login/i, 'E-mail ou senha não conferem.'],
    [/not confirmed/i, 'Confirme seu e-mail pelo link que enviamos e tente de novo.'],
    [/already registered/i, 'Este e-mail já tem conta. Toque em Entrar.'],
    [/password/i, 'Use uma senha com pelo menos 8 caracteres, misturando letras e números.'],
    [/rate limit|too many|seconds/i, 'Muitas tentativas seguidas. Espere alguns minutos.'],
    [/fetch|network|load failed/i, 'Sem internet no momento. Confira a conexão.'],
    [/duplicate key/i, 'Já existe um pedido com essa OS.']
  ];
  const traduz = e => new Error((ERROS.find(([r]) => r.test(e.message || '')) || [0, 'Não deu certo. Tente de novo em instantes.'])[1]);

  /* ------------------------------------------------------------ Supabase */
  function nuvem() {
    const sb = supabase.createClient(C.supabaseUrl, C.supabaseKey);
    const ok = async q => { const { data, error } = await q; if (error) throw traduz(error); return data; };
    const aqui = () => location.origin + location.pathname;
    let uid = null;
    const COLS = 'id,tipo,modo,inicio,duracao_ms,distancia_m,calorias,esforco,notas,parciais,detalhes';
    const fila = () => ls.get(uid + ':fila', []);
    const num = t => ({ ...t, distancia_m: +t.distancia_m });

    async function sincronizar() {
      let falha = null; // um treino com problema não segura os outros
      for (const t of fila()) {
        const { error } = await sb.from('treinos').upsert(t);
        if (error) falha = error; else ls.set(uid + ':fila', fila().filter(x => x.id !== t.id));
      }
      if (falha) throw falha;
    }
    return {
      demo: false,
      aoMudarSessao(f) {
        sb.auth.onAuthStateChange((ev, s) => { uid = s?.user.id || null; setTimeout(() => f(ev, s?.user || null)); });
      },
      entrar: (email, password) => ok(sb.auth.signInWithPassword({ email, password })),
      async cadastrar(nome, telefone, email, password) {
        const d = await ok(sb.auth.signUp({ email, password, options: { data: { nome, telefone }, emailRedirectTo: aqui() } }));
        return !!d.session;
      },
      esqueci: email => ok(sb.auth.resetPasswordForEmail(email, { redirectTo: aqui() })),
      novaSenha: password => ok(sb.auth.updateUser({ password })),
      sair: () => sb.auth.signOut({ scope: 'local' }),
      async excluirConta() {
        const k = uid;
        await ok(sb.rpc('excluir_minha_conta'));
        for (const s of [':fila', ':treinos', ':perfil', ':vivo']) ls.del(k + s);
        await sb.auth.signOut({ scope: 'local' });
      },
      async perfil() {
        try {
          const [p, e] = await Promise.all([ok(sb.from('perfis').select().eq('id', uid).single()), ok(sb.from('equipe').select().eq('user_id', uid))]);
          const r = { ...p, peso_kg: p.peso_kg && +p.peso_kg, meta_km: +p.meta_km, equipe: e.length > 0 };
          ls.set(uid + ':perfil', r); return r;
        } catch (x) { const c = ls.get(uid + ':perfil'); if (c) return c; throw x; }
      },
      salvarPerfil: p => ok(sb.from('perfis').update(p).eq('id', uid)),
      async treinos() {
        try {
          await sincronizar();
          const r = (await ok(sb.from('treinos').select(COLS).order('inicio', { ascending: false }).limit(500))).map(num);
          ls.set(uid + ':treinos', r); return r;
        } catch {
          const f = fila(), ids = new Set(f.map(t => t.id));
          return [...f.map(t => ({ ...t, pendente: true })), ...ls.get(uid + ':treinos', []).filter(t => !ids.has(t.id))].sort((a, b) => b.inicio.localeCompare(a.inicio));
        }
      },
      async rota(id) {
        const f = fila().find(t => t.id === id); if (f) return f.rota;
        return (await ok(sb.from('treinos').select('rota').eq('id', id).single())).rota;
      },
      // Grava primeiro no aparelho; se estiver sem internet, sobe sozinho depois.
      async salvarTreino(t) {
        const guardou = ls.set(uid + ':fila', [...fila().filter(x => x.id !== t.id), t]);
        try { if (guardou) await sincronizar(); else await ok(sb.from('treinos').upsert(t)); return true; }
        catch (e) { if (!guardou) throw traduz(e); return false; }
      },
      async apagarTreino(id) {
        await ok(sb.from('treinos').delete().eq('id', id));
        ls.set(uid + ':fila', fila().filter(x => x.id !== id));
      },
      async pedidos() {
        const v = await ok(sb.from('pedido_clientes').select('pedidos(*,pedido_historico(etapa,em))'));
        return v.map(x => x.pedidos).filter(Boolean).sort((a, b) => b.criado_em.localeCompare(a.criado_em));
      },
      vincular: (os, codigo) => ok(sb.rpc('vincular_pedido', { p_os: os, p_codigo: codigo })),
      desvincular: id => ok(sb.from('pedido_clientes').delete().eq('pedido_id', id)),
      async ofertas() {
        const t = Date.now();
        return (await ok(sb.from('ofertas').select().order('inicia_em', { ascending: false }))).filter(o => Date.parse(o.inicia_em) <= t && (!o.termina_em || Date.parse(o.termina_em) > t));
      },
      eqPedidos: () => ok(sb.from('pedidos').select().order('criado_em', { ascending: false }).limit(300)),
      eqSalvarPedido: p => ok(p.id ? sb.from('pedidos').update(p).eq('id', p.id) : sb.from('pedidos').insert(p)),
      eqOfertas: () => ok(sb.from('ofertas').select().order('criado_em', { ascending: false })),
      eqSalvarOferta: o => ok(sb.from('ofertas').insert(o)),
      eqApagarOferta: id => ok(sb.from('ofertas').delete().eq('id', id)),
      vivo: { ler: () => ls.get(uid + ':vivo'), gravar: v => ls.set(uid + ':vivo', v), limpar: () => ls.del(uid + ':vivo') }
    };
  }

  /* -------------------------------------------------------- Demonstração */
  function local() {
    const dia = (n, h = 6) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 12, 0, 0); return d; };
    const iso = (n, h) => dia(n, h).toISOString(), data = n => { const d = dia(n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const semente = () => {
      const c = (n, km, pace, tipo = 'corrida', modo = 'esteira') => ({
        id: uuid(), tipo, modo, inicio: iso(n), duracao_ms: Math.round(km * pace * 1000), distancia_m: km * 1000, calorias: Math.round(km * 75), esforco: 3, notas: '',
        parciais: Array.from({ length: Math.floor(km) }, (_, i) => ({ km: i + 1, ms: (pace + (i % 3 - 1) * 7) * 1000 })), detalhes: {}, rota: null
      });
      return {
        perfil: { nome: '', telefone: '', peso_kg: 72, meta_km: 15, equipe: true },
        treinos: [c(0, 5.2, 338), {
          id: uuid(), tipo: 'musculacao', modo: 'series', inicio: iso(1, 19), duracao_ms: 3120000, distancia_m: 0, calorias: 312, esforco: 4, notas: '', parciais: [], rota: null,
          detalhes: { exercicios: [{ nome: 'Agachamento livre', series: [{ kg: 60, reps: 10 }, { kg: 70, reps: 8 }, { kg: 70, reps: 8 }] }, { nome: 'Leg press', series: [{ kg: 160, reps: 12 }, { kg: 160, reps: 12 }] }] }
        }, c(2, 4, 351), c(4, 8.1, 347), c(7, 6, 355), c(9, 3.4, 640, 'caminhada')],
        pedidos: [{
          id: uuid(), os: '90001', codigo: 'EXEMPLO1', cliente: 'Time Exemplo FC', descricao: 'Uniforme completo de futebol, camisa e short', pecas: 24, etapa: 'costura', previsao: data(-6), recado: 'Sua arte foi aprovada e as peças já saíram da impressão.', rastreio: null, criado_em: iso(11), atualizado_em: iso(0),
          pedido_historico: [['confirmado', 11], ['arte', 10], ['grade', 7], ['impressao', 4], ['costura', 1]].map(([etapa, n]) => ({ etapa, em: iso(n, 14) })), meu: true
        }, { id: uuid(), os: '90002', codigo: 'EXEMPLO2', cliente: 'Corrida Exemplo', descricao: 'Camisas dry fit de corrida', pecas: 60, etapa: 'arte', previsao: data(-15), recado: null, rastreio: null, criado_em: iso(3), atualizado_em: iso(1), pedido_historico: [{ etapa: 'confirmado', em: iso(3, 10) }, { etapa: 'arte', em: iso(1, 15) }] }],
        ofertas: [{ id: uuid(), titulo: 'Camisa de corrida com seu nome', descricao: 'Oferta de exemplo: clientes do app veem a campanha antes de ela ir para as redes.', cupom: 'APPEXEMPLO', link: null, inicia_em: iso(1), termina_em: iso(-5, 23), criado_em: iso(1) },
        { id: uuid(), titulo: 'Uniforme novo para o time', descricao: 'Oferta de exemplo: condição para fechar o kit completo da temporada.', cupom: null, link: null, inicia_em: iso(2), termina_em: null, criado_em: iso(2) }]
      };
    };
    const nova = () => { const s = semente(); if (C.teste) { s.treinos = []; s.perfil.peso_kg = null; } return s; };
    let d = ls.get('demo') || nova(), avisa = () => { };
    const grava = () => ls.set('demo', d), user = () => ls.get('demo:on') ? { id: 'demo', email: 'demonstração' } : null;
    const entra = nome => { if (nome) d.perfil.nome = nome; if (!d.perfil.nome) d.perfil.nome = 'Atleta'; grava(); ls.set('demo:on', 1); avisa('SIGNED_IN', user()); };
    return {
      demo: true,
      aoMudarSessao(f) { avisa = f; setTimeout(() => f('INITIAL_SESSION', user())); },
      async entrar() { entra(); }, async cadastrar(nome) { entra(nome); return true; },
      async esqueci() { }, async novaSenha() { },
      async sair() { ls.del('demo:on'); avisa('SIGNED_OUT', null); },
      async excluirConta() { ls.del('demo'); ls.del('demo:on'); d = nova(); avisa('SIGNED_OUT', null); },
      async perfil() { return d.perfil; }, async salvarPerfil(p) { Object.assign(d.perfil, p); grava(); },
      async treinos() { return [...d.treinos].sort((a, b) => b.inicio.localeCompare(a.inicio)); },
      async rota(id) { return d.treinos.find(t => t.id === id)?.rota; },
      async salvarTreino(t) { d.treinos.push(t); grava(); return true; },
      async apagarTreino(id) { d.treinos = d.treinos.filter(t => t.id !== id); grava(); },
      async pedidos() { return d.pedidos.filter(p => p.meu); },
      async vincular(os, c) { const p = d.pedidos.find(p => p.os === os.trim() && p.codigo === c.trim().toUpperCase()); if (!p) return 'nao_encontrado'; p.meu = true; grava(); return 'ok'; },
      async desvincular(id) { d.pedidos.find(p => p.id === id).meu = false; grava(); },
      async ofertas() { return d.ofertas.filter(o => !o.termina_em || Date.parse(o.termina_em) > Date.now()); },
      async eqPedidos() { return d.pedidos; },
      async eqSalvarPedido(p) {
        const a = d.pedidos.find(x => x.id === p.id), em = new Date().toISOString();
        if (a) { if (p.etapa && p.etapa !== a.etapa) a.pedido_historico.push({ etapa: p.etapa, em }); Object.assign(a, p, { atualizado_em: em }); }
        else {
          if (d.pedidos.some(x => x.os === p.os)) throw new Error('Já existe um pedido com essa OS.');
          d.pedidos.unshift({ id: uuid(), codigo: uuid().slice(0, 8).toUpperCase(), criado_em: em, atualizado_em: em, pedido_historico: [{ etapa: p.etapa, em }], ...p });
        } grava();
      },
      async eqOfertas() { return d.ofertas; },
      async eqSalvarOferta(o) { d.ofertas.unshift({ id: uuid(), criado_em: new Date().toISOString(), inicia_em: new Date().toISOString(), ...o }); grava(); },
      async eqApagarOferta(id) { d.ofertas = d.ofertas.filter(o => o.id !== id); grava(); },
      vivo: { ler: () => ls.get('demo:vivo'), gravar: v => ls.set('demo:vivo', v), limpar: () => ls.del('demo:vivo') }
    };
  }
  self.Dados = demo ? local() : nuvem();
  self.Dados.uuid = uuid;
  self.Dados.teste = demo && !!C.teste;
})();
