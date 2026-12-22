'use strict';

const canvas = document.querySelector('#map');
const fallback = document.querySelector('#fallback');
const badge = document.querySelector('#badge');
const status = document.querySelector('#status');
const retry = document.querySelector('#retry');
const simulate = document.querySelector('#simulate');
const reset = document.querySelector('#reset');
let context;
let simulated = false;

function showState(ready, message) {
  canvas.hidden = !ready;
  fallback.hidden = ready;
  badge.textContent = ready ? 'Map ready' : 'Fallback active';
  badge.dataset.state = ready ? 'ready' : 'unavailable';
  status.textContent = message;
  simulate.disabled = simulated;
  reset.disabled = !simulated;
}

function makeShader(gl, type, code) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Graphics shader could not be compiled');
  return shader;
}

function drawGlobe(gl) {
  const vertex = makeShader(gl, gl.VERTEX_SHADER, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.); }');
  const fragment = makeShader(gl, gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform vec2 size;
    void main(){
      vec2 p=(2.*gl_FragCoord.xy-size)/size.y;
      float r=length(p); vec3 bg=vec3(.91,.95,.96);
      if(r>.82){gl_FragColor=vec4(bg,1.);return;}
      float z=sqrt(max(.0,.82*.82-r*r));
      vec3 n=normalize(vec3(p,z));
      float lon=atan(n.x,n.z); float lat=asin(n.y);
      float meridian=1.-smoothstep(.0,.04,abs(sin(lon*8.)));
      float parallel=1.-smoothstep(.0,.04,abs(sin(lat*8.)));
      vec3 color=mix(vec3(.035,.34,.43),vec3(.21,.63,.66),.25+.65*z);
      color=mix(color,vec3(.69,.89,.90),max(meridian,parallel)*.7);
      color=mix(bg,color,smoothstep(.0,.021,.82-r));
      gl_FragColor=vec4(color,1.);
    }`);
  const program = gl.createProgram();
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Graphics program could not be linked');
  gl.useProgram(program);
  const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(program, 'size'), canvas.width, canvas.height);
  gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.deleteBuffer(buffer); gl.deleteProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment);
}

function initializeRenderer() {
  try {
    if (simulated) throw new Error('Simulated renderer failure');
    context = canvas.getContext('webgl', { alpha: false, preserveDrawingBuffer: true });
    if (!context || context.isContextLost()) throw new Error('WebGL drawing context unavailable');
    drawGlobe(context);
    showState(true, 'WebGL initialized. The workspace remains independent of graphics.');
  } catch (error) {
    document.querySelector('#fallback-detail').textContent = simulated ? 'A simulated renderer failure was handled locally. Open the workspace or restore graphics.' : 'Your browser could not initialize WebGL. Continue with the workspace, or retry if graphics become available.';
    showState(false, 'The map stopped safely. Navigation and the workspace remain available.');
  }
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  showState(false, 'The graphics context was lost. The workspace remains available.');
});
canvas.addEventListener('webglcontextrestored', initializeRenderer);
simulate.addEventListener('click', () => { simulated = true; initializeRenderer(); });
reset.addEventListener('click', () => { simulated = false; initializeRenderer(); });
retry.addEventListener('click', () => { simulated = false; initializeRenderer(); });

const workspace = document.querySelector('#workspace');
document.querySelector('#workspace-button').addEventListener('click', () => {
  workspace.hidden = false;
  workspace.focus();
});
document.querySelector('#search').addEventListener('input', event => {
  const query = event.target.value.toLowerCase();
  let visible = 0;
  for (const item of document.querySelectorAll('#records li')) {
    item.hidden = !item.textContent.toLowerCase().includes(query);
    if (!item.hidden) visible++;
  }
  document.querySelector('#empty').hidden = visible !== 0;
});

// The UI is already present and its event listeners are installed before graphics setup.
initializeRenderer();
