// Button effect inspired by Aceternity UI's Pixel Prompt Button.
const stillButtons = window.matchMedia("(prefers-reduced-motion: reduce)");
const buttonEffects = new WeakMap();

function setupPixelButtons(parent) {
    for (const button of parent.querySelectorAll(".btn")) {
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
        for (const dot of dots) {
            let alpha = 0.16;
            pen.globalAlpha = Math.min(1, alpha);
            pen.fillRect(dot.x - 1.55 / 2, dot.y - 1.55 / 2, 1.55, 1.55);
        }
        pen.globalAlpha = 1;
    }

    new ResizeObserver(resize).observe(button);
}

setupPixelButtons(document);