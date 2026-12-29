/* Telas do app Master Sportwear */
{
  const { Treino, calorias, fmt } = Motor, D = Dados;
  const $ = (s, r = document) => r.querySelector(s), tela = $('#tela'), abas = $('#abas'), folha = $('#folha');
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (d, x = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`;

  const TIPOS = {
    corrida: ['Corrida', '<circle cx="15" cy="4" r="2"/><path d="M8 9l4-2 3 3 3 1M12 7l-2 6 4 3-1 6M10 13l-2 4H4"/>'],
    caminhada: ['Caminhada', '<circle cx="12" cy="4" r="2"/><path d="M12 8v6l3 7M12 14l-3 7M12 9l-4 4M12 9l4 3"/>'],
    bike: ['Bike', '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8H6M15 8V5h2"/>'],
    musculacao: ['Musculação', '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>'],
    funcional: ['Funcional', '<path d="M9 8a3 3 0 1 1 6 0M8 9h8l2 5a6 6 0 1 1-12 0z"/>'],
    futebol: ['Futebol', '<circle cx="12" cy="12" r="9"/><path d="M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M20.500 10L16 11M17 19l-2.500-3.500M7 19l2.500-3.500M3.500 10L8 11"/>'],
    volei: ['Vôlei', '<circle cx="12" cy="12" r="9"/><path d="M12 12c0-4 2-7 5-8M12 12c-4 2-7 1-9-1M12 12c3 2 4 5 3 9"/>'],
    basquete: ['Basquete', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M6 5c3 4 3 10 0 14M18 5c-3 4-3 10 0 14"/>'],
    luta: ['Luta', '<path d="M6 11V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v5a5 5 0 0 1-3 4H8a2 2 0 0 1-2-2zM8 16v4h8v-4M6 11h5"/>'],
    outro: ['Outro', '<circle cx="12" cy="13" r="8"/><path d="M12 13V8M9 2h6"/>']
  };
  const tIcone = t => ic(TIPOS[t][1]);
  const comKm = t => t === 'corrida' || t === 'caminhada' || t === 'bike';
  const ETAPAS = [['confirmado', 'Pedido confirmado'], ['arte', 'Criação da arte'], ['grade', 'Conferência e grade'], ['impressao', 'Impressão'], ['costura', 'Costura'], ['acabamento', 'Acabamento'], ['pronto', 'Pronto'], ['entregue', 'Entregue']];
  const eIdx = e => ETAPAS.findIndex(x => x[0] === e);
  const EXERCICIOS = ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Levantamento terra', 'Supino reto', 'Supino inclinado', 'Crucifixo', 'Puxada na frente', 'Remada curvada', 'Desenvolvimento de ombro', 'Elevação lateral', 'Rosca direta', 'Tríceps na polia', 'Panturrilha em pé', 'Abdominal'];
  const ESFORCO = ['Leve', 'Bom', 'Médio', 'Forte', 'Máximo'];

  const S = { user: null, perfil: null, v: null, treinos: [], tipo: 'corrida', modo: 'gps', voz: true, simular: D.demo && !D.teste };
  const dt = (iso, o) => new Date(iso).toLocaleString('pt-BR', o);
  const dataLonga = iso => dt(iso, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + dt(iso, { hour: '2-digit', minute: '2-digit' });
  const dataDia = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); };
  const numero = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) ? n : null; };
  const nomeTreino = t => TIPOS[t.tipo][0] + (t.modo === 'esteira' ? (t.tipo === 'bike' ? ' ergométrica' : ' na esteira') : '');
  const velOuPace = (tipo, s) => tipo === 'bike' ? (s ? (3600 / s).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '--') : fmt.pace(s);
  const unid = tipo => tipo === 'bike' ? 'km/h' : 'min/km';

  let tAviso; function aviso(m) { const a = $('#aviso'); a.textContent = m; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3500); }

  /* ---- folha de baixo: formulários e confirmações ---- */
  let resolveFolha;
  function abreFolha(html) { folha.innerHTML = `<form novalidate role="dialog" aria-modal="true">${html}</form>`; folha.hidden = false; (folha.querySelector('input,textarea,select') || folha.querySelector('button')).focus(); return new Promise(r => resolveFolha = r); }
  function fechaFolha(v) { folha.hidden = true; folha.innerHTML = ''; const r = resolveFolha; resolveFolha = null; r && r(v); }
  folha.addEventListener('click', e => { if (e.target === folha || e.target.closest('[data-nao]')) fechaFolha(null); });
  folha.addEventListener('submit', e => { e.preventDefault(); fechaFolha(Object.fromEntries(new FormData(e.target))); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !folha.hidden) fechaFolha(null); });
  const confirma = (t, p, sim) => abreFolha(`<h2>${h(t)}</h2><p>${h(p)}</p><button class="bt">${h(sim)}</button><button type="button" class="bt v" data-nao>Voltar</button>`);

  /* ---- navegação (o botão voltar do Android funciona) ---- */
  let vez = 0;
  const RAIZ = ['inicio', 'treinar', 'pedidos', 'ofertas', 'perfil'];
  function ir(v, arg, troca) { history[troca ? 'replaceState' : 'pushState']({ v, id: arg?.id }, ''); mostra(v, arg); }
  addEventListener('popstate', e => {
    if (vivo) { history.pushState({ v: 'vivo' }, ''); aviso('Pause e finalize o treino para sair desta tela.'); return; }
    if (!S.user) return;
    const v = e.state?.v || 'inicio';
    if (v === 'treino') { const t = S.treinos.find(t => t.id === e.state.id); return t ? mostra(v, t) : mostra('inicio'); }
    mostra(VIEWS[v] ? v : 'inicio');
  });
  async function mostra(v, arg) {
    const n = ++vez; S.v = v; mapaFora();
    tela.className = ''; abas.hidden = false; scrollTo(0, 0);
    abas.innerHTML = '<div>' + [['inicio', 'Início', '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'], ['pedidos', 'Pedidos', '<path d="M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z"/>'], ['treinar', 'Treinar', '<circle cx="12" cy="13" r="8"/><path d="M12 13l3-4M9 2h6"/>'], ['ofertas', 'Ofertas', '<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>'], ['perfil', 'Perfil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>']]
      .map(([k, t, d]) => `<button data-ir="${k}" ${k === v ? 'aria-current="page"' : ''}>${ic(d)}${t}</button>`).join('') + '</div>';
    try { await VIEWS[v](arg, () => n === vez); }
    catch (e) { if (n === vez) tela.innerHTML = `<section><div class="vazio"><h2>Não carregou</h2><p>${h(e.message)}</p><button class="bt" data-ir="${RAIZ.includes(v) ? v : 'inicio'}">Tentar de novo</button></div></section>`; }
  }
  const topo = (t, sub = '', volta) => `<header class="topo">${volta ? `<button class="volta" data-voltar>${ic('<path d="M15 5l-7 7 7 7"/>', 'width="22" height="22"')}Voltar</button>` : ''}<h1>${h(t)}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;

  /* ---- entrada ---- */
  function porta(q = 'entrar', msg = '') {
    S.v = 'porta'; vez++; mapaFora(); abas.hidden = true; tela.className = 'cheia';
    const F = {
      entrar: ['Entrar', `<label>E-mail<input name="email" type="email" autocomplete="email" required></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>`, `<button type="button" class="lk" data-porta="criar">Criar minha conta</button><button type="button" class="lk" data-porta="esqueci">Esqueci a senha</button>`, 'Entrar'],
      criar: ['Criar conta', `<label>Nome<input name="nome" autocomplete="name" required maxlength="120"></label><label>WhatsApp (opcional)<input name="telefone" type="tel" autocomplete="tel" maxlength="30"></label><label>E-mail<input name="email" type="email" autocomplete="email" required></label><label>Senha (8 caracteres ou mais)<input name="senha" type="password" autocomplete="new-password" minlength="8" required></label>`, `<button type="button" class="lk" data-porta="entrar">Já tenho conta</button>`, 'Criar conta'],
      esqueci: ['Recuperar senha', `<label>E-mail da sua conta<input name="email" type="email" autocomplete="email" required></label>`, `<button type="button" class="lk" data-porta="entrar">Voltar para entrar</button>`, 'Enviar link'],
      nova: ['Criar nova senha', `<label>Nova senha (8 caracteres ou mais)<input name="senha" type="password" autocomplete="new-password" minlength="8" required></label>`, '', 'Salvar senha']
    }[q];
    tela.innerHTML = `<div class="porta"><header><img src="img/escudo.png" alt="Master Sportwear"></header><form novalidate data-q="${q}"><h1>${F[0]}</h1>
      ${D.demo ? `<p class="nota">${D.teste ? 'Versão de teste: ainda sem contas. Tudo fica só neste celular. Não digite sua senha; toque em “Ver o app”.' : 'Demonstração: ainda não há contas de verdade. Não digite sua senha; toque em “Ver o app”.'}</p>` : ''}
      ${msg ? `<p class="nota">${h(msg)}</p>` : ''}<p class="erro" role="alert"></p>${D.demo ? '<button type="button" class="bt p" data-demo style="margin-bottom:18px">Ver o app</button>' : ''}${F[1]}<button class="bt">${F[3]}</button><div class="troca">${F[2]}</div></form></div>`;
  }
  tela.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, q = f.dataset.q; if (!q) return;
    const er = $('.erro', f), b = $('.bt:not([data-demo])', f), v = Object.fromEntries(new FormData(f)); er.textContent = '';
    if (v.email !== undefined && !/^\S+@\S+\.\S+$/.test(v.email.trim())) return er.textContent = 'Confira o e-mail digitado.';
    if (v.nome !== undefined && !v.nome.trim()) return er.textContent = 'Digite seu nome.';
    if (v.senha !== undefined && (q === 'entrar' ? !v.senha : v.senha.length < 8)) return er.textContent = q === 'entrar' ? 'Digite sua senha.' : 'A senha precisa de pelo menos 8 caracteres.';
    b.disabled = true;
    try {
      const em = v.email?.trim();
      if (q === 'entrar') await D.entrar(em, v.senha);
      if (q === 'criar' && !await D.cadastrar(v.nome.trim(), v.telefone.trim(), em, v.senha)) return porta('entrar', 'Conta criada. Abra o link que enviamos para ' + em + ' e depois entre aqui.');
      if (q === 'esqueci') { await D.esqueci(em); return porta('entrar', 'Se ' + em + ' tiver conta, o link para trocar a senha chega em alguns minutos.'); }
      if (q === 'nova') { await D.novaSenha(v.senha); S.trocando = false; aviso('Senha trocada'); entrou(S.user); }
    } catch (x) { er.textContent = x.message; } finally { b.disabled = false; }
  });
  async function entrou(u) {
    S.user = u;
    try { S.perfil = await D.perfil(); } catch { S.perfil = { nome: '', meta_km: 15 }; }
    history.replaceState({ v: 'inicio' }, ''); // também tira os códigos de confirmação do endereço
    if (/access_token|error=|[?&]code=/.test(location.href)) history.replaceState({ v: 'inicio' }, '', location.pathname);
    await mostra('inicio'); recupera();
  }
  D.aoMudarSessao((ev, u) => {
    if (ev === 'PASSWORD_RECOVERY') { S.trocando = true; S.user = u; return porta('nova'); }
    if (S.trocando) return;
    if (!u) { if (S.user || S.v !== 'porta') { S.user = null; if (vivo) largaVivo(); porta('entrar', /error=/.test(location.hash) ? 'Este link venceu ou já foi usado. Peça outro.' : ''); } return; }
    if (S.user?.id !== u.id) entrou(u); // renovação de sessão não troca de tela
  });

  /* ---- telas ---- */
  const inicioSemana = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const linhaTreino = t => `<button class="item" data-treino="${h(t.id)}">${tIcone(t.tipo)}<span><b>${nomeTreino(t)}</b><span class="sub">${dt(t.inicio, { weekday: 'short', day: 'numeric', month: 'short' })}, ${t.distancia_m ? fmt.tempo(t.duracao_ms) + ', ' + velOuPace(t.tipo, t.duracao_ms / t.distancia_m) + ' ' + unid(t.tipo) : (t.calorias ? 'cerca de ' + t.calorias + ' kcal' : 'treino livre')}${t.pendente ? ', aguardando internet' : ''}</span></span><span class="n">${t.distancia_m ? fmt.km(t.distancia_m) + ' km' : fmt.tempo(t.duracao_ms)}</span></button>`;
  const cartaoPedido = p => { const i = eIdx(p.etapa); return `<button class="pd" data-pedido="${h(p.id)}"><span class="linha"><h3>OS ${h(p.os)}</h3><b>${ETAPAS[i][1]}</b></span><span class="sub">${h(p.descricao)}</span><span class="passos">${ETAPAS.map((_, k) => `<i class="${k <= i ? 'f' : ''}"></i>`).join('')}</span><span class="sub">${p.previsao && i < 6 ? 'Previsão de entrega: ' + dataDia(p.previsao) : i === 6 ? 'Pronto para você' : i === 7 ? 'Pedido entregue' : 'Previsão ainda não definida'}</span></button>`; };

  const VIEWS = {
    async inicio(_, vale) {
      const [ts, ps] = await Promise.all([D.treinos(), D.pedidos().catch(() => null)]); if (!vale()) return;
      S.treinos = ts; const ini = inicioSemana(), dias = Array(7).fill(0); let ms = 0, n = 0;
      for (const t of ts) { const d = new Date(t.inicio); if (d < ini) continue; n++; ms += t.duracao_ms; if (t.tipo !== 'bike') dias[(d.getDay() + 6) % 7] += t.distancia_m / 1000; }
      const km = dias.reduce((a, b) => a + b, 0), mx = Math.max(3, ...dias), meta = S.perfil.meta_km, hoje = (new Date().getDay() + 6) % 7, abertos = (ps || []).filter(p => p.etapa !== 'entregue');
      tela.innerHTML = `<header class="topo"><div class="linha"><p><b>Olá, ${h((S.perfil.nome || 'atleta').split(' ')[0])}</b></p><img src="img/simbolo-preto.png" alt="Master Sportwear" height="34"></div>
        <p style="margin-top:14px">Correndo e caminhando nesta semana</p><div class="n big">${fmt.km(km * 1000, 1)}<small>km</small></div>
        <div class="semana">${dias.map((k, i) => `<div class="${i === hoje ? 'hj' : ''}">${k ? fmt.km(k * 1000, 1) : ''}<i style="height:${Math.round(k / mx * 56)}px"></i><span>${'STQQSSD'[i]}</span></div>`).join('')}</div>
        <div class="meta"><i style="width:${Math.min(100, km / meta * 100)}%"></i></div><p>${km >= meta ? 'Meta da semana batida' : 'Faltam ' + fmt.km((meta - km) * 1000, 1) + ' km para a meta de ' + fmt.km(meta * 1000, 0) + ' km'}</p><p><b>${n} ${n === 1 ? 'treino' : 'treinos'}, ${fmt.tempo(ms)}</b> de atividade</p></header>
        ${D.demo ? `<section style="padding-top:16px"><p class="nota" style="margin:0">${D.teste ? 'Versão de teste: seus treinos são reais e ficam só neste celular. Pedidos e ofertas são exemplos.' : 'Treinos, pedidos e ofertas desta tela são exemplos.'}</p></section>` : ''}
        ${abertos.length ? `<section><h2>Seu pedido</h2>${abertos.slice(0, 2).map(cartaoPedido).join('')}</section>` : ''}
        <section><div class="linha"><h2>Últimos treinos</h2>${ts.length > 4 ? '<button class="lk" data-ir="historico">Ver todos</button>' : ''}</div>${ts.length ? ts.slice(0, 4).map(linhaTreino).join('') : '<div class="vazio"><h3>Seu primeiro treino começa aqui</h3><p>Corra na rua com GPS ou marque a esteira.</p><button class="bt" data-ir="treinar">Treinar agora</button></div>'}</section>`;
      S.pedidos = ps || [];
    },
    async historico(_, vale) {
      const ts = await D.treinos(); if (!vale()) return; S.treinos = ts;
      const grupos = {}; ts.forEach(t => (grupos[dt(t.inicio, { month: 'long', year: 'numeric' })] ||= []).push(t));
      const cor = ts.filter(t => t.tipo === 'corrida' && t.distancia_m >= 1000), melhor = Math.min(...ts.filter(t => t.tipo === 'corrida').flatMap(t => t.parciais.map(p => p.ms))), longa = Math.max(0, ...cor.map(t => t.distancia_m));
      tela.innerHTML = topo('Todos os treinos', '', 1) + (cor.length ? `<section class="claro"><h2>Seus recordes na corrida</h2><div class="tres" style="grid-template-columns:1fr 1fr"><div><div class="n">${fmt.km(longa)} km</div><span>maior distância</span></div>${isFinite(melhor) ? `<div><div class="n">${fmt.tempo(melhor)}</div><span>km mais rápido</span></div>` : ''}</div></section>` : '')
        + Object.entries(grupos).map(([m, l]) => `<section><h2>${m[0].toUpperCase() + m.slice(1)}</h2>${l.map(linhaTreino).join('')}</section>`).join('');
    },
    treinar() {
      const km = comKm(S.tipo), bike = S.tipo === 'bike';
      tela.innerHTML = topo('Treinar') + `<section style="padding-top:18px"><div class="tipos">${Object.entries(TIPOS).map(([k, [n]]) => `<button data-tipo="${k}" aria-pressed="${k === S.tipo}">${tIcone(k)}${n}</button>`).join('')}</div>
        ${km ? `<div class="seg"><button data-modo="gps" aria-pressed="${S.modo === 'gps'}">Na rua, com GPS</button><button data-modo="esteira" aria-pressed="${S.modo === 'esteira'}">${bike ? 'Ergométrica' : 'Na esteira'}</button></div>` : ''}
        <button class="anel" data-comecar aria-label="Começar ${TIPOS[S.tipo][0]}"><svg viewBox="54 0 1243 846" aria-hidden="true"><path class="asa" d="M141 342H320V504H54zM1297 342H1030V504H1211z"/><circle class="asa" cx="676" cy="423" r="423"/><circle cx="676" cy="423" r="345" fill="#111"/><text x="676" y="468" text-anchor="middle">Começar</text></svg></button>
        <p class="sub" style="text-align:center;margin-top:10px">${km ? S.modo === 'gps' ? 'Mantenha o app aberto e a tela ligada. Com a tela bloqueada, o celular corta o GPS do navegador.' : 'Informe a velocidade do painel. A distância e o pace correm sozinhos.' : S.tipo === 'musculacao' ? 'Marque carga e repetições de cada série, com descanso cronometrado.' : 'Cronômetro com pausa. No final você anota como foi.'}</p>
        ${km ? `<label class="ch"><input type="checkbox" id="voz" ${S.voz ? 'checked' : ''}>Avisar por voz a cada quilômetro</label>` : ''}
        ${km && S.modo === 'gps' && D.demo && !D.teste ? `<label class="ch"><input type="checkbox" id="simular" ${S.simular ? 'checked' : ''}>Simular um percurso, 10 vezes mais rápido (só na demonstração)</label>` : ''}</section>`;
    },
    async treino(t, vale) {
      const km = t.distancia_m > 0;
      tela.innerHTML = `<div class="det">${topo(nomeTreino(t), h(dataLonga(t.inicio)), 1)}<div id="mapa" class="mapa" hidden></div><section class="claro">${numeros(t)}</section>${parciaisHtml(t)}${exHtml(t)}
        ${t.notas || t.esforco ? `<section><h2>Como foi</h2><p>${t.esforco ? 'Esforço: ' + ESFORCO[t.esforco - 1].toLowerCase() + '. ' : ''}${h(t.notas)}</p></section>` : ''}
        <section><button class="bt" data-imagem="${h(t.id)}">Compartilhar treino</button><button class="bt x" data-apagar="${h(t.id)}">Apagar treino</button></section></div>`;
      if (km && t.modo === 'gps') {
        const r = await D.rota(t.id).catch(() => null); if (!vale()) return;
        t._rota = r; if (r?.length) { $('#mapa').hidden = false; mapaRota(r); }
      }
    },
    async pedidos(_, vale) {
      const ps = await D.pedidos(); if (!vale()) return; S.pedidos = ps;
      tela.innerHTML = topo('Meus pedidos') + `<section>${ps.map(cartaoPedido).join('') || '<div class="vazio"><h3>Acompanhe seu uniforme</h3><p>Use o número da OS e o código que a Master enviou. Todo o time pode acompanhar com o mesmo código.</p></div>'}<button class="bt ${ps.length ? 'v' : ''}" data-vincular style="margin-top:16px">Adicionar pedido</button></section>`;
    },
    async pedido(arg, vale) {
      if (!S.pedidos?.some(p => p.id === arg?.id)) return ir('pedidos', null, true);
      const p = S.pedidos.find(p => p.id === arg.id), i = eIdx(p.etapa), quando = {}; p.pedido_historico.forEach(x => { if (!quando[x.etapa] || x.em > quando[x.etapa]) quando[x.etapa] = x.em; });
      tela.innerHTML = topo('OS ' + p.os, h(p.cliente), 1) + `<section><h2>${ETAPAS[i][1]}</h2><p>${h(p.descricao)}${p.pecas ? ', ' + p.pecas + ' peças' : ''}</p>${p.previsao && i < 7 ? `<p style="margin-top:8px"><b>Previsão de entrega: ${dataDia(p.previsao)}</b></p>` : ''}${p.rastreio ? `<p>Código de rastreio: <b>${h(p.rastreio)}</b></p>` : ''}${p.recado ? `<p class="nota" style="margin:14px 0 0;font-size:16px"><b>Recado da Master:</b> ${h(p.recado)}</p>` : ''}
        <ol class="et">${ETAPAS.map(([k, n], j) => `<li class="${j <= i ? 'f' : ''} ${j === i ? 'a' : ''}"><span>${n}</span><span>${j <= i && quando[k] ? dt(quando[k], { day: '2-digit', month: '2-digit' }) : ''}</span></li>`).join('')}</ol>
        <p class="sub">Para o time acompanhar junto: OS ${h(p.os)}, código ${h(p.codigo)}</p><button class="bt x" data-desvincular="${h(p.id)}">Tirar da minha lista</button></section>`;
    },
    async ofertas(_, vale) {
      const os = await D.ofertas(); if (!vale()) return;
      tela.innerHTML = topo('Ofertas', 'Quem tem o app vê primeiro.') + `<section style="padding-top:10px">${os.map(o => `<article class="of"><h2>${h(o.titulo)}</h2><p>${h(o.descricao)}</p>${o.cupom ? `<button class="cupom" data-cupom="${h(o.cupom)}">${h(o.cupom)} <span style="font-weight:400">copiar</span></button>` : ''}${o.link && /^https:\/\//.test(o.link) ? `<div><a href="${h(o.link)}" target="_blank" rel="noopener">Ver oferta</a></div>` : ''}<div class="sub" style="color:inherit;margin-top:10px">${o.termina_em ? 'Vale até ' + dt(o.termina_em, { day: 'numeric', month: 'long' }) : 'Por tempo limitado'}</div></article>`).join('') || '<div class="vazio"><h3>Nenhuma oferta aberta agora</h3><p>Quando a próxima sair, ela aparece aqui.</p></div>'}</section>`;
    },
    perfil() {
      const p = S.perfil;
      tela.innerHTML = topo(p.nome || 'Meu perfil', D.demo ? '' : h(S.user.email)) + `<section><form id="fperfil"><label>Nome<input name="nome" value="${h(p.nome)}" maxlength="120"></label><label>WhatsApp<input name="telefone" type="tel" value="${h(p.telefone)}" maxlength="30"></label>
        <div class="duas"><label>Meta por semana (km)<input name="meta_km" inputmode="decimal" value="${h(String(p.meta_km).replace('.', ','))}"></label><label>Peso (kg, opcional)<input name="peso_kg" inputmode="decimal" value="${h(String(p.peso_kg ?? '').replace('.', ','))}"></label></div><p class="sub" style="margin-bottom:14px">O peso serve só para estimar as calorias.</p><button class="bt p">Salvar</button></form>
        ${p.equipe ? '<button class="bt" data-ir="equipe" style="margin-top:12px">Área da equipe Master</button>' : ''}<button class="bt v" data-sair style="margin-top:12px">Sair</button></section>
        <section><h2>Seus dados</h2><p>Só você vê seus treinos e percursos. A equipe Master vê os pedidos, não os treinos. A imagem compartilhada mostra o desenho do percurso, sem o mapa.</p><button class="bt x" data-excluir>Excluir minha conta</button></section>`;
      $('#fperfil').onsubmit = async e => {
        e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), meta = numero(v.meta_km), peso = v.peso_kg.trim() ? numero(v.peso_kg) : null;
        if (!(meta >= 1 && meta <= 500)) return aviso('A meta deve ficar entre 1 e 500 km.');
        if (peso !== null && !(peso >= 20 && peso <= 350)) return aviso('Confira o peso.');
        const n = { nome: v.nome.trim(), telefone: v.telefone.trim() || null, meta_km: meta, peso_kg: peso };
        try { await D.salvarPerfil(n); Object.assign(S.perfil, n); aviso('Perfil salvo'); } catch (x) { aviso(x.message); }
      };
    },
    async equipe(_, vale) {
      if (!S.perfil.equipe) return ir('perfil', null, true);
      const [ps, os] = await Promise.all([D.eqPedidos(), D.eqOfertas()]); if (!vale()) return; S.eq = ps;
      const lista = q => ps.filter(p => !q || (p.os + ' ' + p.cliente).toLowerCase().includes(q.toLowerCase())).slice(0, 60).map(p => `<div style="border-bottom:1px solid var(--lin);padding:14px 0"><div class="linha"><h3>OS ${h(p.os)}</h3><button class="lk" data-eqeditar="${h(p.id)}">Editar</button></div><p>${h(p.cliente)}</p><label style="margin:8px 0">Etapa<select data-etapa="${h(p.id)}">${ETAPAS.map(([k, n]) => `<option value="${k}" ${k === p.etapa ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="lk" data-convite="${h(p.id)}">Copiar convite para o cliente</button></div>`).join('') || '<p class="vazio">Nenhum pedido encontrado.</p>';
      tela.innerHTML = topo('Área da equipe', 'Pedidos e ofertas que o cliente vê', 1) + `<section><div class="linha"><h2>Pedidos</h2><button class="lk" data-eqeditar="">Novo pedido</button></div><label style="margin:8px 0 0">Buscar OS ou cliente<input id="busca" type="search"></label><div id="eql">${lista('')}</div></section>
        <section><div class="linha"><h2>Ofertas</h2><button class="lk" data-novaoferta>Nova oferta</button></div>${os.map(o => `<div class="linha" style="border-bottom:1px solid var(--lin);padding:10px 0"><span><b>${h(o.titulo)}</b><br><span class="sub">${o.termina_em ? (Date.parse(o.termina_em) < Date.now() ? 'Encerrada em ' : 'Até ') + dt(o.termina_em, { day: '2-digit', month: '2-digit' }) : 'Sem data de fim'}</span></span><button class="lk" data-apagaoferta="${h(o.id)}">Apagar</button></div>`).join('') || '<p class="sub">Nenhuma oferta publicada.</p>'}</section>`;
      $('#busca').oninput = e => $('#eql').innerHTML = lista(e.target.value.trim());
    }
  };
  tela.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'voz') S.voz = t.checked;
    if (t.id === 'simular') S.simular = t.checked;
    if (t.dataset.etapa) try { await D.eqSalvarPedido({ id: t.dataset.etapa, etapa: t.value }); const p = S.eq.find(p => p.id === t.dataset.etapa); p.etapa = t.value; aviso('OS ' + p.os + ': ' + ETAPAS[eIdx(t.value)][1]); } catch (x) { aviso(x.message); mostra('equipe'); }
  });

  const numeros = t => {
    const s = t.distancia_m ? t.duracao_ms / t.distancia_m : null, v = t.detalhes?.exercicios ? t.detalhes.exercicios.reduce((n, x) => n + x.series.reduce((m, y) => m + y.kg * y.reps, 0), 0) : 0;
    const c = []; if (t.distancia_m) c.push([fmt.km(t.distancia_m), 'km']); c.push([fmt.tempo(t.duracao_ms), 'tempo']); if (s) c.push([velOuPace(t.tipo, s), t.tipo === 'bike' ? 'km/h médio' : 'pace médio']);
    if (v) c.push([v.toLocaleString('pt-BR'), 'kg levantados']); if (t.calorias) c.push([t.calorias, 'kcal, estimativa']); if (t.detalhes?.inclinacao) c.push([t.detalhes.inclinacao + '%', 'inclinação']);
    return `<div class="tres" style="margin:0">${c.map(([a, b]) => `<div><div class="n">${a}</div><span>${b}</span></div>`).join('')}</div>`;
  };
  const parciaisHtml = t => { if (!t.parciais.length) return ''; const mx = Math.max(...t.parciais.map(p => p.ms)); return `<section><h2>Por quilômetro</h2>${t.parciais.map(p => `<div class="km-l"><span>km ${p.km}</span><div><i style="width:${Math.max(8, p.ms / mx * 100)}%"></i></div><span class="n">${fmt.tempo(p.ms)}</span></div>`).join('')}</section>`; };
  const seriesT = x => x.series.length ? `<table>${x.series.map((s, i) => `<tr><td>Série ${i + 1}</td><td>${s.kg ? String(s.kg).replace('.', ',') + ' kg × ' : ''}${s.reps} rep.</td></tr>`).join('')}</table>` : '';
  const exHtml = t => t.detalhes?.exercicios?.length ? `<section class="claro"><h2 style="margin-bottom:10px">Exercícios</h2>${t.detalhes.exercicios.map(x => `<div class="ex"><h3>${h(x.nome)}</h3>${seriesT(x)}</div>`).join('')}</section>` : '';

  /* ---- mapa ---- */
  let mapa, linha, eu, seguir = true;
  function mapaFora() { if (mapa) { mapa.remove(); mapa = linha = eu = null; } }
  function criaMapa(el, c, z) {
    mapa = L.map(el, { zoomControl: false, attributionControl: true }).setView(c, z); mapa.attributionControl.setPrefix('');
    if (!D.demo || D.teste) L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
    else mapa.attributionControl.addAttribution('Percurso de exemplo, sem ruas');
  }
  const risca = r => L.layerGroup([L.polyline(r, { color: '#111', weight: 9, interactive: false }), L.polyline(r, { color: '#ff6600', weight: 5, interactive: false })]).addTo(mapa);
  function mapaRota(r) { criaMapa($('#mapa'), r[0][0], 15); risca(r); mapa.fitBounds(L.polyline(r).getBounds(), { padding: [28, 28], maxZoom: 17 }); L.marker(r[0][0], { icon: L.divIcon({ className: 'eu', iconSize: [22, 22] }), alt: 'Início' }).addTo(mapa); }

  /* ---- treino ao vivo ---- */
  let vivo = null, R = {}; // R: relógio, GPS, trava de tela
  const agora = () => R.sim ? R.sim.t0 + (Date.now() - R.sim.t0) * 10 : Date.now();
  async function trava() { try { if (vivo && !document.hidden) R.lock = await navigator.wakeLock.request('screen'); } catch { } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (vivo) guarda(); return; }
    if (vivo) trava(); else if (S.user && ['pedidos', 'ofertas'].includes(S.v) && folha.hidden) mostra(S.v);
  });
  const guarda = () => { if (vivo) { vivo.salvoEm = agora(); D.vivo.gravar(vivo); } };
  function fala(m) { if (!S.voz || !self.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(m); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch { } }
  const falaTempo = ms => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return `${m} ${m === 1 ? 'minuto' : 'minutos'}${s % 60 ? ' e ' + s % 60 + ' segundos' : ''}`; };

  async function comecar() {
    const tipo = S.tipo, modo = comKm(tipo) ? S.modo : tipo === 'musculacao' ? 'series' : 'tempo';
    if (S.voz && self.speechSynthesis) try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { } // o iPhone só libera a voz depois de um toque
    vivo = new Treino({ tipo, modo, id: D.uuid() });
    if (modo === 'esteira') { vivo.vel = tipo === 'bike' ? 20 : tipo === 'caminhada' ? 5 : 8; }
    history.pushState({ v: 'vivo' }, ''); telaVivo(); trava();
    if (modo === 'gps') ligaGps(); // já aquece o sinal durante a contagem
    const c = document.createElement('div'); c.className = 'conta'; c.setAttribute('role', 'status'); document.body.append(c); const este = vivo;
    for (const n of [3, 2, 1]) { c.textContent = n; await new Promise(r => setTimeout(r, 800)); }
    c.remove(); if (vivo !== este) return;
    if (R.sim) { R.sim.t0 = Date.now(); R.sim.u = 0; }
    vivo.iniciar(agora()); navigator.vibrate?.(200); guarda(); controles();
  }
  function ligaGps() {
    desligaGps();
    if (S.simular && D.demo) {
      R.sim = { t0: Date.now(), k: 0, u: 0 }; sinal('bom', 'GPS simulado');
      R.simT = setInterval(() => {
        const t = agora(); if (!vivo?.rodando) { R.sim.u = t; return; }
        const s = (t - (R.sim.u || t)) / 1000; R.sim.u = t; R.sim.k += s * (vivo.tipo === 'bike' ? 7 : vivo.tipo === 'caminhada' ? 1.5 : 2.95 + .3 * Math.sin(t / 60000));
        const a = R.sim.k / 330, r = 330 * (1 + .22 * Math.sin(2 * a) + .1 * Math.cos(3 * a));
        chegou({ la: -23.5874 + r * Math.sin(a) / 111195, ln: -46.6576 + r * Math.cos(a) * 1.25 / 101900, acc: 6, t });
      }, 400); return;
    }
    if (!navigator.geolocation) return sinal('ruim', 'Este aparelho não tem GPS');
    sinal('', 'Procurando GPS');
    R.gps = navigator.geolocation.watchPosition(
      p => chegou({ la: p.coords.latitude, ln: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() }),
      e => sinal('ruim', e.code === 1 ? 'Localização bloqueada: libere nas configurações' : 'Sem sinal de GPS'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }
  function desligaGps() { if (R.gps != null) navigator.geolocation.clearWatch(R.gps); clearInterval(R.simT); R.gps = R.simT = R.sim = null; }
  function sinal(c, t) { const s = $('.sinal'); if (s) { s.className = 'sinal ' + c; s.textContent = t; } }
  function chegou(p) {
    if (!vivo) return; R.ultimo = Date.now();
    if (!R.sim) sinal(p.acc <= 15 ? 'bom' : 'ruim', p.acc <= 15 ? 'GPS bom' : p.acc <= 30 ? 'GPS razoável' : 'GPS fraco, ainda sem contar');
    const antes = vivo.parciais.length, r = vivo.ponto(p); novoKm(antes);
    if (!$('#mapa')) return;
    if (!mapa) { criaMapa($('#mapa'), [p.la, p.ln], 17); mapa.on('dragstart', () => seguir = false); }
    if (!eu) eu = L.marker([p.la, p.ln], { icon: L.divIcon({ className: 'eu', iconSize: [22, 22] }), alt: 'Você' }).addTo(mapa); else eu.setLatLng([p.la, p.ln]);
    if (seguir) mapa.panTo([p.la, p.ln], { animate: !R.sim });
    if (r === 'ok') desenhaVivo();
  }
  function desenhaVivo() { const r = vivo.rota(); if (!r.length) return; if (!linha) linha = risca(r); else linha.eachLayer(l => l.setLatLngs(r)); }
  function novoKm(antes) { for (const p of vivo.parciais.slice(antes)) { navigator.vibrate?.([200, 100, 200]); fala(`${p.km} ${p.km === 1 ? 'quilômetro' : 'quilômetros'}. Último em ${falaTempo(p.ms)}.`); aviso(`km ${p.km} em ${fmt.tempo(p.ms)}`); } }

  function telaVivo() {
    abas.hidden = true; tela.className = 'cheia'; vez++; S.v = 'vivo'; mapaFora(); seguir = true;
    const v = vivo, km = comKm(v.tipo);
    tela.innerHTML = `<div class="vivo"><div class="cab linha"><span>${nomeTreino(v)}</span>${v.modo === 'gps' ? '<span class="sinal">Procurando GPS</span>' : `<span>${new Date().toLocaleDateString('pt-BR')}</span>`}</div>
      ${v.modo === 'gps' ? '<div id="mapa" class="mapa"></div>' : v.modo === 'esteira' ? `<div class="pista"><svg viewBox="0 0 320 170" role="img" aria-label="Volta de 400 metros"><rect x="14" y="14" width="292" height="142" rx="71" fill="none" stroke="#4a4542" stroke-width="20"/><path id="volta" d="M160 14h75a71 71 0 0 1 0 142h-150a71 71 0 0 1 0-142z" fill="none" stroke="#ff6600" stroke-width="20" pathLength="400" stroke-dasharray="0 400"/><text x="160" y="80" fill="#fff" text-anchor="middle" font-family="SairaC" font-weight="800" font-size="34" id="voltaN">volta 1</text><text x="160" y="104" fill="#cfc8c3" text-anchor="middle" font-size="15">pista de 400 m</text></svg></div>` : ''}
      <div class="painel">${km ? '<div class="n km"><span id="vkm">0,00</span><small>km</small></div>' : '<div class="n km" id="vt">00:00</div>'}
      ${km ? `<div class="tres"><div><div class="n" id="vt">00:00</div><span>tempo</span></div><div><div class="n" id="vpa">--:--</div><span>${v.tipo === 'bike' ? 'km/h agora' : 'pace agora'}</span></div><div><div class="n" id="vpm">--:--</div><span>${v.tipo === 'bike' ? 'km/h médio' : 'pace médio'}</span></div></div>` : ''}</div>
      ${v.modo === 'esteira' ? `<div class="est"><button data-vel="-0.5" aria-label="Diminuir velocidade">−</button><div><div class="n" id="vv"></div><span>km/h no painel</span></div><button data-vel="0.5" aria-label="Aumentar velocidade">+</button>${v.tipo === 'bike' ? '' : `<button data-inc="-1" aria-label="Diminuir inclinação">−</button><div><div class="n" id="vi"></div><span>inclinação</span></div><button data-inc="1" aria-label="Aumentar inclinação">+</button>`}</div>` : ''}
      ${v.modo === 'series' ? '<div class="desc" id="desc" hidden></div><div class="lista" id="exs"></div>' : ''}
      <div class="ctl"></div></div>`;
    if (v.modo === 'series') pintaEx();
    controles(); tique(); clearInterval(R.tk); R.tk = setInterval(tique, 250); clearInterval(R.gd); R.gd = setInterval(guarda, 5000);
  }
  function controles() { const c = $('.ctl'); if (!c || !vivo) return; c.innerHTML = vivo.rodando ? '<button class="bt so" data-pausa>Pausar</button>' : vivo.inicio ? '<button class="bt" data-pausa>Continuar</button><button class="bt b" data-fim>Finalizar</button>' : ''; }
  function tique() {
    if (!vivo) return; const t = agora(), v = vivo, n = v.parciais.length; v.atualizar(t); if (v.modo === 'esteira') novoKm(n);
    const poe = (id, x) => { const e = document.getElementById(id); if (e && e.textContent !== x) e.textContent = x; };
    poe('vt', fmt.tempo(v.decorrido(t))); poe('vkm', fmt.km(v.dist)); poe('vpa', velOuPace(v.tipo, v.paceAgora(t))); poe('vpm', velOuPace(v.tipo, v.paceMedio(t)));
    poe('vv', v.vel.toLocaleString('pt-BR', { minimumFractionDigits: 1 })); poe('vi', v.incl + '%');
    if (v.modo === 'esteira') { $('#volta').setAttribute('stroke-dasharray', (v.dist % 400) + ' 400'); poe('voltaN', 'volta ' + (Math.floor(v.dist / 400) + 1)); }
    if (v.modo === 'gps' && v.rodando && !R.sim && R.ultimo && Date.now() - R.ultimo > 15000) sinal('ruim', 'Sem sinal de GPS');
    if (v.descanso) { const f = Math.ceil((v.descanso - Date.now()) / 1000), d = $('#desc'); if (f <= 0) { v.descanso = 0; d.hidden = true; navigator.vibrate?.([300, 100, 300]); aviso('Descanso acabou. Próxima série'); } else { d.hidden = false; if (!d.firstChild) d.innerHTML = '<span>Descanso</span><span class="n"></span><button class="lk" data-pulades style="color:inherit">Pular</button>'; $('.n', d).textContent = fmt.tempo(f * 1000); } }
  }
  function pintaEx() {
    const v = vivo; $('#exs').innerHTML = v.exercicios.map((x, i) => { const u = x.series[x.series.length - 1] || {}, a = i === v.exercicios.length - 1; return `<div class="ex"><h3>${h(x.nome)}</h3>${seriesT(x)}${a ? `<div class="serie"><label>Carga (kg)<input id="skg" inputmode="decimal" value="${h(String(u.kg ?? '').replace('.', ','))}"></label><label>Repetições<input id="sreps" inputmode="numeric" value="${h(u.reps ?? '')}"></label><button class="bt" data-serie>Série feita</button></div>` : ''}</div>`; }).join('') + `<button class="bt ${v.exercicios.length ? 'v' : ''}" data-exnovo style="color:var(--p)">${v.exercicios.length ? 'Próximo exercício' : 'Adicionar exercício'}</button>`;
  }
  function largaVivo() { clearInterval(R.tk); clearInterval(R.gd); desligaGps(); R.lock?.release?.().catch(() => { }); vivo = null; R = {}; mapaFora(); }
  function recupera() {
    const g = D.vivo.ler(); if (!g || vivo) return;
    vivo = new Treino(g);
    if (vivo.rodando) { vivo.rodando = false; vivo.base += Math.max(0, g.salvoEm - g.retomada); } // para no último instante gravado
    vivo.descanso = 0; S.tipo = vivo.tipo;
    history.pushState({ v: 'vivo' }, ''); telaVivo(); if (vivo.modo === 'gps') { S.simular = false; const r = vivo.rota(); if (r.length) { criaMapa($('#mapa'), r[r.length - 1].slice(-1)[0], 17); desenhaVivo(); } S.simular = D.demo && !D.teste; ligaGps(); }
    trava(); aviso('Seu treino foi recuperado e está pausado');
  }

  function resumo() {
    const v = vivo, t = agora(), ms = Math.round(v.decorrido(t)), est = v.modo === 'esteira';
    const T = { id: v.id, tipo: v.tipo, modo: v.modo, inicio: new Date(v.inicio).toISOString(), duracao_ms: ms, distancia_m: Math.round(v.dist * 10) / 10, calorias: calorias(v.tipo, S.perfil.peso_kg, v.dist, ms), esforco: null, notas: '', parciais: v.parciais.map(({ km, ms }) => ({ km, ms })), detalhes: { ...(est && v.incl ? { inclinacao: v.incl } : {}), ...(v.modo === 'series' ? { exercicios: v.exercicios.filter(x => x.series.length) } : {}) }, rota: v.modo === 'gps' ? v.rota() : null };
    clearInterval(R.tk); desligaGps(); mapaFora(); tela.className = ''; S.v = 'resumo'; scrollTo(0, 0);
    tela.innerHTML = `<div class="det">${topo('Treino concluído', h(dataLonga(T.inicio)))}<div id="mapa" class="mapa" ${T.rota?.length ? '' : 'hidden'}></div><section class="claro" id="rn">${numeros(T)}</section><section>
      ${est ? `<label>Distância no painel (km)<input id="rkm" inputmode="decimal" value="${fmt.km(T.distancia_m)}"></label><p class="sub" style="margin:-8px 0 14px">Se o painel mostrou outro valor, corrija aqui.</p>` : ''}
      <b>Como foi o esforço?</b><div class="esf">${ESFORCO.map((e, i) => `<button type="button" data-esf="${i + 1}" aria-pressed="false">${e}</button>`).join('')}</div><label>Anotações<textarea id="rnotas" maxlength="1000"></textarea></label>
      <button class="bt" data-salvar>Salvar treino</button><button class="bt x" data-descartar>Descartar</button></section></div>`;
    if (T.rota?.length) mapaRota(T.rota); S.novo = T;
    if (est) { const orig = T.distancia_m, parc = T.parciais; $('#rkm').oninput = e => { const k = numero(e.target.value); if (k === null || k < 0 || k > 500) return; const m = Math.round(k * 1000), igual = fmt.km(orig) === fmt.km(m); T.distancia_m = igual ? orig : m; T.parciais = igual ? parc : []; T.calorias = calorias(T.tipo, S.perfil.peso_kg, T.distancia_m, ms); $('#rn').innerHTML = numeros(T); }; }
  }

  /* ---- imagem para compartilhar: leva a marca junto ---- */
  async function imagem(t) {
    const carrega = s => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.src = s; });
    const [esc] = await Promise.all([carrega(t.distancia_m ? 'img/logo.png' : 'img/escudo.png'), document.fonts.load('800 100px SairaC'), document.fonts.load('600 40px Saira')]);
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
    g.fillStyle = '#ff6600'; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(0, 880); g.lineTo(1080, 790); g.lineTo(1080, 1350); g.lineTo(0, 1350); g.fill();
    const r = t._rota || t.rota;
    if (r?.length) {
      const P = r.flat(), cos = Math.cos(P[0][0] * Math.PI / 180), xs = P.map(p => p[1] * cos), ys = P.map(p => p[0]), x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, a = y1 - Math.min(...ys), k = Math.min(900 / (w || 1e-9), 520 / (a || 1e-9));
      const ox = (1080 - w * k) / 2, oy = 190 + (520 - a * k) / 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#111'; g.lineWidth = 20;
      for (const s of r) { g.beginPath(); s.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](ox + (p[1] * cos - x0) * k, oy + (y1 - p[0]) * k)); g.stroke(); }
      }
    if (t.distancia_m) g.drawImage(esc, 800, 1060, 210, 212); else g.drawImage(esc, 300, 170, 480, 551);
    g.fillStyle = '#111'; g.font = '600 42px Saira'; g.fillText(nomeTreino(t), 70, 100); g.textAlign = 'right'; g.fillText(dt(t.inicio, { day: '2-digit', month: '2-digit', year: 'numeric' }), 1010, 100); g.textAlign = 'left';
    g.fillStyle = '#ff6600'; g.font = '800 230px SairaC'; const gr = t.distancia_m ? fmt.km(t.distancia_m) : fmt.tempo(t.duracao_ms); g.fillText(gr, 64, 1080); const lg = g.measureText(gr).width; if (t.distancia_m) { g.font = '800 80px SairaC'; g.fillText('km', 84 + lg, 1080); }
    g.fillStyle = '#fff'; const L2 = t.distancia_m ? [[fmt.tempo(t.duracao_ms), 'tempo'], [velOuPace(t.tipo, t.duracao_ms / t.distancia_m), unid(t.tipo)]] : t.calorias ? [[t.calorias, 'kcal, estimativa']] : [];
    L2.forEach(([a, b], i) => { g.font = '800 92px SairaC'; g.fillText(a, 70 + i * 380, 1210); g.font = '600 36px Saira'; g.fillText(b, 70 + i * 380, 1262); });
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
  async function compartilha(t) {
    const b = await imagem(t), f = new File([b], 'treino-master.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    const rd = new FileReader(); rd.onload = () => abreFolha(`<h2>Sua imagem</h2><p>Segure o dedo na imagem para salvar.</p><img src="${rd.result}" alt="Imagem do treino" style="width:100%;margin-bottom:12px"><button type="button" class="bt v" data-nao>Fechar</button>`); rd.readAsDataURL(b);
  }
  const copia = async (t, m) => { try { await navigator.clipboard.writeText(t); aviso(m); } catch { abreFolha(`<h2>Copie o texto</h2><textarea readonly>${h(t)}</textarea><button type="button" class="bt v" data-nao style="margin-top:12px">Fechar</button>`); } };

  async function editaPedido(id) {
    const p = S.eq.find(p => p.id === id) || { etapa: 'confirmado' };
    const v = await abreFolha(`<h2>${id ? 'Editar OS ' + h(p.os) : 'Novo pedido'}</h2><div class="duas"><label>OS<input name="os" inputmode="numeric" value="${h(p.os)}" maxlength="20"></label><label>Peças<input name="pecas" inputmode="numeric" value="${h(p.pecas)}"></label></div><label>Cliente ou time<input name="cliente" value="${h(p.cliente)}" maxlength="120"></label><label>Descrição<input name="descricao" value="${h(p.descricao)}" maxlength="300"></label><label>Previsão de entrega<input name="previsao" type="date" value="${h(p.previsao)}"></label><label>Recado para o cliente<textarea name="recado" maxlength="500">${h(p.recado)}</textarea></label><label>Código de rastreio<input name="rastreio" value="${h(p.rastreio)}" maxlength="60"></label><button class="bt">Salvar</button><button type="button" class="bt v" data-nao>Cancelar</button>`);
    if (!v) return; const n = { os: v.os.trim(), cliente: v.cliente.trim(), descricao: v.descricao.trim(), pecas: parseInt(v.pecas) || null, previsao: v.previsao || null, recado: v.recado.trim() || null, rastreio: v.rastreio.trim() || null };
    if (!n.os || !n.cliente) return aviso('Preencha a OS e o cliente.');
    await D.eqSalvarPedido(id ? { id, ...n } : { ...n, etapa: 'confirmado' }); aviso('Pedido salvo'); mostra('equipe');
  }

  /* ---- toques ---- */
  const A = {
    ir: v => ir(v), voltar: () => history.length > 1 ? history.back() : ir('inicio'), porta: q => porta(q), demo: () => D.entrar(),
    treino: id => ir('treino', S.treinos.find(t => t.id === id)), pedido: id => ir('pedido', { id }),
    tipo: k => { S.tipo = k; VIEWS.treinar(); }, modo: k => { S.modo = k; VIEWS.treinar(); }, comecar,
    vel: d => { vivo.velocidade(vivo.vel + +d, agora()); tique(); }, inc: d => { vivo.incl = Math.min(20, Math.max(0, vivo.incl + +d)); tique(); },
    pausa() { const t = agora(); vivo.rodando ? vivo.pausar(t) : vivo.retomar(t); guarda(); controles(); },
    fim: () => resumo(), esf: (n, b) => { S.novo.esforco = +n; document.querySelectorAll('[data-esf]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    async salvar(_, b) { b.disabled = true; S.novo.notas = $('#rnotas').value.trim(); try { const subiu = await D.salvarTreino(S.novo); D.vivo.limpar(); largaVivo(); ir('inicio', null, true); aviso(subiu ? 'Treino salvo' : 'Treino salvo no aparelho. Sobe quando houver internet'); } catch (x) { b.disabled = false; aviso(x.message); } },
    async descartar() { if (await confirma('Descartar este treino?', 'Ele não vai para o seu histórico e não dá para recuperar.', 'Descartar')) { D.vivo.limpar(); largaVivo(); ir('treinar', null, true); } },
    async exnovo() { const v = await abreFolha(`<h2>Exercício</h2><label>Nome<input name="nome" list="lex" maxlength="60" autocomplete="off"></label><datalist id="lex">${EXERCICIOS.map(x => `<option>${x}</option>`).join('')}</datalist><button class="bt">Adicionar</button><button type="button" class="bt v" data-nao>Cancelar</button>`); if (v?.nome.trim() && vivo) { vivo.exercicios.push({ nome: v.nome.trim(), series: [] }); guarda(); pintaEx(); } },
    serie() { const reps = parseInt($('#sreps').value), kg = $('#skg').value.trim() ? numero($('#skg').value) : 0; if (!(reps > 0 && reps < 1000) || kg === null || kg < 0) return aviso('Informe as repetições e a carga.'); vivo.exercicios[vivo.exercicios.length - 1].series.push({ kg, reps }); vivo.descanso = Date.now() + 60000; guarda(); pintaEx(); tique(); },
    pulades() { vivo.descanso = 0; $('#desc').hidden = true; },
    imagem: id => compartilha(S.treinos.find(t => t.id === id)),
    async apagar(id) { if (await confirma('Apagar este treino?', 'Ele sai do seu histórico de vez.', 'Apagar')) { await D.apagarTreino(id); aviso('Treino apagado'); history.back(); } },
    async vincular() { const v = await abreFolha(`<h2>Adicionar pedido</h2>${D.demo ? '<p class="nota">Exemplo para testar: OS 90002, código EXEMPLO2</p>' : ''}<label>Número da OS<input name="os" inputmode="numeric" maxlength="20"></label><label>Código do pedido<input name="codigo" autocapitalize="characters" autocomplete="off" maxlength="12"></label><button class="bt">Adicionar</button><button type="button" class="bt v" data-nao>Cancelar</button>`); if (!v) return; const r = await D.vincular(v.os, v.codigo); aviso({ ok: 'Pedido adicionado', nao_encontrado: 'OS e código não conferem. Veja a mensagem da Master.', muitas_tentativas: 'Muitas tentativas. Espere uma hora ou fale com a Master.' }[r]); if (r === 'ok') mostra('pedidos'); },
    async desvincular(id) { if (await confirma('Tirar o pedido da lista?', 'O pedido continua em produção. Você pode adicionar de novo com o código.', 'Tirar')) { await D.desvincular(id); ir('pedidos', null, true); } },
    cupom: c => copia(c, 'Cupom copiado'),
    async sair() { if (await confirma('Sair da conta?', 'Seus treinos continuam guardados.', 'Sair')) D.sair(); },
    async excluir() { const v = await abreFolha('<h2>Excluir minha conta</h2><p>Apaga seu cadastro, todos os treinos e percursos. Não dá para desfazer. Digite EXCLUIR para confirmar.</p><label>Confirmação<input name="c" autocomplete="off"></label><button class="bt p">Excluir de vez</button><button type="button" class="bt v" data-nao>Voltar</button>'); if (!v) return; if (v.c.trim().toUpperCase() !== 'EXCLUIR') return aviso('Conta mantida: a palavra não confere.'); await D.excluirConta(); },
    eqeditar: editaPedido,
    convite(id) { const p = S.eq.find(p => p.id === id); copia(`Oi! Acompanhe seu pedido na Master Sportwear pelo nosso app: ${D.demo ? '' : location.origin + location.pathname + ' '}\nToque em Pedidos, Adicionar pedido.\nOS: ${p.os}\nCódigo: ${p.codigo}`, 'Convite copiado. Cole no WhatsApp'); },
    async novaoferta() { const v = await abreFolha('<h2>Nova oferta</h2><label>Título<input name="titulo" maxlength="100"></label><label>Descrição<textarea name="descricao" maxlength="600"></textarea></label><label>Cupom (opcional)<input name="cupom" maxlength="30"></label><label>Link (opcional, com https://)<input name="link" type="url"></label><label>Vale até (opcional)<input name="fim" type="date"></label><button class="bt">Publicar para os clientes</button><button type="button" class="bt v" data-nao>Cancelar</button>'); if (!v) return; if (!v.titulo.trim()) return aviso('A oferta precisa de um título.'); if (v.link && !/^https:\/\//.test(v.link.trim())) return aviso('O link precisa começar com https://'); await D.eqSalvarOferta({ titulo: v.titulo.trim(), descricao: v.descricao.trim(), cupom: v.cupom.trim() || null, link: v.link.trim() || null, termina_em: v.fim ? new Date(v.fim + 'T23:59:59').toISOString() : null }); aviso('Oferta publicada'); mostra('equipe'); },
    async apagaoferta(id) { if (await confirma('Apagar esta oferta?', 'Ela some do app dos clientes.', 'Apagar')) { await D.eqApagarOferta(id); mostra('equipe'); } }
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('#tela button,#abas button'); if (!b || b.disabled) return;
    for (const k in b.dataset) if (A[k]) { try { await A[k](b.dataset[k], b); } catch (x) { console.error(x); aviso(x.message); } return; }
  });
  addEventListener('online', () => S.user && D.treinos().catch(() => { }));
  if ('serviceWorker' in navigator && location.protocol === 'https:' && (!D.demo || D.teste)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
