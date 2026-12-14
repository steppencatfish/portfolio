// ===== 2. Меню-«бургер» на телефоне =====
const burger = document.querySelector('.burger');
const nav = document.querySelector('.nav');
const header = document.querySelector('.header');

function setMenu(open) {
	nav.classList.toggle('is-open', open);
	burger.setAttribute('aria-expanded', String(open));
	burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

burger.addEventListener('click', () => {
	const isOpen = burger.getAttribute('aria-expanded') === 'true';
	setMenu(!isOpen);
});

// Закрываем меню, когда нажали на пункт
nav.querySelectorAll('a').forEach((link) => {
	link.addEventListener('click', () => setMenu(false));
});

// Закрываем меню клавишей Esc
document.addEventListener('keydown', (event) => {
	if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
		setMenu(false);
		burger.focus();
	}
});
header.classList.add('menu-ready');

// ===== 3. Тонкая линия под меню, когда страницу прокрутили =====
function updateHeader() {
	header.classList.toggle('is-scrolled', window.scrollY > 10);
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

// ===== 4. Плавное появление блоков при прокрутке =====
const revealItems = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window) {
	// IntersectionObserver следит, когда блок попадает в видимую часть экрана
	const observer = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				entry.target.classList.add('is-visible');
				observer.unobserve(entry.target); // показали один раз — больше не следим
			}
		});
	}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

	revealItems.forEach((item) => observer.observe(item));
	document.documentElement.classList.add('reveal-ready');
}

// ===== 5. Стопка демо-макетов и полноразмерный просмотр =====
const gallery = document.querySelector('.demo-gallery');

if (gallery) {
	const stack = gallery.querySelector('.demo-gallery__stack');
	const cards = [...stack.querySelectorAll('.demo-gallery__card')];
	const dialog = gallery.querySelector('.demo-gallery__dialog');
	const preview = gallery.querySelector('.demo-gallery__preview');
	const caption = gallery.querySelector('#demo-gallery-caption');
	let selected = -1;
	let swipeStart = null;
	let stackAnimations = [];
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	function selectDemo(index) {
		selected = (index + cards.length) % cards.length;
		const image = cards[selected].querySelector('img');
		preview.src = image.src;
		preview.alt = image.alt;
		caption.textContent = `${selected + 1} / ${cards.length} · ${image.alt}`;
		if (!dialog.open) dialog.showModal();
	}

	function stepDemo(direction) {
		selectDemo(selected + direction);
	}

	function stepStack(direction) {
		const card = direction > 0 ? stack.firstElementChild : stack.lastElementChild;
		const restoreFocus = document.activeElement === card;
		const shouldAnimate = !reducedMotion.matches;
		const startPositions = shouldAnimate ? cards.map((item) => item.getBoundingClientRect()) : [];
		stackAnimations.forEach((animation) => animation.cancel());
		stackAnimations = [];

		if (direction > 0) {
			stack.append(card);
		} else {
			stack.prepend(card);
		}

		if (restoreFocus) card.focus({ preventScroll: true });
		if (!shouldAnimate) return;

		const endPositions = cards.map((item) => item.getBoundingClientRect());
		stackAnimations = cards.map((item, index) => {
			const x = startPositions[index].left - endPositions[index].left;
			const y = startPositions[index].top - endPositions[index].top;
			const start = { transform: `translate(${x}px, ${y}px)` };
			const end = { transform: 'translate(0, 0)' };
			const timing = { duration: 380, easing: 'ease-in-out' };
			if (item !== card) return item.animate([start, end], timing);

			if (direction < 0) {
				const image = item.querySelector('img').getBoundingClientRect();
				const exit = { transform: `translate(${-image.right}px, 0)`, offset: 0.68 };
				return item.animate([
					{ ...start, zIndex: 4, easing: 'ease-in' },
					{ ...exit, zIndex: 4 },
					{ ...exit, zIndex: -1, easing: 'ease-out' },
					{ ...end, zIndex: -1 },
				], { duration: 680 });
			}

			return item.animate([
				{ ...start, zIndex: 4 },
				{ transform: `translate(${x * 0.45}px, ${y * 0.4 - 28}px)`, zIndex: 4, offset: 0.5 },
				{ ...end, zIndex: 4 },
			], timing);
		});
	}

	cards.forEach((card, index) => {
		card.addEventListener('click', () => selectDemo(index));
	});

	gallery.querySelectorAll('[data-stack-step]').forEach((button) => {
		button.addEventListener('click', () => stepStack(Number(button.dataset.stackStep)));
	});

	dialog.querySelectorAll('[data-demo-step]').forEach((button) => {
		button.addEventListener('click', () => stepDemo(Number(button.dataset.demoStep)));
	});

	dialog.querySelector('[data-demo-close]').addEventListener('click', () => dialog.close());
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close();
	});

	gallery.addEventListener('keydown', (event) => {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		const direction = event.key === 'ArrowLeft' ? -1 : 1;
		if (dialog.open) {
			stepDemo(direction);
		} else {
			stepStack(direction);
		}
	});

	preview.addEventListener('pointerdown', (event) => {
		if (event.pointerType !== 'touch' || !event.isPrimary) return;
		swipeStart = event.clientX;
		preview.setPointerCapture(event.pointerId);
	});
	preview.addEventListener('pointerup', (event) => {
		if (swipeStart === null || !event.isPrimary) return;
		const distance = event.clientX - swipeStart;
		swipeStart = null;
		if (Math.abs(distance) > 45) stepDemo(distance < 0 ? 1 : -1);
	});
	preview.addEventListener('pointercancel', () => { swipeStart = null; });
}

window.lucide?.createIcons();
