

(() => {
	'use strict';

	const SETTINGS = {
		start: {
			style: 'basalt',
			mode: 'light',
			palette: null,
			surfaces: 'tinted',
			gradients: 'on',
			header: 'hairline',
			sticky: 'on',
			sidebar: 'quiet',
			menuWidth: 'wide',
		},
		visitorsCanChange: [
			'style',
			'palette',
			'surfaces',
			'gradients',
			'header',
			'sticky',
			'sidebar',
			'menuWidth',
		],
	};

	const html = document.documentElement;
	const MODE_KEY = 'basalt-mode';
	const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

	const THEMES = {
		basalt: {
			label: 'Basalt',
			palette: 'electric',
			builtOn: null,
			mark: 'basalt-mark.svg',
			logo: ['basalt-logo-art', 'basalt-logo-word', 'basalt-logo-plan'],
			fonts: ['schibsted-grotesk', 'chivo-mono'],
			looks: {},
		},
		lucy: {
			label: 'Lucy',
			palette: 'harbor',
			builtOn: 'basalt',
			mark: 'lucy-mark.svg',
			logo: ['basalt-logo-lucy'],
			fonts: ['outfit', 'onest'],
			looks: {},
		},
		aura: {
			label: 'Aura',
			palette: 'pastelpop',
			builtOn: 'lucy',
			mark: 'aura-mark.svg',
			logo: ['basalt-logo-aura'],
			fonts: ['outfit', 'onest'],
			looks: { header: 'floating', sticky: 'off', sidebar: 'floating' },
		},
		opal: {
			label: 'Opal',
			palette: 'tide',
			builtOn: 'lucy',
			mark: 'opal-mark.svg',
			logo: ['basalt-logo-opal'],
			fonts: ['outfit', 'onest'],
			looks: { sidebar: 'ink' },
		},
		iris: {
			label: 'Iris',
			palette: 'electric',
			builtOn: 'lucy',
			mark: 'iris-mark.svg',
			logo: ['basalt-logo-iris'],
			fonts: ['outfit', 'onest'],
			looks: { sidebar: 'floating' },
		},
	};

	const OPTIONS = {
		style: {
			stored: 'basalt-style',
			attribute: 'data-basalt-style',
			initial: 'basalt',
			bare: 'basalt',
			allowed: Object.keys(THEMES),

			formerly: { default: 'basalt' },
		},
		palette: { stored: 'basalt-palette', attribute: 'data-basalt-palette', initial: null, bare: 'dusk' },
		surfaces: { stored: 'basalt-surfaces', attribute: 'data-basalt-surfaces', initial: 'tinted', bare: 'tinted' },
		gradients: { stored: 'basalt-gradients', attribute: 'data-basalt-gradients', initial: 'on', bare: 'on' },
		header: {
			stored: 'basalt-topbar',
			attribute: 'data-basalt-header',
			initial: 'hairline',
			bare: 'hairline',
			allowed: ['hairline', 'floating', 'grouped'],
		},
		sticky: { stored: 'basalt-header-sticky', attribute: 'data-basalt-header-sticky', initial: 'on', bare: 'on' },
		sidebar: {
			stored: 'basalt-mainmenu',
			attribute: 'data-basalt-menu-look',
			initial: 'quiet',
			bare: 'quiet',
			allowed: ['quiet', 'pop', 'ink', 'floating'],
		},
	};

	for (const [name, option] of Object.entries(OPTIONS)) {
		const fits = (value) => value && (!option.allowed || option.allowed.includes(value));
		const wanted = [html.getAttribute(`data-basalt-start-${name}`), SETTINGS.start[name]].find(fits);
		if (wanted) option.initial = wanted;
	}

	const STOCK_COLORS = new Set([
		'#666',
		'#666666',
		'#6e6790',
		'#a39ac6',
		'rgba(0,0,0,0.1)',
		'rgba(0, 0, 0, 0.1)',
		'rgba(255,255,255,.06)',
		'rgba(255, 255, 255, 0.06)',
		'rgba(25,20,48,.06)',
		'rgba(25, 20, 48, 0.06)',
	]);

	const CHART_NEUTRALS = {
		light: { muted: '#6e6790', gridline: 'rgba(25,20,48,.06)', copy: '#191430', plane: '#ffffff', edge: '#e7e4f0' },
		dark: {
			muted: '#a39ac6',
			gridline: 'rgba(255,255,255,.06)',
			copy: '#f1eefb',
			plane: '#14102a',
			edge: '#332c52',
		},
	};

	function start() {
		document.addEventListener('basalt:appearance', retintCharts);
		showMode(savedMode() || firstMode());
		for (const name of Object.keys(OPTIONS)) wear(name, readOption(name));
		document.addEventListener('DOMContentLoaded', wireControls);

		Object.assign((window.Basalt ||= {}), {
			token,
			shade,
			series,
			chartFill,
			appearance: {
				get: readOption,
				set: chooseOption,
				canChange,
				start: (name) => SETTINGS.start[name],
				themes: THEMES,
			},
			setTheme: (mode) => chooseMode(mode),
			getTheme: () => html.getAttribute('data-bs-theme'),
		});
	}

	function canChange(name) {
		return SETTINGS.visitorsCanChange.includes(name);
	}

	let chosenHere = false;

	function savedMode() {
		if (!canChange('mode')) return null;
		try {
			return localStorage.getItem(MODE_KEY);
		} catch {
			return null;
		}
	}

	function firstMode() {
		const wanted = SETTINGS.start.mode;
		if (wanted === 'light' || wanted === 'dark') return wanted;
		return systemDark.matches ? 'dark' : 'light';
	}

	function showMode(mode) {
		html.setAttribute('data-bs-theme', mode);
		const themeColor = document.querySelector('meta[name="theme-color"]');
		if (themeColor) {
			const chrome = mode === 'dark' ? token('--basalt-canvas', '#101222') : token('--basalt-hue', '#6d3fe0');
			themeColor.setAttribute('content', chrome);
		}
		announce(mode);
	}

	function chooseMode(mode) {
		chosenHere = true;
		showMode(mode);
		if (!canChange('mode')) return;
		try {
			localStorage.setItem(MODE_KEY, mode);
		} catch {

		}
	}

	function wireControls() {
		for (const control of document.querySelectorAll('[data-basalt-chrome="mode"]')) {
			if (canChange('mode')) control.addEventListener('click', flipMode);
			else control.hidden = true;
		}
		systemDark.addEventListener('change', followSystem);
	}

	function flipMode() {
		chooseMode(html.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark');
	}

	function followSystem(change) {
		if (chosenHere || savedMode() || SETTINGS.start.mode !== 'system') return;
		showMode(change.matches ? 'dark' : 'light');
	}

	function announce(mode) {
		document.dispatchEvent(new CustomEvent('basalt:appearance', { bubbles: true, detail: { theme: mode } }));
	}

	function readOption(name) {
		const option = OPTIONS[name];
		if (name === 'mode') return html.getAttribute('data-bs-theme');
		if (name === 'menuWidth') return document.body?.classList.contains('basalt-menu-narrow') ? 'narrow' : 'wide';
		if (!option) return null;
		if (ownedByTheme(name)) return themeValue(name);
		if (!canChange(name)) return option.initial;
		try {
			const stored = localStorage.getItem(option.stored);
			const kept = option.formerly?.[stored] || stored;
			if (!kept) return option.initial;
			return !option.allowed || option.allowed.includes(kept) ? kept : option.initial;
		} catch {
			return option.initial;
		}
	}

	function chooseOption(name, value) {

		if (name === 'mode') return chooseMode(value);
		if (!OPTIONS[name]) return;
		wear(name, value);

		if (name === 'style') {
			for (const other of Object.keys(OPTIONS)) if (other !== 'style') wear(other, readOption(other));
		}
		if (!canChange(name)) {
			announce(html.getAttribute('data-bs-theme'));
			return;
		}
		try {
			localStorage.setItem(storageKey(name), value);
		} catch {

		}
		announce(html.getAttribute('data-bs-theme'));
	}

	function wear(name, value) {
		const { attribute, bare } = OPTIONS[name];
		if (value === bare) html.removeAttribute(attribute);
		else html.setAttribute(attribute, value);
		if (name === 'style') showMark(value);
	}

	function themeValue(name) {
		const theme = wornTheme();
		const opening = name === 'palette' ? OPTIONS.palette.initial || theme.palette : theme.looks[name];
		if (!canChange(name)) return name === 'palette' ? opening : OPTIONS[name].initial;
		try {
			const stored = localStorage.getItem(storageKey(name));
			return stored && (!OPTIONS[name].allowed || OPTIONS[name].allowed.includes(stored)) ? stored : opening;
		} catch {
			return opening;
		}
	}

	function ownedByTheme(name) {
		return name === 'palette' || Boolean(wornTheme().looks?.[name]);
	}

	function wornTheme() {
		const key = html.getAttribute(OPTIONS.style.attribute) || OPTIONS.style.bare;
		return THEMES[key] || THEMES[OPTIONS.style.bare];
	}

	function storageKey(name) {
		if (!ownedByTheme(name)) return OPTIONS[name].stored;
		const theme = html.getAttribute(OPTIONS.style.attribute) || OPTIONS.style.bare;
		return `${OPTIONS[name].stored}-${theme}`;
	}

	function showMark(theme) {
		const mark = (THEMES[theme] || THEMES[OPTIONS.style.bare]).mark;
		for (const link of document.querySelectorAll('link[rel~="icon"]')) {
			const href = link.getAttribute('href');
			const next = href.replace(/[\w-]+-mark\.svg$/, mark);
			if (next !== href) link.setAttribute('href', next);
		}
	}

	function token(property, fallback) {
		return getComputedStyle(html).getPropertyValue(property).trim() || fallback;
	}

	function shade(color, shift) {
		const digits = /^#([0-9a-f]{6})$/i.exec((color || '').trim());
		if (!digits || !shift) return color;
		const packed = parseInt(digits[1], 16);
		const goal = shift > 0 ? 255 : 0;
		const share = Math.abs(shift);
		const pairs = [16, 8, 0].map((offset) => {
			const channel = (packed >> offset) & 255;
			return Math.round(channel + (goal - channel) * share)
				.toString(16)
				.padStart(2, '0');
		});
		return `#${pairs.join('')}`;
	}

	function series(slot, shift, fallback) {
		return shade(token(`--basalt-series-${slot}`, fallback), shift);
	}

	function chartFill(stops, { flat = stops[0][1], across = false } = {}) {
		return ({ chart }) => {
			const area = chart.chartArea;
			if (!area || html.getAttribute('data-basalt-gradients') === 'off') return flat;
			const fade = across
				? chart.ctx.createLinearGradient(area.left, 0, area.right, 0)
				: chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
			for (const [offset, color] of stops) fade.addColorStop(offset, color);
			return fade;
		};
	}

	function retintCharts() {
		if (typeof window.Chart?.getChart !== 'function') return;
		const neutrals = CHART_NEUTRALS[html.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light'];
		const copy = token('--basalt-copy', neutrals.copy);
		const look = {
			muted: token('--basalt-copy-muted', neutrals.muted),
			gridline: neutrals.gridline,
			tooltip: {
				backgroundColor: token('--basalt-plane', neutrals.plane),
				titleColor: copy,
				bodyColor: copy,
				borderColor: token('--basalt-edge', neutrals.edge),
			},
		};

		for (const canvas of document.querySelectorAll('canvas')) {
			const chart = Chart.getChart(canvas);
			if (chart) repaint(chart, look);
		}
	}

	function repaint(chart, look) {
		const options = chart.options || {};
		for (const axis of Object.values(options.scales || {})) {
			if (!axis) continue;
			reclaim(axis.ticks, look.muted);
			reclaim(axis.grid, look.gridline);

			reclaim(axis.border, look.gridline);
		}
		reclaim(options.plugins?.legend?.labels, look.muted);
		const tooltip = options.plugins?.tooltip;
		if (tooltip) Object.assign(tooltip, look.tooltip);
		chart.update('none');
	}

	function reclaim(part, color) {
		if (part && isStock(part.color, color)) part.color = color;
	}

	function isStock(current, replacement) {
		if (current == null) return true;
		const value = String(current).toLowerCase().trim();
		return value === String(replacement).toLowerCase().trim() || STOCK_COLORS.has(value);
	}

	start();
})();
