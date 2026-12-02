(() => {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// shared gold -> violet gradient for the wand strokes under headings
	document.body.insertAdjacentHTML('afterbegin',
		'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
		'<linearGradient id="wandg" x1="0" x2="1"><stop offset="0" stop-color="#fff3d1"/><stop offset=".5" stop-color="#e3c27f"/><stop offset="1" stop-color="#9975ff"/></linearGradient>' +
		'</defs></svg>');

	// nav gets a glass background once we leave the hero
	const nav = document.querySelector('.top');
	const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
	addEventListener('scroll', onScroll, {passive: true});
	onScroll();

	// headings draw their wand line when they come into view
	const seen = new IntersectionObserver((es) => es.forEach((e) => {
		if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
	}), {threshold: 0.6});
	document.querySelectorAll('.sec-h').forEach((h) => seen.observe(h));
	// the star appears only when its line has finished drawing
	document.querySelectorAll('.sec-h').forEach((h) => {
		const line = h.querySelector('.wand .line');
		if (!line) return;
		line.addEventListener('transitionend', (e) => { if (e.propertyName === 'stroke-dashoffset') h.classList.add('done'); });
	});
	if (reduce) document.querySelectorAll('.sec-h').forEach((h) => h.classList.add('done'));

	// loops: load + play only while on screen
	const vis = new IntersectionObserver((es) => es.forEach((e) => {
		const v = e.target;
		if (e.isIntersecting) {
			if (!v.src && v.dataset.src) v.src = v.dataset.src;
			if (!reduce) v.play().catch(() => {});
		} else v.pause();
	}), {threshold: 0.25});
	document.querySelectorAll('.loop video').forEach((v) => vis.observe(v));
	const hero = document.querySelector('.hero-bg');
	if (hero) {
		if (reduce) hero.removeAttribute('autoplay'), hero.pause();
		new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? hero.play().catch(() => {}) : hero.pause())).observe(hero);
	}

	// lightbox
	const lb = document.getElementById('lb');
	const stage = lb.querySelector('.lb-stage');
	const lbDl = lb.querySelector('.lb-dl');
	const shots = [...document.querySelectorAll('.shot .open')];
	let idx = -1;
	const show = (btn) => {
		stage.innerHTML = '';
		const loop = !!btn.dataset.video;
		if (loop) {
			const v = document.createElement('video');
			Object.assign(v, {src: btn.dataset.video, muted: true, loop: true, autoplay: true, playsInline: true});
			stage.append(v);
			lbDl.href = btn.closest('figure').querySelector('a.dl').href;
			lbDl.querySelector('span').textContent = 'Download';
			idx = -1;
		} else {
			const img = new Image();
			img.src = btn.dataset.img;
			img.alt = btn.getAttribute('aria-label') || '';
			stage.append(img);
			lbDl.href = btn.dataset.dl;
			lbDl.querySelector('span').textContent = 'Download 4K';
			idx = +btn.dataset.i;
		}
		lb.querySelectorAll('.lb-nav').forEach((n) => (n.hidden = loop));
		lb.hidden = false;
		document.body.style.overflow = 'hidden';
	};
	const close = () => { lb.hidden = true; stage.innerHTML = ''; document.body.style.overflow = ''; };
	const step = (d) => { if (idx >= 0) show(shots[(idx + d + shots.length) % shots.length]); };
	document.querySelectorAll('.open').forEach((b) => b.addEventListener('click', () => show(b)));
	lb.querySelector('.lb-x').onclick = close;
	lb.querySelector('.prev').onclick = () => step(-1);
	lb.querySelector('.next').onclick = () => step(1);
	lb.addEventListener('click', (e) => { if (e.target === lb || e.target === stage) close(); });
	addEventListener('keydown', (e) => {
		if (lb.hidden) return;
		if (e.key === 'Escape') close();
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'ArrowRight') step(1);
	});

	if (reduce) return;

	// drifting light motes, like the glowing jungle at night
	const mc = document.getElementById('motes');
	const mx = mc.getContext('2d');
	const cols = ['227,194,127', '153,117,255', '99,214,207'];
	let motes = [];
	const sizeMotes = () => {
		const dpr = Math.min(devicePixelRatio, 2);
		mc.width = innerWidth * dpr; mc.height = innerHeight * dpr;
		mx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const n = Math.round(Math.min(46, innerWidth / 30));
		motes = Array.from({length: n}, () => ({
			x: Math.random() * innerWidth, y: Math.random() * innerHeight,
			r: 0.6 + Math.random() * 1.6, s: 0.08 + Math.random() * 0.22,
			p: Math.random() * 6.28, c: cols[(Math.random() * 3) | 0],
		}));
	};
	sizeMotes();
	addEventListener('resize', sizeMotes);

	// wand-light trail on the hero: move the mouse and you draw
	const tc = document.getElementById('trail');
	const tx = tc.getContext('2d');
	const heroEl = document.querySelector('.hero');
	let pts = [];
	const sizeTrail = () => {
		const dpr = Math.min(devicePixelRatio, 2);
		tc.width = heroEl.clientWidth * dpr; tc.height = heroEl.clientHeight * dpr;
		tx.setTransform(dpr, 0, 0, dpr, 0, 0);
	};
	sizeTrail();
	addEventListener('resize', sizeTrail);
	heroEl.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		const r = heroEl.getBoundingClientRect();
		pts.push({x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now()});
	});

	const LIFE = 520;
	const frame = (now) => {
		mx.clearRect(0, 0, innerWidth, innerHeight);
		for (const m of motes) {
			m.y -= m.s; m.x += Math.sin(now / 2400 + m.p) * 0.12;
			if (m.y < -10) { m.y = innerHeight + 10; m.x = Math.random() * innerWidth; }
			const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(now / 900 + m.p * 3));
			mx.beginPath();
			mx.fillStyle = `rgba(${m.c},${a})`;
			mx.shadowColor = `rgba(${m.c},1)`; mx.shadowBlur = 8;
			mx.arc(m.x, m.y, m.r, 0, 6.283);
			mx.fill();
		}
		mx.shadowBlur = 0;

		pts = pts.filter((p) => now - p.t < LIFE);
		tx.clearRect(0, 0, tc.width, tc.height);
		if (pts.length > 1 && scrollY < innerHeight) {
			tx.lineCap = 'round'; tx.lineJoin = 'round';
			for (let i = 1; i < pts.length; i++) {
				const a = pts[i - 1], b = pts[i];
				const k = 1 - (now - b.t) / LIFE;            // 1 = fresh, 0 = gone
				const hue = i / pts.length;                  // tail violet, tip gold
				const c = hue > 0.6 ? '255,236,190' : hue > 0.3 ? '227,194,127' : '170,140,255';
				tx.strokeStyle = `rgba(${c},${k * 0.9})`;
				tx.shadowColor = `rgba(${c},${k})`; tx.shadowBlur = 14;
				tx.lineWidth = 1 + 2.4 * k;
				tx.beginPath(); tx.moveTo(a.x, a.y); tx.lineTo(b.x, b.y); tx.stroke();
			}
		}
		requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);
})();
