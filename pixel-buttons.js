// Button effect inspired by Aceternity UI's Pixel Prompt Button.
const stillButtons = window.matchMedia("(prefers-reduced-motion: reduce)");
const buttonEffects = new WeakMap();

function setupPixelButtons(parent) {
    for (const button of parent.querySelectorAll(".btn, .pills label")) {
        if (!buttonEffects.has(button)) addButtonDots(button);
    }
}

function addButtonDots(button) {
    const canvas = document.createElement("canvas");
    canvas.className = "btn-pixels";
    canvas.setAttribute("aria-hidden", "true");
    const pen = canvas.getContext("2d");
    if (!pen) return;
    button.appendChild(canvas);

    let width = 0;
    let height = 0;
    let dots = [];
    let rings = [];
    let mouse = null;
    let leftAt = 0;
    let lastPress = -Infinity;
    let frame = 0;

    function gridStart(size) {
        const offset = (size % 5) / 2;
        return offset < 1 ? offset + 2.5 : offset;
    }

    function resize() {
        width = button.clientWidth;
        height = button.clientHeight;
        dots = [];
        if (width < 2 || height < 2) return;
        const scale = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        pen.setTransform(scale, 0, 0, scale, 0, 0);
        for (let y = gridStart(height); y < height - 0.5; y += 5) {
            for (let x = gridStart(width); x < width - 0.5; x += 5) {
                dots.push({ x, y, spark: Math.random() });
            }
        }
        paint(performance.now());
    }

    function paint(now) {
        pen.clearRect(0, 0, width, height);
        pen.fillStyle = getComputedStyle(button).color;
        const moving = !stillButtons.matches;
        let glow = leftAt ? Math.max(0, 1 - (now - leftAt) / 200) : 1;
        if (!mouse || !moving) glow = 0;
        if (leftAt && !glow) mouse = null;
        rings = rings.filter(function (ring) { return now - ring.start < 560; });
        const twinkle = Math.max(0, 1 - (now - lastPress) / 720);
        const radius = Math.hypot(width, height) * 0.75;
        for (const dot of dots) {
            let alpha = 0.16;
            if (glow) {
                const distance = Math.hypot(dot.x - mouse.x, dot.y - mouse.y);
                alpha += glow * Math.pow(Math.max(0, 1 - distance / 36), 1.45) * 0.86;
            }
            if (moving) {
                for (const ring of rings) {
                    const progress = (now - ring.start) / 560;
                    const distance = Math.hypot(dot.x - ring.x, dot.y - ring.y);
                    const edge = Math.abs(distance - progress * radius);
                    alpha += Math.max(0, 1 - edge / (10 + 10 * progress)) * (1 - progress) * 0.9;
                }
                if (twinkle) {
                    const light = 0.5 + 0.5 * Math.sin(now * 0.018 + dot.spark * 6.283);
                    alpha += light * twinkle * (dot.spark > 0.62 ? 0.45 : 0.12);
                }
            }
            pen.globalAlpha = Math.min(1, alpha);
            pen.fillRect(dot.x - 1.55 / 2, dot.y - 1.55 / 2, 1.55, 1.55);
        }
        pen.globalAlpha = 1;
        return moving && (rings.length > 0 || twinkle > 0 || (mouse && leftAt));
    }

    function draw(now) {
        frame = 0;
        if (button.isConnected && paint(now)) schedule();
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(draw);
    }
    function press(x, y) {
        if (stillButtons.matches) return;
        lastPress = performance.now();
        leftAt = 0;
        rings.push({ x, y, start: lastPress });
        schedule();
    }
    function follow(event) {
        const rect = button.getBoundingClientRect();
        mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        leftAt = 0;
        schedule();
    }
    function centerPress() { press(width / 2, height / 2); }
    buttonEffects.set(button, centerPress);
    button.addEventListener("pointermove", follow);
    button.addEventListener("pointerenter", follow);
    button.addEventListener("pointerleave", function() {
        leftAt = performance.now();
        schedule();
    });
    button.addEventListener("pointerdown", function (event) {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        follow(event);
        press(mouse.x, mouse.y);
    });
    button.addEventListener("click", function () {
        if (!rings.length) centerPress();
    });
    new ResizeObserver(resize).observe(button);
}

document.addEventListener("change", function (event) {
    const pills = event.target.closest(".pills");
    if (!pills) return;
    for (const label of pills.querySelectorAll("label")) {
        const press = buttonEffects.get(label);
        if (press) press();
    }
});

setupPixelButtons(document);