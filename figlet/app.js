import { t as figlet } from './lib/figlet.js';

const $ = id => document.getElementById(id);
const GROUPS = { mine: 'My fonts', ascii: 'ASCII fonts', blocks: 'Drawn with special characters', c64: 'From Commodore 64 programs', x11: 'From X Window', banner: 'Unix banner' };
const text = $('text'), list = $('fonts'), all = $('all'), frames = document.querySelectorAll('.artwork');
let fonts = [], shown = [], font, view = 'one';

// ── Fonts: each one is fetched the first time it is used ──
const loading = new Map();
const load = f =>
{
	if (!loading.has(f.id))
	{
		const job = fetch(`fonts/${f.id}.txt`).then(r => { if (!r.ok) throw Error(); return r.text(); }).then(t => figlet.parseFont(f.id, t));
		job.catch(() => loading.delete(f.id));
		loading.set(f.id, job);
	}
	return loading.get(f.id);
};
const blank = (f, ch) => !figlet.figFonts[f.id][ch.codePointAt(0)]?.some(row => row.replaceAll(f.hard, '').trim());

function draw(f)
{
	const face = figlet.figFonts[f.id];
	f.hard = face.options.hardBlank;
	// a font without small letters shows capitals instead
	const chars = [...text.value.replace(/\t/g, ' ')].map(c => /[a-z]/.test(c) && blank(f, c) && !blank(f, c.toUpperCase()) ? c.toUpperCase() : c);
	const missing = [...new Set(chars.filter(c => !/\s/.test(c) && blank(f, c)))];
	const width = Number($('width').value);
	let rows = figlet.textSync(chars.join(''), { font: f.id, horizontalLayout: $('spacing').value, ...(width ? { width, whitespaceBreak: true } : {}) }).split('\n').map(r => r.trimEnd());
	while (rows.length && !rows[0]) rows.shift();
	while (rows.length && !rows.at(-1)) rows.pop();
	const margin = Math.min(...rows.filter(Boolean).map(r => r.search(/\S/)));
	return { art: rows.map(r => r.slice(margin)).join('\n'), missing };
}

// ── The chosen font ──
let turn = 0;
async function showOne()
{
	const mine = ++turn, f = font;
	try
	{
		await load(f);
		if (mine !== turn) return;
		const { art, missing } = draw(f);
		$('out').textContent = art;
		$('out').className = f.group === 'blocks' ? 'blocks' : '';
		$('comment').textContent = figlet.figFonts[f.id].comment.trim();
		$('about').hidden = !$('comment').textContent;
		$('note').textContent = missing.length ? `This font has no ${missing.join(' ')}` : '';
	}
	catch
	{
		if (mine !== turn) return;
		$('out').textContent = '';
		$('note').textContent = `The font ${f.name} could not load. Please try again.`;
	}
}

// ── Every font, drawn as they scroll into view ──
const seen = new IntersectionObserver(entries => entries.forEach(async ({ isIntersecting, target }) =>
{
	if (!isIntersecting) return;
	seen.unobserve(target);
	const f = fonts.find(x => x.id === target.dataset.id), pre = target.querySelector('pre');
	try { await load(f); pre.textContent = draw(f).art; } catch { pre.textContent = '(could not load)'; }
}), { rootMargin: '600px' });
function showAll()
{
	seen.disconnect();
	all.replaceChildren(...shown.map(f =>
	{
		const s = document.createElement('section'), a = document.createElement('a'), pre = document.createElement('pre');
		s.dataset.id = f.id;
		a.href = `#${f.id}`; a.textContent = f.name;
		if (f.group === 'blocks') pre.className = 'blocks';
		s.append(a, pre);
		seen.observe(s);
		return s;
	}));
}
function setView(v)
{
	view = v;
	$('one').hidden = v !== 'one';
	all.hidden = v !== 'all';
	document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
	redraw();
}
const redraw = () => view === 'all' ? showAll() : showOne();

