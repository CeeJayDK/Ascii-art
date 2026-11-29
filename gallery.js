(async () =>
{
	const view = document.querySelector('.gallery-view'), art = document.getElementById('artwork');

	// ── Fonts: installed ones are offered when this computer has them; web fonts load when picked ──
	const INSTALLED = ['Courier New', 'Consolas', 'Lucida Console', 'Cascadia Mono', 'Lucida Sans Typewriter',
		'Andale Mono', 'Monaco', 'Menlo', 'DejaVu Sans Mono', 'Liberation Mono'];
	const WEB = ['Cousine', 'Courier Prime', 'Inconsolata', 'Source Code Pro', 'IBM Plex Mono', 'JetBrains Mono',
		'Fira Mono', 'Roboto Mono', 'Ubuntu Mono', 'Noto Sans Mono', 'PT Mono', 'Space Mono', 'Anonymous Pro', 'VT323'];

	const ctx = document.createElement('canvas').getContext('2d');
	const width = font => { ctx.font = `72px ${font}`; return ctx.measureText('mmmmmmmmmmlli 0O#@WW').width; };
	const installed = name => ['monospace', 'sans-serif', 'serif'].some(base => width(`"${name}", ${base}`) !== width(base));

	const select = document.getElementById('art-font');
	const group = (label, names, isWeb) =>
	{
		const g = document.createElement('optgroup');
		g.label = label;
		for (const name of names)
		{
			const o = new Option(name, name);
			o.dataset.web = isWeb ? '1' : '';
			if (!isWeb && !installed(name)) { o.disabled = true; o.textContent += ' (not installed)'; }
			g.append(o);
		}
		select.append(g);
	};
	group('On this computer', INSTALLED, false);
	group('Web fonts', WEB, true);

	const loaded = new Set(['JetBrains Mono']);
	async function setFont(name)
	{
		const web = select.selectedOptions[0]?.dataset.web === '1';
		if (web && !loaded.has(name))
		{
			const link = document.createElement('link');
			link.rel = 'stylesheet';
			link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&display=swap`;
			document.head.append(link);
			loaded.add(name);
			await new Promise(r => { link.onload = link.onerror = r; });
			try { await document.fonts.load(`16px "${name}"`); } catch {}
		}
		art.style.fontFamily = `"${name}", monospace`;
	}
	select.addEventListener('change', () => setFont(select.value));
	// Courier New when it is there, else Cousine (made to the same measurements)
	select.value = installed('Courier New') ? 'Courier New' : 'Cousine';
	setFont(select.value);

	// ── Size ──
	const size = document.getElementById('art-size');
	size.addEventListener('input', () =>
	{
		art.style.fontSize = `${size.value}px`;
		document.getElementById('size-label').value = `${size.value} px`;
	});

	// ── Colours ──
	const colorButtons = document.querySelectorAll('[data-colors]');
	colorButtons.forEach(b => b.addEventListener('click', () =>
	{
		art.classList.toggle('light', b.dataset.colors === 'light');
		colorButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
	}));

	// the buttons under a long piece take you back up to the start of the next one
	document.querySelectorAll('.steps.bottom a').forEach(a => a.addEventListener('click', () =>
	{
		if (a.hasAttribute('href')) view.scrollIntoView();
	}));

	// ← and → step too, except while a control (the font list, the size slider) has the keys
	addEventListener('keydown', e =>
	{
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input, select, textarea')) return;
		const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
		const link = step && document.querySelector(`.steps:not(.bottom) [data-step="${step}"]`);
		if (!link || !link.hasAttribute('href')) return;
		e.preventDefault();
		location.hash = link.getAttribute('href');
		if (view.getBoundingClientRect().top < 0) view.scrollIntoView();
	});

	// ── Colour on or off (on by default; greyed out for pieces without colour) ──
	const tint = document.getElementById('art-tint');
	tint.addEventListener('change', () => art.classList.toggle('mono', !tint.checked));

	// ── The collection ──
	let works;
	function show()
	{
		const key = location.hash.slice(1), work = works.find(w => w.id === key) || works[0];
		const i = works.indexOf(work);
		document.getElementById('work-title').textContent = work.title;
		const desc = document.getElementById('work-description');
		desc.textContent = work.desc;
		if (work.link)          // e.g. where I wrote about how I made it
		{
			const a = Object.assign(document.createElement('a'), { href: work.link.url, textContent: work.link.text, target: '_blank', rel: 'noopener' });
			desc.append(' ', a);
		}
		document.getElementById('work-number').textContent = `${String(i + 1).padStart(2, '0')} / ${String(works.length).padStart(2, '0')}`;
		art.innerHTML = work.html;
		tint.disabled = !art.querySelector('[style*="color" i], .tint-light');
		document.getElementById('download').href = `texts/${work.id}.txt`;
		document.querySelectorAll('[data-step]').forEach(a =>
		{
			const w = works[i + Number(a.dataset.step)];
			if (w) { a.href = `#${w.id}`; a.removeAttribute('aria-disabled'); }
			else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
		});
		document.querySelectorAll('[data-work]').forEach(a => a.setAttribute('aria-current', String(a.dataset.work === work.id)));
		document.title = `${work.title} · ASCII art · CeeJay.dk`;
		view.setAttribute('aria-busy', 'false');
	}
	try
	{
		const r = await fetch('collection.json');
		if (!r.ok) throw Error();
		works = await r.json();
		show();
		addEventListener('hashchange', show);
	}
	catch
	{
		document.getElementById('work-title').textContent = 'The collection could not load.';
		document.getElementById('work-description').textContent = 'Please reload the page.';
		view.setAttribute('aria-busy', 'false');
	}
})();
