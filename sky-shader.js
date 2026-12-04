const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;

const vec3 SKY_TOP = vec3(0.353, 0.678, 0.871);     // #5aadde
const vec3 SKY_BOTTOM = vec3(0.761, 0.894, 0.969); // #c2e4f7
const vec3 CLOUD = vec3(0.984, 0.973, 0.949);      // #fbfbf2
const mat2 ROTATE = mat2(0.80, 0.60, -0.60, 0.80);

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.31, 289.17))) * 26737.367);
    }

    float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++){
        sum += amp * vnoise(p);
        p = ROTATE * p * 2.03 + 19.19;
        amp *= 0.5;
    }
    return sum;
}

    float billow(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
        sum += amp * (1.0 - abs(2.0 * vnoise(p) - 1.0));
        p = ROTATE * p * 2.11 + 13.37;
        amp *= 0.5;
        }
        return sum;
    }

    float cloudDensity(vec2 p, vec2 c, vec2 r, float seed, float t) {
        vec2 q = p - c;
        float ry = q.y > 0.0 ? r.y : r.y * 0.42;
        float env = 1.0 - length(vec2(q.x / r.x, q.y / ry));
        if (env < -0.35) return 0.0;
        vec2 dp = q * (2.4 / r.x) + seed;
        dp += 0.6 * vec2(
            fbm(dp * 1.4 + t * 0.04),
            fbm(dp * 1.4 + 7.7 - t * 0.03)
        );
        float detail = billow(dp * 1.6);
        return env + (detail - 0.62) * 0.62;

    }

vec3 shadeCloud(vec3 color, vec3 sky, vec2 p, vec2 c, vec2 r, float seed, float t, float dist) {
    float d = cloudDensity(p, c, r, seed, t);
    if (d < 0.02) return color;
    float dUp = cloudDensity(p + vec2(0.0, r.y * 0.55), c, r, seed, t);
    float occlusion = clamp((dUp - d) * 1.1 + d * 0.55, 0.0, 1.0);
    vec3 lit = CLOUD * 1.04;
    vec3 shadow = mix(CLOUD * 0.60, sky, 0.38);
    vec3 cloudColor = mix(lit, shadow, occlusion * 0.85);
    float alpha = smoothstep(0.02, 0.38, d);
    float rim = smoothstep(0.02, 0.14, d) * (1.0 - smoothstep(0.14, 0.40, d));
    cloudColor += rim * 0.10;
    cloudColor = mix(cloudColor, sky, dist * 0.35);
    alpha *= mix(1.0, 0.8, dist);
    return mix(color, cloudColor, alpha);
}   

vec3 cloudPass(vec3 color, vec3 sky, vec2 p, float aspect, float t, 
               float speed, float phase, float y, vec2 r, float seed, float dist) {
    float cx = mix(-r.x - 0.25, aspect + r.x + 0.25, fract(t * speed + phase));
    float cy = y + sin(t * 0.05 + phase * 6.2831) * 0.012;
    return shadeCloud(color, sky, p, vec2(cx, cy), r, seed, t, dist);
    
    }

void main() {
    float aspect = u_res.x / u_res.y;
    vec2 p = vec2(v_uv.x * aspect, v_uv.y);
    float t = u_time;

    vec3 sky = mix(SKY_BOTTOM, SKY_TOP, v_uv.y);
    vec3 color = sky;
    color = mix(color, SKY_BOTTOM * 1.06, smoothstep(0.35, 0.0, v_uv.y) * 0.5);
    
    vec2 sunPos = vec2(aspect * 0.78, 0.92);
    float sunDist = length(p - sunPos);
    color += vec3(1.0, 0.95, 0.82) * exp(-sunDist * sunDist * 5.0) * 0.28;

    float cirrusBand = smoothstep(0.55, 0.8, v_uv.y) * (1.0 - smoothstep(0.9, 1.0, v_uv.y));
    if (cirrusBand > 0.01) {
        float streak = fbm(vec2(p.x * 1.6 - t * 0.006, p.y * 12.0));
        float wisp = smoothstep(0.52, 0.78, streak) * cirrusBand;
        color = mix(color, CLOUD * 0.98, wisp * 0.35);
    } 
        
    color = cloudPass(color, sky, p, aspect, t, 0.006, 0.10, 0.84, vec2(0.20, 0.10), 43.7, 1.0);
    color = cloudPass(color, sky, p, aspect, t, 0.008, 0.62, 0.73, vec2(0.24, 0.12), 71.3, 0.85);
    color = cloudPass(color, sky, p, aspect, t, 0.011, 0.33, 0.60, vec2(0.34, 0.16), 17.3, 0.55);
    color = cloudPass(color, sky, p, aspect, t, 0.013, 0.80, 0.47, vec2(0.30, 0.15), 29.9, 0.45);
    color = cloudPass(color, sky, p, aspect, t, 0.016, 0.05, 0.35, vec2(0.46, 0.20), 91.1, 0.15);
    color = cloudPass(color, sky, p, aspect, t, 0.020, 0.48, 0.20, vec2(0.56, 0.24), 57.2, 0.0);
    
    gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("Sky shader failed to compile:", gl.getShaderInfoLog(shader));
        return null;
    }
    return shader;
}

function startSky() {
    const sky = document.querySelector(".sky");
    const canvas = document.getElementById("sky-canvas");
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.bindAttribLocation(program, 0, "a_pos");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const resolutionUniform = gl.getUniformLocation(program, "u_res");
    const timeUniform = gl.getUniformLocation(program, "u_time");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seconds = 0;
    let lastFrameTime = null;

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = Math.max(1, Math.floor((canvas.clientWidth || window.innerWidth) * ratio));
        const height = Math.max(1, Math.floor((canvas.clientHeight || window.innerHeight) * ratio));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform2f(resolutionUniform, width, height);

    }

    function paint() {
        gl.uniform1f(timeUniform, seconds);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now) {
        if (lastFrameTime !== null) seconds += Math.min((now - lastFrameTime) / 1000, 0.1);
        lastFrameTime = now;
        paint();
        requestAnimationFrame(frame);
    }

    resize();
    paint();
    sky.classList.add("has-shader");

    new ResizeObserver(() => {
        resize();
        if (reduceMotion) paint();
    }).observe(canvas);

    if (!reduceMotion) requestAnimationFrame(frame);
}

startSky();