// ── The list on the left ──
function fillList()
{
	const q = $('find').value.trim().toLowerCase();
	shown = fonts.filter(f => f.name.toLowerCase().includes(q));
	const items = [];
	let group;
	for (const f of shown)
	{
		if (f.group !== group)
		{
			group = f.group;
			const h = document.createElement('h3');
			h.textContent = `${GROUPS[group]} (${shown.filter(x => x.group === group).length})`;
			items.push(h);
		}
		const a = document.createElement('a');
		a.href = `#${f.id}`; a.textContent = f.name; a.dataset.id = f.id;
		items.push(a);
	}
	if (!shown.length) { const p = document.createElement('p'); p.textContent = 'No font by that name.'; items.push(p); }
	list.replaceChildren(...items);
	mark();
}
function mark()
{
	if (!font) return;
	list.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', String(a.dataset.id === font.id)));
	const i = shown.indexOf(font), at = list.querySelector('[aria-current="true"]');
	$('number').textContent = i < 0 ? `${shown.length} fonts` : `${i + 1} / ${shown.length}`;
	document.querySelectorAll('[data-step]').forEach(a =>
	{
		const f = shown[i < 0 ? 0 : i + Number(a.dataset.step)];
		if (f) { a.href = `#${f.id}`; a.removeAttribute('aria-disabled'); }
		else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
	});
	if (at && (at.offsetTop < list.scrollTop || at.offsetTop + at.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = at.offsetTop - list.clientHeight / 2;
}
function pick()
{
	const id = location.hash.slice(1);
	font = fonts.find(f => f.id === id) || font || fonts.find(f => f.id === 'swan');
	$('name').textContent = font.name;
	$('flf').href = `fonts/${font.id}.txt`;
	$('flf').download = `${font.name}.flf`;
	document.title = `${font.name} · FIGlet generator · CeeJay.dk`;
	mark();
	setView('one');
}

// ── Controls ──
let wait;
const later = () => { clearTimeout(wait); wait = setTimeout(redraw, view === 'all' ? 300 : 0); };
text.addEventListener('input', later);
$('spacing').addEventListener('change', redraw);
$('width').addEventListener('change', redraw);
$('find').addEventListener('input', () => { fillList(); if (view === 'all') later(); });
$('size').addEventListener('input', () =>
{
	frames.forEach(a => a.style.fontSize = `${$('size').value}px`);
	$('size-label').value = `${$('size').value} px`;
});
document.querySelectorAll('[data-colors]').forEach(b => b.addEventListener('click', () =>
{
	frames.forEach(a => a.classList.toggle('light', b.dataset.colors === 'light'));
	document.querySelectorAll('[data-colors]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}));
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
// clicking the font that is already chosen changes no address, so take it from here
all.addEventListener('click', e => { if (e.target.hash === location.hash) setView('one'); if (e.target.hash) document.querySelector('.gallery-view').scrollIntoView(); });

$('copy').addEventListener('click', async () =>
{
	try { await navigator.clipboard.writeText($('out').textContent); $('copy').textContent = 'Copied'; }
	catch { getSelection().selectAllChildren($('out')); $('copy').textContent = 'Selected, press Ctrl+C'; }
	setTimeout(() => $('copy').textContent = 'Copy', 1800);
});
$('save').addEventListener('click', () =>
{
	const a = document.createElement('a');
	a.href = URL.createObjectURL(new Blob([$('out').textContent.replaceAll('\n', '\r\n') + '\r\n'], { type: 'text/plain' }));
	a.download = `${font.id}.txt`;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// ← and → step through the fonts, except while a control has the keys
addEventListener('keydown', e =>
{
	if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input, select, textarea, #out')) return;
	const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], a = step && document.querySelector(`[data-step="${step}"]`);
	if (!a?.hasAttribute('href')) return;
	e.preventDefault();
	location.hash = a.getAttribute('href');
});

try
{
	const r = await fetch('fonts.json');
	if (!r.ok) throw Error();
	fonts = await r.json();
	fillList();
	pick();
	addEventListener('hashchange', pick);
}
catch { $('name').textContent = 'The fonts could not load. Please reload the page.'; }
