const turn = 2 * Math.PI;
const radians = Math.PI / 180;
const initialLongitude = -24 * radians;
const initialTilt = 14 * radians;
const rotationRate = turn / 38000;
const speedEaseTime = 420;
const tiltResetDelay = 1200;
const tiltResetDuration = 750;

function spherePoint(x, y) {
    // Approximate the flat grid's projection so both views share the same land and markers.
    const latitude = (304 - y) / 3.25 * radians;
    const longitude = (x - 500) / (2.62 * (1 - .18 * latitude ** 2)) * radians;
    const latitudeRadius = Math.cos(latitude);
    return {
        x: latitudeRadius * Math.sin(longitude),
        y: Math.sin(latitude),
        z: latitudeRadius * Math.cos(longitude)
    };
}

export async function createTravelGlobe(panel, flatMap) {
    const canvas = panel.querySelector('canvas');
    const motionButton = panel.querySelector('.travel-globe-motion');
    const placeChip = panel.querySelector('.travel-globe-chip');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable');

    const response = await fetch(flatMap.querySelector('image').getAttribute('href'));
    if (!response.ok) throw new Error('Globe dots could not load');
    const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    const layers = Array.from(svg.querySelectorAll('path[stroke][d]'), path => ({
        color: path.getAttribute('stroke'),
        points: Array.from(path.getAttribute('d').matchAll(/M(\d+) (\d+)h\.01/g),
            ([, x, y]) => spherePoint(Number(x), Number(y)))
    }));
    if (!layers.some(layer => layer.points.length)) throw new Error('Globe has no dots');

    const pins = Array.from(flatMap.querySelectorAll('.travel-map-pins circle'), pin => ({
        ...spherePoint(Number(pin.getAttribute('cx')), Number(pin.getAttribute('cy'))),
        name: pin.getAttribute('aria-label')
    }));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let tilt = initialTilt;
    let longitude = initialLongitude;
    let paused = reducedMotion.matches;
    let active = false;
    let inView = false;
    let frame = 0;
    let speed = 0;
    let drag;
    let tiltResetTimer;
    let tiltReturn;
    let previousTime;
    let width = 0;
    let height = 0;
    let focusedPin;
    let previousPin;
    let chipRemaining = 0;
    let nextChipIn = 1400;
    let canvasOffset = 0;
    let panelWidth = 0;
    let chipHalfWidth = 0;

    function hidePlaceChip() {
        if (!focusedPin) return;
        focusedPin = undefined;
        placeChip.classList.remove('is-open');
        nextChipIn = 1500 + Math.random() * 1600;
    }

    function updatePlaceChip(visiblePins, elapsed) {
        if (paused || reducedMotion.matches || !active || !inView || drag || document.hidden) return;
        if (!focusedPin) {
            nextChipIn -= elapsed;
            if (nextChipIn > 0) return;
            const candidates = visiblePins.filter(({ point, depth }) => depth > .7 && point !== previousPin);
            if (!candidates.length) {
                nextChipIn = 350;
                return;
            }
            focusedPin = candidates[Math.floor(Math.random() * candidates.length)].point;
            previousPin = focusedPin;
            chipRemaining = 3000;
            placeChip.textContent = focusedPin.name;
            chipHalfWidth = placeChip.offsetWidth / 2 + 6;
            placeChip.classList.add('is-open');
        }

        chipRemaining -= elapsed;
        const projected = visiblePins.find(({ point }) => point === focusedPin);
        if (chipRemaining <= 0 || !projected || projected.depth < .34) {
            hidePlaceChip();
            return;
        }
        const position = Math.max(chipHalfWidth, Math.min(projected.x + canvasOffset, panelWidth - chipHalfWidth));
        placeChip.style.left = `${position}px`;
        placeChip.style.top = `${projected.y}px`;
    }

    function draw(elapsed = 0) {
        if (!width || !height) return;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * .44;
        const sinLongitude = Math.sin(longitude);
        const cosLongitude = Math.cos(longitude);
        const cosTilt = Math.cos(tilt);
        const sinTilt = Math.sin(tilt);
        const shade = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        shade.addColorStop(0, 'rgba(232, 112, 35, .08)');
        shade.addColorStop(1, 'rgba(232, 112, 35, .015)');
        context.clearRect(0, 0, width, height);
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, turn);
        context.fillStyle = shade;
        context.fill();
        context.strokeStyle = 'rgba(232, 145, 76, .22)';
        context.stroke();

        const visiblePins = [];
        function drawPoints(points, color, isPin) {
            const depthBands = [new Path2D(), new Path2D(), new Path2D()];
            for (const point of points) {
                const x = point.x * cosLongitude - point.z * sinLongitude;
                const z = point.x * sinLongitude + point.z * cosLongitude;
                const depth = point.y * sinTilt + z * cosTilt;
                if (depth <= 0) continue;
                const y = point.y * cosTilt - z * sinTilt;
                const dot = (isPin ? 2.6 : Math.max(.9, radius / 112)) * (.65 + depth * .35);
                const screenX = centerX + x * radius;
                const screenY = centerY - y * radius;
                if (isPin) visiblePins.push({ point, depth, x: screenX, y: screenY });
                const path = depthBands[Math.min(2, Math.floor(depth * 3))];
                path.moveTo(screenX + dot, screenY);
                path.arc(screenX, screenY, dot, 0, turn);
            }
            context.fillStyle = color;
            if (isPin) {
                context.shadowColor = '#f59e0b';
                context.shadowBlur = 8;
            }
            for (const [index, path] of depthBands.entries()) {
                context.globalAlpha = [.28, .65, 1][index];
                context.fill(path);
            }
            context.globalAlpha = 1;
            context.shadowBlur = 0;
        }

        for (const { points, color } of layers) drawPoints(points, color, false);
        drawPoints(pins, '#ffc84d', true);
        updatePlaceChip(visiblePins, elapsed);
    }

    function updateLoop() {
        const canRotate = active && inView && !drag && !document.hidden;
        if (!canRotate || paused || reducedMotion.matches) hidePlaceChip();
        if (canRotate && (!paused || speed > .01 || tiltReturn)) {
            if (!frame) frame = requestAnimationFrame(tick);
        } else {
            cancelAnimationFrame(frame);
            frame = 0;
            speed = 0;
            previousTime = undefined;
        }
    }

    function tick(time) {
        frame = 0;
        const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
        if (elapsed && (!paused || speed > .01)) {
            const targetSpeed = paused ? 0 : 1;
            const blend = 1 - Math.exp(-elapsed / speedEaseTime);
            speed = reducedMotion.matches ? targetSpeed : speed + (targetSpeed - speed) * blend;
            longitude = (longitude + elapsed * rotationRate * speed) % turn;
        }
        if (tiltReturn) {
            tiltReturn.elapsed += elapsed;
            const progress = reducedMotion.matches ? 1 : Math.min(1, tiltReturn.elapsed / tiltResetDuration);
            tilt = initialTilt + (tiltReturn.from - initialTilt) * (1 - progress) ** 3;
            if (progress === 1) tiltReturn = undefined;
        }
        previousTime = time;
        draw(elapsed);
        updateLoop();
    }

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        panelWidth = panel.clientWidth;
        canvasOffset = canvas.offsetLeft;
        const scale = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        draw();
    }

    function setPaused(value) {
        paused = value;
        if (value && reducedMotion.matches) speed = 0;
        motionButton.setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation');
        motionButton.classList.toggle('is-paused', paused);
        updateLoop();
    }

    function rotateBy(horizontal, vertical) {
        longitude = (longitude - horizontal) % turn;
        const tiltLimit = 80 * radians;
        tilt = Math.max(-tiltLimit, Math.min(tiltLimit, tilt + vertical));
        draw();
    }

    function cancelTiltReset() {
        clearTimeout(tiltResetTimer);
        tiltReturn = undefined;
    }

    function scheduleTiltReset() {
        cancelTiltReset();
        if (tilt === initialTilt) return;
        tiltResetTimer = setTimeout(() => {
            tiltReturn = { from: tilt, elapsed: 0 };
            updateLoop();
        }, tiltResetDelay);
    }

    canvas.addEventListener('pointerdown', event => {
        if (drag || !event.isPrimary || event.button !== 0) return;
        cancelTiltReset();
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
        canvas.classList.add('is-dragging');
        updateLoop();
    });
    canvas.addEventListener('pointermove', event => {
        if (event.pointerId !== drag?.id) return;
        const radiansPerPixel = Math.PI / Math.max(1, Math.min(width, height));
        rotateBy((event.clientX - drag.x) * radiansPerPixel, (event.clientY - drag.y) * radiansPerPixel);
        drag.x = event.clientX;
        drag.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', event => {
        if (event.pointerId !== drag?.id) return;
        drag = undefined;
        canvas.classList.remove('is-dragging');
        scheduleTiltReset();
        updateLoop();
    });
    canvas.addEventListener('keydown', event => {
        const step = 12 * radians;
        switch (event.key) {
            case 'ArrowLeft': rotateBy(-step, 0); break;
            case 'ArrowRight': rotateBy(step, 0); break;
            case 'ArrowUp': rotateBy(0, -step); break;
            case 'ArrowDown': rotateBy(0, step); break;
            default: return;
        }
        event.preventDefault();
        scheduleTiltReset();
    });

    motionButton.hidden = false;
    setPaused(paused);
    motionButton.addEventListener('click', () => setPaused(!paused));
    reducedMotion.addEventListener('change', event => setPaused(event.matches));
    document.addEventListener('visibilitychange', updateLoop);
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updateLoop();
    }).observe(panel);
    resize();

    return value => {
        active = value;
        if (!active && drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
        updateLoop();
    };
}
