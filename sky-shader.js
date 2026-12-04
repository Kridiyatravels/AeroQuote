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
void main() {
    float aspect = u_res.x / u_res.y;
    vec2 p = vec2(v_uv.x * aspect, v_uv.y);

    vec3 sky = mix(SKY_BOTTOM, SKY_TOP, v_uv.y);
    vec3 color = sky;
    color = mix(color, SKY_BOTTOM * 1.06, smoothstep(0.35, 0.0, v_uv.y) * 0.5);
    
    vec2 sunPos = vec2(aspect * 0.78, 0.92);
    float sunDist = length(p - sunPos);
    color += vec3(1.0, 0.95, 0.82) * exp(-sunDist * sunDist * 5.0) * 0.28;

    gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Sky shader failed to compile:", gl.getShaderInfoLog(shader));
        return null;
    }
    return shader;
}

function starSky() {
    const sky = document.querySelector(".sky");
    const canvas = document.getElementById("sky-canvas");
    const gl = canvas.getContext("webgl");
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

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const resolutionUniform = gl.getUniformLocation(program, "u_res");
    gl.uniform2f(resolutionUniform, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    sky.classList.add("has-shader");
}

starSky();