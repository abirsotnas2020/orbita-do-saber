/* Órbita do Saber — catálogo, busca, player, seletores de legenda/áudio e listas locais */
(function () {
"use strict";

var CATS = [
  ["Ônibus Espaciais e Exploração Espacial", "#38BDF8", "🚀"],
  ["Oceanos", "#0EA5E9", "🌊"],
  ["Clima e Tempo", "#2DD4BF", "🌦️"],
  ["Desertos", "#F59E0B", "🏜️"],
  ["Florestas", "#22C55E", "🌲"],
  ["Parceiros oficiais", "#F43F5E", "📺"],
  ["Engenharia", "#F59E0B", "🏗️"],
  ["Eletricidade e Energia", "#FACC15", "⚡"],
  ["Física", "#60A5FA", "🧲"],
  ["Química", "#34D399", "⚗️"],
  ["Astronomia", "#A78BFA", "🔭"],
  ["Cosmologia", "#E879F9", "🌌"],
  ["Computação", "#38BDF8", "💻"],
  ["Biologia", "#A3E635", "🧬"],
  ["História", "#FB923C", "🏛️"],
  ["Geografia", "#2DD4BF", "🗺️"],
  ["Geopolítica", "#FB7185", "🌐"],
  ["Natureza e Animais", "#A3E635", "🌿"],
  ["Tecnologia e Indústria", "#FBBF24", "⚙️"],
  ["Saúde e Corpo Humano", "#FB7185", "🩺"],
  ["Clássicos do Cinema Documental", "#FBBF24", "🎞️"],
  ["Sociedade e Cultura", "#22D3EE", "🎭"]
];
var DESTAQUE = "File:Hubblecast 128 – 30 Years of Science with the Hubble Space Telescope.webm";
var K_LISTA = "orbita_minha_lista", K_CONT = "orbita_continuar";

var itens = [], porId = {};
var estado = { busca: "", cat: "" };

var $ = function (s, r) { return (r || document).querySelector(s); };
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

function visivelNoBrasil(x) {
  if (x && x.is_official_embed) return true;
  var s = String(x.brazil_status || "");
  if (/podem ainda estar protegidas|recomenda-se avalia/i.test(s)) return false;
  return /portanto em dom[ií]nio p[uú]blico no brasil|dom[ií]nio p[uú]blico segundo a marca[cç][aã]o|v[aá]lida internacionalmente, inclusive no brasil|sem direitos autorais na origem/i.test(s);
}
function proibido(x) {
  if (x && x.is_official_embed) return false;
  var t = norm(x.title_original + " " + x.title_pt + " " + x.source_id);
  return /carl sagan|\bcosmos: a personal voyage\b|saga do premio nobel|nobel prize/.test(t);
}

function temAudioDuplo(x) { return !!(x && x.audio_tracks && x.audio_tracks.pt && x.audio_tracks.en); }
function idioma(x) {
  if (temAudioDuplo(x)) return ["PT / EN", "portugues"];
  var l = String(x.language || "");
  if (/portugu/i.test(l)) return ["Português", "portugues"];
  if (/mudo/i.test(l)) return ["Mudo", "mudo"];
  return ["Inglês", "ingles"];
}
function idiomaLongo(x) {
  if (temAudioDuplo(x)) return "Português e Inglês (seletor de áudio no player)";
  var l = String(x.language || "");
  if (/portugu/i.test(l)) return "Português (narração)";
  if (/cartelas/i.test(l)) return "Mudo, com cartelas";
  if (/mudo/i.test(l)) return "Mudo";
  return "Inglês";
}
function temLegendaPT(x) { return !!(x && x.subtitle_pt_url); }
function temLegendaEN(x) { return !!(x && x.subtitle_en_url); }
function emPortugues(x) { return temAudioDuplo(x) || /portugu/i.test(String(x.language || "")) || temLegendaPT(x); }

function selosHtml(x) {
  var lg = idioma(x);
  var out = '<span class="selo ' + lg[1] + '">' + lg[0] + '</span>';
  if (x.is_official_embed) out += '<span class="selo oficial">Canal oficial</span>';
  if (temLegendaPT(x) && temLegendaEN(x)) out += '<span class="selo legenda">Legenda PT/EN</span>';
  else if (temLegendaPT(x)) out += '<span class="selo legenda">Legenda PT</span>';
  else if (temLegendaEN(x)) out += '<span class="selo en">Legenda EN</span>';
  return out;
}

function legendas(x) {
  if (x.is_official_embed) return "Legendas disponíveis no player oficial do YouTube (quando fornecidas pelo canal)";
  var parts = [];
  if (temLegendaPT(x)) parts.push('<a href="' + esc(x.subtitle_pt_url) + '" target="_blank" rel="noopener noreferrer">Português (.vtt)</a>');
  if (temLegendaEN(x)) parts.push('<a href="' + esc(x.subtitle_en_url) + '" target="_blank" rel="noopener noreferrer">Inglês (.vtt)</a>');
  if (parts.length) return "Disponíveis no player: " + parts.join(" · ");
  if (/mudo/i.test(x.language || "")) return "Cartelas no próprio filme";
  var s = String(x.subtitles || "");
  var m = s.match(/https?:\/\/\S+/);
  if (m && /\.srt/i.test(m[0])) {
    return 'Legenda PT em processamento · <a href="' + esc(m[0]) + '" target="_blank" rel="noopener noreferrer">Legenda original em inglês do acervo (download)</a>';
  }
  return "Legenda PT em processamento";
}

function duracaoLonga(x) {
  var s = Number(x.duration_seconds) || 0;
  if (!s) return x.duration || "—";
  var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  if (h && m === 60) { h++; m = 0; }
  return (h ? h + " h " : "") + (m || !h ? m + " min" : "");
}
function ano(x) { var y = String(x.year || ""); return /^n[aã]o informado/i.test(y) ? "" : y; }
function ehCCBY(x) { return /CC BY/i.test(x.license || ""); }
function credito(x) {
  if (x.is_official_embed) return (x.creator || x.source) + " · Incorporação oficial";
  if (x.creator) return x.creator;
  if (ehCCBY(x)) return "ESA/Hubble · CC BY 4.0";
  return "";
}

/* armazenamento local */
function ler(k, padrao) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; } }
function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function lista() { var l = ler(K_LISTA, []); return Array.isArray(l) ? l.filter(function (id) { return porId[id]; }) : []; }
function naLista(id) { return lista().indexOf(id) >= 0; }
function alternarLista(id) {
  var l = lista(), i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.unshift(id);
  gravar(K_LISTA, l);
  return i < 0;
}
function continuar() {
  var c = ler(K_CONT, []);
  if (!Array.isArray(c)) return [];
  return c.filter(function (e) { return e && porId[e.id]; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
}
function registrar(id, t, d, concluido) {
  var c = continuar().filter(function (e) { return e.id !== id; });
  if (concluido) { gravar(K_CONT, c); return; }
  c.unshift({ id: id, t: Math.floor(t || 0), d: Math.floor(d || 0), at: Date.now() });
  gravar(K_CONT, c.slice(0, 20));
}
function progressoDe(id) {
  var e = continuar().filter(function (x) { return x.id === id; })[0];
  return e && e.t > 2 ? Math.min(100, Math.max(1, Math.round(e.t / (e.d || 1) * 100))) : 0;
}
function tempoDe(id) {
  var e = continuar().filter(function (x) { return x.id === id; })[0];
  return e ? e.t || 0 : 0;
}

/* cartões */
function cartao(x, opts) {
  opts = opts || {};
  var p = opts.progresso ? progressoDe(x.id) : 0;
  return '<button type="button" class="card" data-id="' + esc(x.id) + '" aria-label="' + esc(x.title_pt + (ano(x) ? ", " + ano(x) : "")) + '">'
    + '<span class="thumb"><span class="ph" aria-hidden="true">' + (opts.icone || "🎬") + '</span>'
    + '<img loading="lazy" decoding="async" alt="" src="' + esc(x.thumbnail_url) + '">'
    + '<span class="selos">' + selosHtml(x) + '</span>'
    + (x.duration ? '<span class="dur">' + esc(x.duration) + '</span>' : "")
    + (p ? '<span class="prog"><i style="width:' + Math.max(p, 3) + '%"></i></span>' : "")
    + '</span>'
    + '<span class="t" style="display:-webkit-box">' + esc(x.title_pt) + '</span>'
    + '<span class="s" style="display:block">' + esc([ano(x), x.category].filter(Boolean).join(" · ")) + '</span>'
    + '</button>'
    + (opts.remover ? '<button type="button" class="rm" data-rm="' + esc(x.id) + '" aria-label="Remover de Continuar assistindo">×</button>' : "");
}
function ligarImagens(raiz) {
  Array.prototype.forEach.call(raiz.querySelectorAll(".thumb img"), function (img) {
    if (img.complete && img.naturalWidth) img.classList.add("ok");
    img.addEventListener("load", function () { img.classList.add("ok"); });
    img.addEventListener("error", function () { img.remove(); });
  });
}
function envolverRemover(html) { return '<span class="card-wrap" style="position:relative;display:flex;flex:none">' + html + '</span>'; }

function fileira(titulo, lista_, opts) {
  opts = opts || {};
  if (!lista_.length) return "";
  var cards = lista_.map(function (x) {
    var c = cartao(x, { progresso: opts.progresso, remover: opts.remover, icone: opts.icone });
    return opts.remover ? envolverRemover(c) : c;
  }).join("");
  return '<section class="fileira" style="--cor:' + (opts.cor || "#60A5FA") + '" data-fileira="' + esc(opts.chave || titulo) + '">'
    + '<div class="fileira-h"><h2>' + esc(titulo) + '</h2>'
    + (opts.verTudo ? '<button type="button" class="ver" data-ver="' + esc(opts.verTudo) + '">Ver tudo ›</button>' : '<span class="ver" aria-hidden="true">' + lista_.length + (lista_.length === 1 ? " título" : " títulos") + '</span>')
    + '</div><div class="trilho-wrap">'
    + '<button type="button" class="seta esq" aria-label="Anterior" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
    + '<div class="trilho">' + cards + '</div>'
    + '<button type="button" class="seta dir" aria-label="Próximos" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>'
    + '</div></section>';
}

/* início */
function pintarHero() {
  var x = porId[DESTAQUE] || itens.filter(function (i) { return i.category === "Cosmologia"; })[0] || itens[0];
  if (!x) return;
  var na = naLista(x.id), t = tempoDe(x.id);
  $("#hero").innerHTML = '<img class="hero-bg" alt="" src="' + esc(x.thumbnail_url) + '">'
    + '<div class="hero-in"><p class="kicker">Em destaque · ' + esc(x.category) + '</p>'
    + '<h1>' + esc(x.title_pt) + '</h1>'
    + '<p class="meta">' + [ano(x), duracaoLonga(x)].filter(Boolean).map(esc).join('<span class="dot">•</span>') + selosHtml(x) + '</p>'
    + '<p class="desc">' + esc(x.description_pt) + '</p>'
    + '<div class="acoes"><button type="button" class="btn primario" data-id="' + esc(x.id) + '"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>' + (t > 5 ? "Continuar" : "Assistir") + '</button>'
    + '<button type="button" class="btn secundario" data-lista="' + esc(x.id) + '" aria-pressed="' + na + '">' + (na ? "✓ Na minha lista" : "+ Minha lista") + '</button></div>'
    + (credito(x) ? '<p class="fonte">Crédito: ' + esc(credito(x)) + '</p>' : "")
    + '</div>';
  $("#hero").setAttribute("data-hero", x.id);
}
function pintarInicio() {
  pintarHero();
  var h = "";
  var cont = continuar();
  if (cont.length) h += fileira("Continuar assistindo", cont.map(function (e) { return porId[e.id]; }), { cor: "#FB923C", progresso: true, remover: true, chave: "continuar" });
  var ml = lista();
  if (ml.length) h += fileira("Minha lista", ml.map(function (id) { return porId[id]; }), { cor: "#E879F9", chave: "lista" });
  var pt = itens.filter(emPortugues);
  if (pt.length) h += fileira("Em português (áudio ou Legenda PT)", pt, { cor: "#10B981", icone: "🇧🇷", verTudo: "__PT__", chave: "portugues" });
  CATS.forEach(function (c) {
    var l = itens.filter(function (x) { return x.category === c[0]; });
    var titulo = c[0] === "Parceiros oficiais" ? "Parceiros oficiais (incorporado do canal oficial)" : c[0];
    h += fileira(titulo, l, { cor: c[1], icone: c[2], verTudo: c[0], chave: c[0] });
  });
  $("#fileiras").innerHTML = h;
  ligarImagens($("#fileiras"));
}
function pintarChips() {
  var nPt = itens.filter(emPortugues).length;
  var h = '<button type="button" class="chip" data-cat="" aria-pressed="' + (!estado.cat) + '">Todas<small>' + itens.length + '</small></button>'
    + '<button type="button" class="chip" data-cat="__PT__" aria-pressed="' + (estado.cat === "__PT__") + '">🇧🇷 Em português<small>' + nPt + '</small></button>';
  CATS.forEach(function (c) {
    var n = itens.filter(function (x) { return x.category === c[0]; }).length;
    if (!n) return;
    h += '<button type="button" class="chip" data-cat="' + esc(c[0]) + '" aria-pressed="' + (estado.cat === c[0]) + '">' + esc(c[0]) + '<small>' + n + '</small></button>';
  });
  $("#chips").innerHTML = h;
}
function resultados() {
  var q = norm(estado.busca).trim().split(/\s+/).filter(Boolean);
  return itens.filter(function (x) {
    if (estado.cat === "__PT__") { if (!emPortugues(x)) return false; } else if (estado.cat && x.category !== estado.cat) return false;
    if (!q.length) return true;
    var alvo = norm([x.title_pt, x.title_original, x.category, x.theme || "", x.source || "", x.creator || "", x.description_pt, x.year, idioma(x)[0], temLegendaPT(x) ? "legenda pt portugues" : "", temLegendaEN(x) ? "legenda en ingles" : ""].join(" "));
    return q.every(function (t) { return alvo.indexOf(t) >= 0; });
  });
}
function pintarResultados() {
  var r = resultados(), el = $("#vista-resultados");
  var catLabel = estado.cat === "__PT__" ? "Em português (áudio ou Legenda PT)" : (estado.cat === "Parceiros oficiais" ? "Parceiros oficiais (incorporado do canal oficial)" : estado.cat);
  var titulo = estado.busca ? 'Resultados para “' + estado.busca + '”' : catLabel;
  el.innerHTML = '<h1>' + esc(titulo) + '</h1><p class="sub">' + r.length + (r.length === 1 ? " documentário" : " documentários") + (estado.busca && estado.cat ? " em " + esc(estado.cat) : "") + '</p>'
    + (r.length ? '<div class="grade">' + r.map(function (x) { return cartao(x); }).join("") + '</div>'
      : '<div class="vazio"><b>Nenhum documentário encontrado</b>Tente outra palavra ou escolha outra categoria.</div>');
  ligarImagens(el);
}
function pintarLista() {
  var ml = lista(), el = $("#vista-lista");
  el.innerHTML = '<h1>Minha lista</h1><p class="sub">' + (ml.length ? ml.length + (ml.length === 1 ? " documentário salvo" : " documentários salvos") + " neste aparelho" : "Salva neste aparelho, sem cadastro") + '</p>'
    + (ml.length ? '<div class="grade">' + ml.map(function (id) { return cartao(porId[id]); }).join("") + '</div>'
      : '<div class="vazio"><b>Sua lista está vazia</b>Toque em “+ Minha lista” em qualquer documentário para guardá-lo aqui.</div>');
  ligarImagens(el);
}

function rota() {
  var h = location.hash || "#/";
  var m = h.match(/^#\/assistir\/(.+)$/);
  if (m) { try { return { nome: "assistir", id: decodeURIComponent(m[1]) }; } catch (e) { return { nome: "assistir", id: m[1] }; } }
  if (/^#\/lista/.test(h)) return { nome: "lista" };
  if (/^#\/portugues/.test(h)) return { nome: "portugues" };
  return { nome: "inicio" };
}
function pintar() {
  var r = rota();
  if (r.nome === "portugues" && estado.cat !== "__PT__") { estado.cat = "__PT__"; pintarChips(); }
  var filtrando = !!(estado.busca || estado.cat);
  $("#vista-lista").hidden = r.nome === "lista" ? false : true;
  $("#vista-resultados").hidden = r.nome === "lista" || !filtrando;
  $("#vista-inicio").hidden = r.nome === "lista" || filtrando;
  if (r.nome === "lista") pintarLista();
  else if (filtrando) pintarResultados();
  else pintarInicio();
  Array.prototype.forEach.call(document.querySelectorAll(".menu [data-nav]"), function (a) {
    var nav = a.getAttribute("data-nav");
    a.classList.toggle("on", (nav === "lista" && r.nome === "lista") || (nav === "portugues" && (r.nome === "portugues" || estado.cat === "__PT__")) || (nav === "inicio" && r.nome === "inicio" && !estado.cat));
  });
  if (r.nome === "assistir" && porId[r.id]) abrirPlayer(r.id);
  else if (!$("#player").hidden) fecharPlayer(true);
}

/* player */
var atual = null, modoAtual = "", ultimoSalvo = 0, videoEl = null, legendaAtiva = "off", audioAtivo = "pt";
function ehArchive(x) { return /^https:\/\/archive\.org\/embed\//.test(x.embed_url || ""); }

function aplicarLegenda(lang) {
  legendaAtiva = lang;
  if (videoEl && videoEl.textTracks) {
    for (var i = 0; i < videoEl.textTracks.length; i++) {
      var tt = videoEl.textTracks[i];
      try {
        tt.mode = (lang !== "off" && tt.language === lang) ? "showing" : "disabled";
      } catch (e) {}
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll("#pl-controles [data-sub]"), function (b) {
    var on = b.getAttribute("data-sub") === lang;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

function trocarAudio(lang) {
  if (!atual || !temAudioDuplo(atual) || !atual.audio_tracks[lang]) return;
  audioAtivo = lang;
  var tr = atual.audio_tracks[lang];
  if (atual.is_official_embed && tr.embed_url) {
    montarEmbed(atual, tr.embed_url);
  } else if (videoEl && tr.video_file_url) {
    var pos = videoEl.currentTime || 0;
    var tocando = !videoEl.paused;
    videoEl.src = tr.video_file_url;
    videoEl.addEventListener("loadedmetadata", function onMeta() {
      videoEl.removeEventListener("loadedmetadata", onMeta);
      if (pos > 1 && isFinite(videoEl.duration) && pos < videoEl.duration - 2) { try { videoEl.currentTime = pos; } catch (e) {} }
      aplicarLegenda(legendaAtiva);
      if (tocando) { var p = videoEl.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("#pl-controles [data-audio]"), function (b) {
    var on = b.getAttribute("data-audio") === lang;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

function pintarControles(x) {
  var box = $("#pl-controles");
  var html = "";
  var temPt = temLegendaPT(x), temEn = temLegendaEN(x);
  if (!x.is_official_embed && (temPt || temEn)) {
    html += '<div class="pl-grupo" role="group" aria-label="Selecionar legendas"><span class="pl-rotulo">Legendas:</span>';
    if (temPt) html += '<button type="button" class="pl-pill" data-sub="pt" aria-pressed="false">Português</button>';
    if (temEn) html += '<button type="button" class="pl-pill" data-sub="en" aria-pressed="false">Inglês</button>';
    html += '<button type="button" class="pl-pill" data-sub="off" aria-pressed="false">Desligado</button></div>';
  }
  if (temAudioDuplo(x)) {
    html += '<div class="pl-grupo" role="group" aria-label="Selecionar idioma do áudio"><span class="pl-rotulo">Áudio:</span>'
      + '<button type="button" class="pl-pill' + (audioAtivo === "pt" ? " on" : "") + '" data-audio="pt" aria-pressed="' + (audioAtivo === "pt") + '">Português</button>'
      + '<button type="button" class="pl-pill' + (audioAtivo === "en" ? " on" : "") + '" data-audio="en" aria-pressed="' + (audioAtivo === "en") + '">Inglês</button></div>';
  }
  box.innerHTML = html;
  box.hidden = !html;
}

function montarVideo(x, inicio) {
  if (x.is_official_embed || !x.video_file_url) {
    audioAtivo = temAudioDuplo(x) ? "pt" : (/portugu/i.test(x.language || "") ? "pt" : "en");
    var emb = (temAudioDuplo(x) && x.audio_tracks[audioAtivo] && x.audio_tracks[audioAtivo].embed_url) || x.embed_url;
    montarEmbed(x, emb);
    pintarControles(x);
    return;
  }
  var palco = $("#pl-palco");
  modoAtual = "video";
  audioAtivo = temAudioDuplo(x) ? "pt" : (/portugu/i.test(x.language || "") ? "pt" : "en");
  palco.innerHTML = '<div class="carregando">Carregando vídeo…</div>';
  var v = document.createElement("video");
  v.controls = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "metadata";
  v.poster = x.thumbnail_url;
  v.src = (temAudioDuplo(x) && x.audio_tracks[audioAtivo] && x.audio_tracks[audioAtivo].video_file_url) || x.video_file_url;
  v.setAttribute("aria-label", x.title_pt);

  var padraoSub = "off";
  if (temLegendaPT(x)) {
    var trPt = document.createElement("track");
    trPt.kind = "subtitles"; trPt.srclang = "pt"; trPt.label = "Português"; trPt.src = x.subtitle_pt_url; trPt.default = true;
    v.appendChild(trPt);
    padraoSub = "pt";
  }
  if (temLegendaEN(x)) {
    var trEn = document.createElement("track");
    trEn.kind = "subtitles"; trEn.srclang = "en"; trEn.label = "Inglês"; trEn.src = x.subtitle_en_url;
    if (!temLegendaPT(x)) { trEn.default = true; padraoSub = "en"; }
    v.appendChild(trEn);
  }
  palco.appendChild(v);
  videoEl = v;
  pintarControles(x);
  aplicarLegenda(padraoSub); setTimeout(function () { aplicarLegenda(legendaAtiva); }, 150);

  var falhou = false;
  function falha() {
    if (falhou || atual !== x) return;
    falhou = true;
    if (ehArchive(x)) montarEmbed(x, x.embed_url);
    else mostrarErro(x);
  }
  v.addEventListener("error", falha);
  v.addEventListener("loadedmetadata", function () {
    var c = $(".carregando", palco); if (c) c.remove();
    aplicarLegenda(legendaAtiva);
    if (inicio > 5 && isFinite(v.duration) && inicio < v.duration - 10) { try { v.currentTime = inicio; } catch (e) {} }
  });
  v.addEventListener("playing", function () { var c = $(".carregando", palco); if (c) c.remove(); });
  v.addEventListener("timeupdate", function () {
    var agora = Date.now();
    if (agora - ultimoSalvo < 5000) return;
    ultimoSalvo = agora;
    if (v.currentTime > 3) registrar(x.id, v.currentTime, v.duration || x.duration_seconds, false);
  });
  v.addEventListener("pause", function () { if (v.currentTime > 3 && !v.ended) registrar(x.id, v.currentTime, v.duration || x.duration_seconds, false); });
  v.addEventListener("ended", function () { registrar(x.id, 0, 0, true); });
  setTimeout(function () { if (atual === x && modoAtual === "video" && v.readyState === 0 && !falhou) falha(); }, 20000);
  var p = v.play(); if (p && p.catch) p.catch(function () {});
}

function montarEmbed(x, url) {
  modoAtual = "embed"; videoEl = null;
  $("#pl-palco").innerHTML = '<iframe src="' + esc(url || x.embed_url) + '" title="' + esc(x.title_pt) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="eager"></iframe>';
  registrar(x.id, tempoDe(x.id), 0, false);
}
function mostrarErro(x) {
  modoAtual = "erro"; videoEl = null;
  $("#pl-palco").innerHTML = '<div class="erro"><p>Não foi possível carregar o vídeo agora.</p><a class="btn secundario" href="' + esc(x.page_url) + '" target="_blank" rel="noopener noreferrer">Assistir na página de origem</a></div>';
}

function abrirPlayer(id) {
  var x = porId[id];
  if (!x) return;
  var pl = $("#player");
  if (atual === x && !pl.hidden) { atualizarInfo(x); return; }
  atual = x;
  pl.hidden = false;
  document.body.classList.add("travado");
  $("#pl-topo-titulo").textContent = x.title_pt;
  document.title = x.title_pt + " — Órbita do Saber";
  montarVideo(x, tempoDe(id));
  atualizarInfo(x);
  $("#pl-scroll").scrollTop = 0;
  $("#pl-fechar").focus({ preventScroll: true });
}
function atualizarInfo(x) {
  var na = naLista(x.id);
  var fonteTxt = x.is_official_embed ? "Incorporação oficial — canal detentor" : (ehCCBY(x) ? "Licença livre (CC BY) — fonte" : "Domínio público — fonte");
  $("#pl-info").innerHTML = '<p class="kicker">' + esc(x.category === "Parceiros oficiais" ? "Parceiros oficiais (incorporado do canal oficial)" : x.category) + '</p>'
    + '<h1 id="pl-titulo">' + esc(x.title_pt) + '</h1>'
    + (x.title_original && x.title_original !== x.title_pt ? '<p class="orig">Título original: ' + esc(x.title_original) + '</p>' : "")
    + '<p class="meta">' + [ano(x), duracaoLonga(x)].filter(Boolean).map(esc).join('<span class="dot">•</span>') + selosHtml(x) + '</p>'
    + '<div class="pl-acoes"><button type="button" class="btn secundario" data-lista="' + esc(x.id) + '" aria-pressed="' + na + '">' + (na ? "✓ Na minha lista" : "+ Minha lista") + '</button>'
    + '<a class="btn secundario" href="' + esc(x.page_url) + '" target="_blank" rel="noopener noreferrer">Página de origem ↗</a></div>'
    + '<p class="desc">' + esc(x.description_pt) + '</p>'
    + '<dl class="dados"><div><dt>Ano</dt><dd>' + esc(ano(x) || "Não informado") + '</dd></div>'
    + '<div><dt>Duração</dt><dd>' + esc(duracaoLonga(x)) + '</dd></div>'
    + '<div><dt>Idioma</dt><dd>' + esc(idiomaLongo(x)) + '</dd></div>'
    + '<div><dt>Legendas</dt><dd>' + legendas(x) + '</dd></div>'
    + '<div><dt>Acervo / Canal</dt><dd>' + esc(x.source) + '</dd></div>'
    + '<div><dt>Direitos / Licença</dt><dd>' + esc(x.license) + (x.license_basis ? " — " + esc(x.license_basis) : "") + '</dd></div></dl>'
    + '<p class="fonte">' + fonteTxt + ': <a href="' + esc(x.license_evidence_url || x.page_url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.source) + '</a>'
    + (credito(x) ? ' · Crédito: ' + esc(credito(x)) : "") + '</p>';
  var rel = itens.filter(function (i) { return i.category === x.category && i.id !== x.id; });
  $("#pl-rel").innerHTML = fileira("Mais em " + x.category, rel, { cor: (CATS.filter(function (c) { return c[0] === x.category; })[0] || [])[1] });
  ligarImagens($("#pl-rel"));
}
function salvarPosicao() {
  if (atual && videoEl && videoEl.currentTime > 3 && !videoEl.ended) registrar(atual.id, videoEl.currentTime, videoEl.duration || atual.duration_seconds, false);
}
function fecharPlayer(semRota) {
  salvarPosicao();
  var pl = $("#player");
  if (videoEl) { try { videoEl.pause(); } catch (e) {} }
  $("#pl-palco").innerHTML = "";
  $("#pl-controles").innerHTML = "";
  $("#pl-controles").hidden = true;
  videoEl = null; atual = null;
  pl.hidden = true;
  document.body.classList.remove("travado");
  document.title = "Órbita do Saber — Streaming de Documentários e Educação";
  if (!semRota && rota().nome === "assistir") {
    if (history.length > 1) history.back(); else location.hash = "#/";
  }
  if (rota().nome !== "assistir") pintar();
}
function irPara(id) {
  var h = "#/assistir/" + encodeURIComponent(id);
  if (location.hash === h) abrirPlayer(id); else location.hash = h;
}

/* eventos */
document.addEventListener("click", function (e) {
  var t = e.target.closest("button, a");
  if (!t) return;
  if (t.hasAttribute("data-sub")) {
    aplicarLegenda(t.getAttribute("data-sub"));
    return;
  }
  if (t.hasAttribute("data-audio")) {
    trocarAudio(t.getAttribute("data-audio"));
    return;
  }
  if (t.hasAttribute("data-rm")) {
    e.stopPropagation();
    registrar(t.getAttribute("data-rm"), 0, 0, true);
    pintar();
    return;
  }
  if (t.hasAttribute("data-id")) { irPara(t.getAttribute("data-id")); return; }
  if (t.hasAttribute("data-lista")) {
    var id = t.getAttribute("data-lista"), on = alternarLista(id);
    t.setAttribute("aria-pressed", String(on));
    t.textContent = on ? "✓ Na minha lista" : "+ Minha lista";
    if (rota().nome === "lista") pintarLista();
    return;
  }
  if (t.hasAttribute("data-cat")) {
    estado.cat = t.getAttribute("data-cat");
    if (rota().nome !== "inicio") history.replaceState(null, "", "#/");
    pintarChips(); pintar(); window.scrollTo(0, 0);
    return;
  }
  if (t.hasAttribute("data-ver")) {
    estado.cat = t.getAttribute("data-ver");
    pintarChips(); pintar(); window.scrollTo(0, 0);
    return;
  }
  if (t.classList.contains("seta")) {
    var tr = t.parentNode.querySelector(".trilho");
    if (tr) tr.scrollBy({ left: (t.classList.contains("esq") ? -1 : 1) * Math.max(tr.clientWidth * 0.8, 260), behavior: "smooth" });
    return;
  }
  if (t.id === "pl-fechar") { fecharPlayer(false); return; }
  if (t.id === "busca-limpar") { estado.busca = ""; $("#busca").value = ""; t.hidden = true; pintar(); $("#busca").focus(); }
});
$("#busca").addEventListener("input", function () {
  estado.busca = this.value;
  $("#busca-limpar").hidden = !this.value;
  if (rota().nome === "lista" && this.value) { history.replaceState(null, "", "#/"); }
  pintar();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !$("#player").hidden) fecharPlayer(false);
});
window.addEventListener("hashchange", function () {
  if (rota().nome === "inicio" && !$("#player").hidden) fecharPlayer(true);
  pintar();
});
window.addEventListener("pagehide", salvarPosicao);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") salvarPosicao(); });
Array.prototype.forEach.call(document.querySelectorAll('.menu a[href="#/"]'), function (a) {
  a.addEventListener("click", function () { estado.busca = ""; estado.cat = ""; $("#busca").value = ""; $("#busca-limpar").hidden = true; pintarChips(); setTimeout(pintar, 0); });
});

/* carga */
fetch("data/catalogo.json", { cache: "no-cache" })
  .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then(function (dados) {
    var arr = Array.isArray(dados) ? dados : (dados.itens || dados.items || []);
    itens = arr.filter(function (x) { return visivelNoBrasil(x) && !proibido(x) && (x.video_file_url || x.embed_url); }).map(function (x) {
      x.id = x.source_id; return x;
    });
    itens.forEach(function (x) { porId[x.id] = x; });
    window.ORBITA = { itens: itens, total: arr.length, visivelNoBrasil: visivelNoBrasil, aplicarLegenda: aplicarLegenda, trocarAudio: trocarAudio };
    pintarChips();
    pintar();
  })
  .catch(function () {
    $("#conteudo").insertAdjacentHTML("afterbegin", '<p class="aviso">Não foi possível carregar o catálogo agora. Tente recarregar a página.</p>');
  });
})();
