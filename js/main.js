// ===== 2. Меню-«бургер» на телефоне =====
const burger = document.querySelector('.burger');
const nav = document.querySelector('.nav');
const header = document.querySelector('.header');
let menuOpenedAt = null;

function setMenu(open) {
	menuOpenedAt = open ? window.scrollY : null;
	nav.classList.toggle('is-open', open);
	burger.setAttribute('aria-expanded', String(open));
	burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

burger.addEventListener('click', () => setMenu(menuOpenedAt === null));

document.addEventListener('click', (event) => {
	if (menuOpenedAt !== null && !nav.contains(event.target) && !burger.contains(event.target)) {
		setMenu(false);
	}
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
	const scrollY = window.scrollY;
	header.classList.toggle('is-scrolled', scrollY > 10);
	if (menuOpenedAt !== null && Math.abs(scrollY - menuOpenedAt) >= 64) {
		setMenu(false);
	}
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
	}, { threshold: 0, rootMargin: '0px 0px -12px 0px' });

	const observeReveals = () => revealItems.forEach((item) => observer.observe(item));
	document.documentElement.classList.add('reveal-ready');
	if (isPageReload) {
		requestAnimationFrame(() => requestAnimationFrame(observeReveals));
	} else {
		observeReveals();
	}
}

// ===== 5. Стопка демо-макетов и полноразмерный просмотр =====
const gallery = document.querySelector('.demo-gallery');

if (gallery) {
	const stack = gallery.querySelector('.demo-gallery__stack');
	const cards = [...stack.querySelectorAll('.demo-gallery__card')];
	const dialog = gallery.querySelector('.demo-gallery__dialog');
	const preview = gallery.querySelector('.demo-gallery__preview');
	const caption = gallery.querySelector('#demo-gallery-caption');
	const stackCount = gallery.querySelector('.demo-gallery__count');
	let stackSwipe = null;
	let ignoreSwipeClick = false;
	stackCount.textContent = `1 / ${cards.length}`;
	let selected = -1;
	let swipeStart = null;
	let stackAnimations = [];
	let queuedStackSteps = 0;
	const stackDuration = 490;
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	async function showThumbnails() {
		const root = document.documentElement;
		const thumbnails = cards.map((card) => card.querySelector('img').decode().catch(() => {}));
		stack.setAttribute('aria-busy', 'true');
		if (root.classList.contains('gallery-reloading')) {
			for (const [index, ready] of thumbnails.entries()) {
				await ready;
				await new Promise((resolve) => requestAnimationFrame(resolve));
				cards[index].classList.add('is-loaded');
			}
		} else {
			await Promise.all(thumbnails);
		}
		stack.removeAttribute('aria-busy');
		root.classList.remove('gallery-loading', 'gallery-reloading');
	}

	showThumbnails();

	function selectDemo(index) {
		selected = (index + cards.length) % cards.length;
		const image = cards[selected].querySelector('img');
		preview.src = image.dataset.fullSrc;
		preview.alt = image.alt;
		caption.textContent = `${selected + 1} / ${cards.length} · ${image.alt}`;
		if (!dialog.open) dialog.showModal();
	}

	function stepDemo(direction) {
		selectDemo(selected + direction);
	}

	function updateStackSpeed() {
		const playbackRate = Math.min(1 + Math.abs(queuedStackSteps) * 0.3, 3.4);
		stackAnimations.forEach((animation) => animation.updatePlaybackRate(playbackRate));
	}

	function runStackQueue() {
		while (queuedStackSteps && !stackAnimations.length) {
			const direction = Math.sign(queuedStackSteps);
			queuedStackSteps -= direction;
			animateStackStep(direction);
			if (!stackAnimations.length) continue;

			updateStackSpeed();
			Promise.allSettled(stackAnimations.map((animation) => animation.finished)).then(() => {
				stackAnimations = [];
				runStackQueue();
			});
		}
	}

	function stepStack(direction) {
		if (stack.hasAttribute('aria-busy')) return;
		queuedStackSteps += direction;
		if (stackAnimations.length) {
			updateStackSpeed();
		} else {
			runStackQueue();
		}
	}

	function animateStackStep(direction) {
		const card = direction > 0 ? stack.firstElementChild : stack.lastElementChild;
		const restoreFocus = document.activeElement === card;
		const shouldAnimate = !reducedMotion.matches;
		const startPositions = shouldAnimate ? cards.map((item) => item.getBoundingClientRect().left) : [];

		if (direction > 0) {
			stack.append(card);
		} else {
			stack.prepend(card);
		}

		const frontIndex = (cards.indexOf(stack.lastElementChild) + 1) % cards.length;
		stackCount.textContent = `${frontIndex + 1} / ${cards.length}`;
		if (restoreFocus) card.focus({ preventScroll: true });
		if (!shouldAnimate) return;

		const endPositions = cards.map((item) => item.getBoundingClientRect().left);
		const rightEdge = stack.getBoundingClientRect().right;
		const advancing = direction > 0;
		stackAnimations = cards.map((item, index) => {
			const start = { transform: `translateX(${startPositions[index] - endPositions[index]}px)` };
			const end = { transform: 'translateX(0)' };
			if (item !== card) {
				return item.animate([start, end], { duration: stackDuration, easing: 'ease-in-out' });
			}

			// Меняем порядок слоёв в момент, когда карточка целиком скрыта за правым краем.
			const exit = {
				transform: `translateX(${rightEdge - endPositions[index]}px)`,
				offset: advancing ? 0.58 : 0.42,
			};
			const startLayer = advancing ? -1 : 4;
			const endLayer = advancing ? 4 : -1;
			return item.animate([
				{ ...start, zIndex: startLayer, easing: 'ease-in' },
				{ ...exit, zIndex: startLayer },
				{ ...exit, zIndex: endLayer, easing: 'ease-out' },
				{ ...end, zIndex: endLayer },
			], { duration: stackDuration });
		});
	}

	stack.addEventListener('pointerdown', (event) => {
		if (!event.isPrimary) return;
		ignoreSwipeClick = false;
		if (event.pointerType === 'touch') {
			stackSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
		}
	});
	stack.addEventListener('pointercancel', (event) => {
		if (stackSwipe?.id === event.pointerId) stackSwipe = null;
	});
	stack.addEventListener('pointerup', (event) => {
		if (stackSwipe?.id !== event.pointerId) return;
		const distance = event.clientX - stackSwipe.x;
		const verticalDistance = event.clientY - stackSwipe.y;
		stackSwipe = null;
		if (Math.abs(distance) < 40 || Math.abs(distance) <= Math.abs(verticalDistance)) return;
		ignoreSwipeClick = true;
		stepStack(distance < 0 ? 1 : -1);
	});
	stack.addEventListener('click', (event) => {
		if (!ignoreSwipeClick || event.detail === 0) return;
		ignoreSwipeClick = false;
		event.stopPropagation();
	}, { capture: true });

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
