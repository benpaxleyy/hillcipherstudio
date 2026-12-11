(() => {
  const M = 26, $ = id => document.getElementById(id), mod = a => ((a % M) + M) % M;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const modInv = a => { a = mod(a); for (let x = 1; x < M; x++) if (a * x % M === 1) return x; return null; };
  const minor = (m, r, c) => m.filter((_, i) => i !== r).map(row => row.filter((_, j) => j !== c));
  const det = m => m.length === 1 ? m[0][0] : m.length === 2 ? m[0][0] * m[1][1] - m[0][1] * m[1][0]
    : m[0].reduce((s, x, j) => s + (j % 2 ? -1 : 1) * x * det(minor(m, 0, j)), 0);
  const inverse = m => {
    const d = mod(det(m)), di = modInv(d), k = m.length;
    if (di === null || gcd(d, M) !== 1) return null;
    return m.map((_, i) => m.map((_, j) => {
      const c = k === 2 ? (i === j ? m[1 - i][1 - j] : -m[i][j]) : ((i + j) % 2 ? -1 : 1) * det(minor(m, j, i));
      return mod(di * c);
    }));
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ch = x => String.fromCharCode(65 + x);
  const mx = (m, cls = '') => `<div class="mx ${cls}" style="--n:${m[0].length}">${m.map(r => r.map(x => `<i>${x}</i>`).join('')).join('')}</div>`;

  const DEF = { 2: [3, 3, 2, 5], 3: [6, 24, 1, 13, 16, 10, 20, 17, 15] };
  let n = 2, mode = 'enc', res = null, step = 0, hist = [];
  try { hist = JSON.parse(localStorage.getItem('hc_hist') || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
  const saveHist = () => { try { localStorage.setItem('hc_hist', JSON.stringify(hist)); } catch (e) { } };

  const shape = v => Array.from({ length: n }, (_, i) => v.slice(i * n, i * n + n));
  const hide = () => { res = null; $('out').hidden = true; $('viz').hidden = true; };

  function buildGrid(vals) {
    const g = $('grid'); g.innerHTML = ''; g.style.setProperty('--n', n);
    vals.forEach((v, i) => {
      const e = document.createElement('input');
      e.type = 'number'; e.inputMode = 'numeric'; e.min = 0; e.max = 25; e.value = v;
      e.setAttribute('aria-label', `Baris ${Math.floor(i / n) + 1} kolom ${i % n + 1}`);
      e.oninput = () => { syncWord(); status(); };
      g.append(e);
    });
    syncWord(); status();
  }
  function readKey() {
    const v = [...$('grid').children].map(e => e.value === '' ? NaN : parseInt(e.value, 10));
    return v.some(isNaN) ? null : shape(v.map(mod));
  }
  const syncWord = () => { const k = readKey(); $('word').value = k ? k.flat().map(ch).join('') : ''; };
  function status() {
    const k = readKey(), s = $('status');
    if (!k) { s.className = 'status bad'; s.innerHTML = '<b>Isi semua sel matriks dengan angka.</b>'; $('inv').innerHTML = ''; return false; }
    const d = mod(det(k)), g = gcd(d, M), inv = inverse(k);
    s.className = 'status ' + (inv ? 'ok' : 'bad');
    s.innerHTML = `<b>${inv ? 'Kunci valid' : 'Kunci tidak valid'}</b><span>det K mod 26 = ${d} · FPB(${d}, 26) = ${g}</span>`;
    $('inv').innerHTML = inv ? `<div class="cap">Invers K⁻¹ (mod 26), dipakai saat dekripsi</div>${mx(inv)}`
      : '<div class="cap">Determinan harus relatif prima dengan 26 agar matriks punya invers. Coba ubah angka atau klik "Kunci acak yang valid".</div>';
    return !!inv;
  }
  function setSize(s, vals) {
    n = s; $('s2').setAttribute('aria-pressed', s === 2); $('s3').setAttribute('aria-pressed', s === 3);
    $('word').maxLength = s * s;
    buildGrid(vals && vals.length === s * s && vals.every(Number.isFinite) ? vals : DEF[s]);
    hide();
  }
  function setMode(m, keep) {
    mode = m; $('mEnc').setAttribute('aria-pressed', m === 'enc'); $('mDec').setAttribute('aria-pressed', m === 'dec');
    $('inLbl').textContent = m === 'enc' ? 'Plaintext (teks asli)' : 'Ciphertext (teks sandi)';
    $('go').textContent = m === 'enc' ? 'Enkripsi sekarang' : 'Dekripsi sekarang';
    if (!keep) $('inp').value = m === 'enc' ? 'HELLO WORLD' : '';
    $('err').textContent = ''; hide();
  }
  const apply = (m, t) => {
    let o = '';
    for (let b = 0; b < t.length; b += n) {
      const v = [...t.slice(b, b + n)].map(c => c.charCodeAt(0) - 65);
      m.forEach(r => o += ch(mod(r.reduce((s, x, j) => s + x * v[j], 0))));
    }
    return o;
  };

  function run() {
    const k = readKey(), err = $('err'); err.textContent = '';
    if (!k || !status()) { err.textContent = 'Perbaiki kunci dulu: determinannya harus relatif prima dengan 26.'; return; }
    let t = $('inp').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (!t) { err.textContent = 'Masukkan minimal satu huruf A–Z. Spasi dan simbol diabaikan.'; return; }
    const padCh = $('pad').value; let pad = 0;
    if (mode === 'enc') { while (t.length % n) { t += padCh; pad++; } }
    else if (t.length % n) { err.textContent = `Panjang ciphertext (${t.length} huruf) harus kelipatan ${n}.`; return; }
    const use = mode === 'enc' ? k : inverse(k), blocks = [];
    for (let b = 0; b < t.length; b += n) {
      const blk = t.slice(b, b + n), v = [...blk].map(c => c.charCodeAt(0) - 65);
      const sums = use.map(r => r.reduce((s, x, j) => s + x * v[j], 0)), vals = sums.map(mod);
      blocks.push({
        blk, v, sums, vals, out: vals.map(ch).join(''),
        calc: use.map((r, i) => `${r.map((x, j) => `${x}×${v[j]}`).join(' + ')} = ${sums[i]} ≡ ${vals[i]}`)
      });
    }
    const out = blocks.map(b => b.out).join('');
    const back = apply(mode === 'enc' ? inverse(k) : k, out);
    res = { out, use, blocks, pad, ok: back === t, k }; step = 0; render();
    hist.unshift({ mode, n, key: k.flat().join(','), inp: $('inp').value.slice(0, 500), out, time: new Date().toLocaleString('id-ID') });
    hist = hist.slice(0, 20); saveHist(); renderHist();
  }
  function render() {
    if (!res) return;
    $('out').hidden = false; $('viz').hidden = false;
    $('outTitle').textContent = mode === 'enc' ? 'Ciphertext (hasil enkripsi)' : 'Plaintext (hasil dekripsi)';
    $('outText').textContent = $('group').checked ? res.blocks.map(b => b.out).join(' ') : res.out;
    $('verify').className = 'badge ' + (res.ok ? 'ok' : 'bad');
    $('verify').textContent = res.ok ? 'Terverifikasi: proses kebalikannya mengembalikan teks awal' : 'Verifikasi gagal, periksa kunci';
    $('padNote').textContent = res.pad ? `Ditambahkan ${res.pad} huruf ${$('pad').value} di akhir agar panjang teks kelipatan ${n}.` : '';
    $('rows').innerHTML = res.blocks.map((b, i) => `<tr><td>${i + 1}</td><td>${b.blk}</td><td>[${b.v}]</td><td>${b.calc.join('<br>')}</td><td><b>${b.out}</b></td></tr>`).join('');
    viz();
  }
  function viz() {
    const b = res.blocks[step], col = a => mx(a.map(x => [x]), 'v');
    $('vizBody').innerHTML = `<div class="eq">${mx(res.use)}<span>×</span>${col(b.v)}<span>=</span>${col(b.sums)}<span>mod 26</span>${mx(b.vals.map(x => [x]), 'hl')}</div>` +
      `<p class="letters">${[...b.blk].join(' ')} → ${b.v.join(', ')} → ${b.vals.join(', ')} → <b>${b.out}</b></p>`;
    $('stepLbl').textContent = `Blok ${step + 1} dari ${res.blocks.length}`;
    $('prev').disabled = step === 0; $('next').disabled = step >= res.blocks.length - 1;
  }
  function renderHist() {
    $('hlist').innerHTML = hist.length ? hist.map((h, i) =>
      `<li><div><b>${h.mode === 'enc' ? 'Enkripsi' : 'Dekripsi'} ${Number(h.n)}×${Number(h.n)}</b><small>${esc(h.time)}</small><code>${esc(h.inp)} → ${esc(h.out)}</code></div><button class="btn" data-i="${i}" type="button">Muat</button></li>`).join('')
      : '<li class="empty">Belum ada riwayat. Jalankan enkripsi atau dekripsi pertama Anda.</li>';
  }
  function tab(t) {
    ['calc', 'how', 'hist'].forEach(x => { $(x).hidden = x !== t; $('t-' + x).setAttribute('aria-selected', x === t); });
  }

  ['calc', 'how', 'hist'].forEach(x => $('t-' + x).onclick = () => tab(x));
  $('s2').onclick = () => setSize(2); $('s3').onclick = () => setSize(3);
  $('mEnc').onclick = () => setMode('enc'); $('mDec').onclick = () => setMode('dec');
  $('go').onclick = run;
  $('inp').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); });
  $('group').onchange = render;
  $('word').oninput = e => {
    const w = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); e.target.value = w;
    if (w.length === n * n) { [...$('grid').children].forEach((el, i) => el.value = w.charCodeAt(i) - 65); status(); }
  };
  $('rand').onclick = () => {
    let m, tries = 0;
    do { m = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(Math.random() * M))); tries++; }
    while (!inverse(m) && tries < 500);
    [...$('grid').children].forEach((el, i) => el.value = m.flat()[i]); syncWord(); status();
  };
  $('reset').onclick = () => { setSize(n); setMode(mode); };
  $('prev').onclick = () => { if (step > 0) { step--; viz(); } };
  $('next').onclick = () => { if (res && step < res.blocks.length - 1) { step++; viz(); } };
  $('copy').onclick = function () {
    const b = this, done = t => { b.textContent = t; setTimeout(() => b.textContent = 'Salin', 1600); };
    try { navigator.clipboard.writeText(res.out).then(() => done('Tersalin'), () => done('Salin manual')); } catch (e) { done('Salin manual'); }
  };
  $('dl').onclick = () => {
    const txt = `${mode === 'enc' ? 'Ciphertext' : 'Plaintext'}: ${res.out}\nUkuran kunci: ${n}x${n}\nKunci: ${res.k.flat().join(', ')}\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    a.download = 'hill-cipher-hasil.txt'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('swap').onclick = () => { const o = res.out; setMode(mode === 'enc' ? 'dec' : 'enc', true); $('inp').value = o; };
  $('hlist').onclick = e => {
    const i = e.target.dataset.i; if (i == null) return;
    const h = hist[i]; setSize(Number(h.n) === 3 ? 3 : 2, String(h.key).split(',').map(Number));
    setMode(h.mode === 'dec' ? 'dec' : 'enc', true); $('inp').value = h.inp; tab('calc');
  };
  $('clearHist').onclick = () => { hist = []; saveHist(); renderHist(); };
  $('try').onclick = () => { setSize(2, [3, 3, 2, 5]); setMode('enc', true); $('inp').value = 'HELP'; tab('calc'); run(); };

  const root = document.documentElement, tbtn = $('theme');
  const setTheme = t => { root.dataset.theme = t; tbtn.textContent = t === 'dark' ? 'Mode terang' : 'Mode gelap'; };
  setTheme(matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  tbtn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  setSize(2); renderHist();
})();
