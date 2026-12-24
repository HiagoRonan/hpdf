/* Painel das chaves do H PDF. Aqui não há segredo: a chave abaixo é a pública, e quem decide se a pessoa é o dono é o banco (so_dono, em banco.sql).
   A entrada vale por 1 hora e some ao fechar a aba. */
(() => {
  const URL_S = 'https://tphzwhywgxapawtwpmys.supabase.co', PUBLICA = 'sb_publishable_G9oP0ZpDe056C8-X4s9Kvw_lrRyVNdW';
  const tela = document.getElementById('tela'), janela = document.getElementById('janela'), aviso = document.getElementById('aviso');
  let passe = sessionStorage.getItem('passe') || '', email = '', lista = [], tAviso;

  // monta elementos sem nunca interpretar texto como código
  const el = (tag, op = {}, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(op)) k === 'on' ? Object.entries(v).forEach(([n, f]) => e.addEventListener(n, f)) : k === 'class' ? e.className = v : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v);
    e.append(...filhos.filter(f => f != null)); return e;
  };
  const botao = (texto, f, classe = '') => el('button', { type: 'button', class: classe, on: { click: f } }, texto);
  const diz = t => { aviso.textContent = t; aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('on'), 2600); };
  const dia = d => new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR');
  const n = (q, um, mais) => `${q} ${q === 1 ? um : mais}`;

  async function chama(caminho, corpo) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    let r;
    try {
      r = await fetch(URL_S + caminho, { method: 'POST', signal: c.signal, headers: { apikey: PUBLICA, 'Content-Type': 'application/json', ...(passe ? { Authorization: 'Bearer ' + passe } : {}) }, body: JSON.stringify(corpo || {}) });
    } catch { throw Error('Sem conexão. Confira a internet e tente de novo.'); } finally { clearTimeout(t); }
    const j = await r.json().catch(() => null);
    if (r.ok) return j;
    const cod = (j && (j.error_code || j.code)) || '';
    if (passe && (r.status === 401 || cod === 'PGRST301' || cod === 'PGRST303')) { sai('Sua entrada venceu. Entre de novo.'); throw Error(''); }
    if (cod === '42501') { sai('Este e-mail não tem acesso às chaves.'); throw Error(''); }
    throw Error(r.status === 429 ? 'Muitos pedidos. Espere um minuto e tente de novo.' : cod === 'otp_expired' ? 'Código incorreto ou vencido.' : cod === 'otp_disabled' || cod === 'user_not_found' ? 'Este e-mail não tem acesso às chaves.' : 'Não deu certo. Tente de novo.');
  }
  const rpc = (f, d) => chama('/rest/v1/rpc/' + f, d);
  // trava o botão enquanto trabalha e mostra o erro no lugar certo
  async function faz(b, erro, f) {
    if (b.disabled) return; b.disabled = true; erro.textContent = '';
    try { await f(); } catch (e) { erro.textContent = e.message; } finally { b.disabled = false; }
  }
  function sai(msg) { passe = ''; lista = []; sessionStorage.removeItem('passe'); if (janela.open) janela.close(); entrar(msg); }

  function formulario(titulo, texto, campo, rotulo, acao, envia, extra, msg) {
    const erro = el('div', { class: 'erro', role: 'alert' }), b = el('button', { class: 'p largo' }, acao);
    erro.textContent = msg || '';
    tela.className = 'entrar';
    tela.replaceChildren(el('form', { class: 'cartao', novalidate: true, on: { submit: ev => { ev.preventDefault(); faz(b, erro, envia); } } },
      el('h1', {}, titulo), texto, el('label', { for: campo.id }, rotulo), campo, erro, b, extra));
    campo.focus();
  }
  function entrar(msg) {
    const c = el('input', { id: 'email', type: 'email', autocomplete: 'email', maxlength: 254 }); c.value = email;
    formulario('Chaves do H PDF', el('p', {}, 'Entre com o seu e-mail. Enviamos um código para confirmar que é você.'), c, 'E-mail', 'Receber código', async () => {
      const v = c.value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(v)) throw Error('Confira o e-mail.');
      await chama('/auth/v1/otp', { email: v, create_user: false }); email = v; codigo();
    }, null, msg);
  }
  function codigo() {
    const c = el('input', { id: 'codigo', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6 });
    c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, ''); });
    formulario('Confira seu e-mail', el('p', {}, 'Enviamos um código de 6 números para ', el('b', {}, email), '.'), c, 'Código', 'Entrar', async () => {
      if (c.value.length < 6) throw Error('Digite os 6 números do código.');
      const r = await chama('/auth/v1/verify', { type: 'email', email, token: c.value });
      if (!r || !r.access_token) throw Error('Não deu certo. Tente de novo.');
      passe = r.access_token; sessionStorage.setItem('passe', passe); await carrega();
    }, botao('Usar outro e-mail', () => entrar(), 't largo'));
  }

  async function carrega() { lista = await rpc('painel_chaves'); painel(); }
  // quantidade: vazio = sem limite
  const limite = v => { v = v.trim(); if (!v) return null; if (!/^\d{1,6}$/.test(v) || +v < 1) throw Error('Use um número de 1 em diante ou deixe em branco.'); return +v; };
  async function copia(t) { try { await navigator.clipboard.writeText(t); diz('Chave copiada'); } catch { diz('Selecione a chave e copie'); } }

  function pergunta(titulo, texto, acao, f, op = {}) {
    const erro = el('div', { class: 'erro', role: 'alert' }), b = el('button', { class: op.classe || 'p' }, acao);
    janela.setAttribute('aria-label', titulo);
    janela.replaceChildren(el('form', { novalidate: true, on: { submit: ev => { ev.preventDefault(); faz(b, erro, async () => { await f(); janela.close(); }); } } },
      el('h2', {}, titulo), el('p', {}, texto), ...(op.campo ? [el('label', { for: op.campo.id }, 'Quantos computadores'), op.campo] : []), erro,
      el('div', { class: 'acoes' }, botao('Voltar', () => janela.close()), b)));
    janela.showModal(); if (op.campo) op.campo.select();
  }
  const muda = (k, ativa, lim, msg) => async () => { await rpc('painel_mudar', { p_id: k.id, p_ativa: ativa, p_computadores: lim }); await carrega(); diz(msg); };

  function cartao(k) {
    const usados = k.pcs.length, ultimo = usados ? 'último uso em ' + dia(k.pcs[0].visto_em) : 'nunca usada';
    const campo = () => { const c = el('input', { id: 'limite', inputmode: 'numeric', maxlength: 6, placeholder: 'Sem limite' }); c.value = k.limite || ''; return c; };
    return el('article', { class: 'cartao' + (k.ativa ? '' : ' cancelada') },
      el('div', { class: 'linha' }, el('h2', {}, k.empresa), el('span', { class: 'selo' }, k.ativa ? 'Ativa' : 'Cancelada')),
      el('div', { class: 'chave' }, el('code', {}, k.chave), k.ativa ? botao('Copiar', () => copia(k.chave), 't') : null),
      el('div', { class: 'info' }, `${k.limite ? `${usados} de ${n(k.limite, 'computador', 'computadores')}` : `${n(usados, 'computador', 'computadores')}, sem limite`} · ${ultimo} · criada em ${dia(k.criada_em)}`),
      usados ? el('details', {}, el('summary', {}, 'Ver computadores'), ...k.pcs.map(c => el('div', { class: 'linha' }, el('span', { class: 'info' }, `Ativado em ${dia(c.ativado_em)}, usado em ${dia(c.visto_em)}`),
        botao('Liberar vaga', () => pergunta('Liberar esta vaga?', 'O computador perde o acesso e pede a chave de novo quando abrir o H PDF. A vaga fica livre para outro.', 'Liberar vaga', async () => { await rpc('painel_liberar', { p_computador: c.id }); await carrega(); diz('Vaga liberada'); }), 't')))) : null,
      el('div', { class: 'acoes' },
        k.ativa ? botao('Mudar limite', () => { const c = campo(); pergunta('Mudar limite', 'Deixe em branco para não ter limite. Diminuir não tira quem já está usando.', 'Salvar', () => muda(k, k.ativa, limite(c.value), 'Limite salvo')(), { campo: c }); }) : null,
        k.ativa ? botao('Cancelar chave', () => pergunta('Cancelar a chave de ' + k.empresa + '?', 'Todos os computadores dessa empresa perdem o acesso em até um dia de uso. Você pode reativar depois.', 'Cancelar chave', muda(k, false, k.limite, 'Chave cancelada'), { classe: 'perigo' }))
          : botao('Reativar', () => pergunta('Reativar a chave de ' + k.empresa + '?', 'Os computadores que já usavam voltam a funcionar.', 'Reativar', muda(k, true, k.limite, 'Chave reativada')))));
  }
  function painel() {
    const erro = el('div', { class: 'erro', role: 'alert' }), b = el('button', { class: 'p' }, 'Criar chave');
    const emp = el('input', { id: 'empresa', maxlength: 120, autocomplete: 'off' }), qtd = el('input', { id: 'qtd', inputmode: 'numeric', maxlength: 6, placeholder: 'Sem limite', autocomplete: 'off' });
    tela.className = '';
    tela.replaceChildren(
      el('div', { class: 'topo' }, el('h1', {}, 'Chaves do H PDF'), botao('Sair', async () => { try { await chama('/auth/v1/logout?scope=local'); } catch {} sai(); }, 't')),
      el('form', { class: 'cartao nova', novalidate: true, on: { submit: ev => { ev.preventDefault(); faz(b, erro, async () => {
        const nome = emp.value.trim(); if (!nome) { emp.focus(); throw Error('Escreva o nome da empresa.'); }
        await rpc('painel_criar', { p_empresa: nome, p_computadores: limite(qtd.value) }); await carrega(); diz('Chave criada');
      }); } } }, el('div', {}, el('label', { for: 'empresa' }, 'Empresa'), emp), el('div', {}, el('label', { for: 'qtd' }, 'Computadores'), qtd), b, erro),
      ...(lista.length ? lista.map(cartao) : [el('p', {}, 'Nenhuma chave ainda. Crie a primeira acima.')]));
  }

  if (passe) carrega().catch(e => { if (e.message) entrar(e.message); }); else entrar();
})();
