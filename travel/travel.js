const themeButton = document.querySelector('#travelTheme');

function applyTheme(theme) {
    document.body.dataset.theme = theme;
    themeButton.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
}

try {
    applyTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');
} catch {
    applyTheme('light');
}

themeButton.addEventListener('click', () => {
    const theme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem('theme', theme); } catch { /* Theme still works for this visit. */ }
});

const timeline = document.querySelector('.travel-timeline');
const stops = [...timeline.querySelectorAll('.travel-stop')];
const lastStop = stops.at(-1);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let frame = null;

function updateTimeline() {
    frame = null;
    const { top } = timeline.getBoundingClientRect();
    const trackLength = lastStop.offsetTop + lastStop.offsetHeight / 2;
    const timelineTop = top + window.scrollY;
    const anchor = window.innerHeight * .7;
    const finishLine = window.innerHeight - Math.min(96, window.innerHeight * .15);
    const start = Math.max(0, timelineTop - anchor);
    const end = timelineTop + trackLength - finishLine;
    const distance = Math.max(1, end - start);
    const progress = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (window.scrollY - start) / distance));
    const drawn = trackLength * progress;
    timeline.style.setProperty('--travel-track-length', `${trackLength}px`);
    timeline.style.setProperty('--travel-progress', progress);
    for (const stop of stops) {
        stop.classList.toggle('is-passed', stop.offsetTop + stop.offsetHeight / 2 <= drawn);
    }
}

function queueUpdate() {
    if (frame === null) frame = requestAnimationFrame(updateTimeline);
}

window.addEventListener('scroll', queueUpdate, { passive: true });
new ResizeObserver(queueUpdate).observe(timeline);
reducedMotion.addEventListener('change', queueUpdate);
queueUpdate();
