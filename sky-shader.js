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

const vec3 SKY_TOP = vec3(0.353, 0.678, 0.871);     // #5aadde
const vec3 SKY_BOTTOM = vec3(0.761, 0.894, 0.969); // #c2e4f7

void main() {
    vec3 sky = mix(SKY_BOTTOM, SKY_TOP, v_uv.y);
    gl_FragColor = vec4(sky, 1.0);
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
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        sky.classList.add("has-shader");
    }

    starSky();