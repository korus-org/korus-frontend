import { useEffect, useRef } from 'react';
import waveDarkUrl from '@/assets/wave-dark.webp';
import waveLightUrl from '@/assets/wave-light.webp';

interface WaveCanvasProps {
  dark: boolean;
}

interface WaveController {
  setDark: (on: boolean) => void;
  stop: () => void;
}

const VS_SOURCE = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const FS_SOURCE = `#version 300 es
precision highp float;
uniform sampler2D tex, texDark; uniform vec2 size; uniform float ph, amp, light, dark; out vec4 col;
const vec2 D=vec2(1440.,840.);
vec2 wave(vec2 p){
float a=p.x*.0062+p.y*.0021-ph;
float b=p.x*.0105-p.y*.0040-ph*2.+1.3;
float c=p.x*.0171+p.y*.0062-ph*3.+4.1;
return vec2(.45*cos(a+.6)+.22*cos(b), .68*sin(a)+.34*sin(b)+.13*sin(c));
}
vec2 extend(vec2 q,out float far){
vec2 o=max(-q,0.)+max(q-D,0.);
vec2 r=q;
if(q.y>D.y) r.x+=o.y*1.36;
if(r.x<0.) r.y=min(r.y,D.y)+r.x*mix(.15,.7,smoothstep(715.,840.,r.y));
if(q.x>D.x) r.y+=o.x*.42;
far=min(5.,max(o.x*.05,(o.y-50.)*.05)); far=max(far,0.);
vec2 pad=vec2(1.+far*2.);
return clamp(r,mix(vec2(.5),pad,step(.001,far)),D-mix(vec2(.5),pad,step(.001,far)));
}
void main(){
vec2 s=vec2(size.x/D.x,min(size.x/D.x,size.y/D.y));
vec2 p=(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-size*.5)/s+D*.5;
vec2 q=p-wave(p)*amp;
float far; vec2 r=extend(q,far);
vec3 c=mix(texture(tex,r/D,far).rgb,texture(texDark,r/D,far).rgb,dark);
float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b));
float band=smoothstep(.16,.42,hi-lo)*smoothstep(150.,420.,q.y+q.x*.12);
float g=sin(p.x*.0088-p.y*.0066-ph*2.); g=g*abs(g);
c+=light*band*g*(g>0.?vec3(.075,.065,.02):vec3(.040,.040,.012));
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
col=vec4(c,1.);
}`;

async function loadImageSource(url: string): Promise<ImageBitmap | HTMLImageElement> {
  try {
    const res = await fetch(url);
    return await createImageBitmap(await res.blob());
  } catch {
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  }
}

function startSimpleWave(
  canvas: HTMLCanvasElement,
  images: Array<ImageBitmap | HTMLImageElement>,
  initialDark: boolean,
  height: number,
  seconds: number,
  fadeIn: number,
): WaveController | null {
  const g = canvas.getContext('2d');
  if (!g) return null;

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const W = canvas.width;
  const H = canvas.height;
  const pad = (height * H) / 840;
  const step = 6;
  let on = initialDark;
  let id = 0;
  let t = 0;
  let last = 0;

  const draw = () => {
    const im = images[on ? 1 : 0];
    const k = Math.min(1, t / fadeIn);
    const ph = (t / seconds) * Math.PI * 2;
    for (let x = 0; x < W; x += step) {
      const p = (x / W) * 1440;
      const y =
        pad *
        0.8 *
        k *
        (0.7 * Math.sin(p * 0.0062 - ph) + 0.3 * Math.sin(p * 0.0105 - ph * 2 + 1.3));
      g.drawImage(
        im,
        (x / W) * im.width,
        0,
        (step / W) * im.width,
        im.height,
        x,
        y - pad * k,
        step + 1,
        H + pad * 2 * k,
      );
    }
  };

  const loop = (now: number) => {
    t += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    draw();
    id = requestAnimationFrame(loop);
  };

  const stop = () => {
    cancelAnimationFrame(id);
    id = 0;
    last = 0;
  };

  const apply = () => {
    stop();
    if (calm.matches) {
      t = 0;
      draw();
    } else {
      id = requestAnimationFrame(loop);
    }
  };

  calm.addEventListener('change', apply);
  draw();
  canvas.style.opacity = '1';
  apply();

  return {
    setDark: (d: boolean) => {
      on = d;
      if (!id) draw();
    },
    stop: () => {
      stop();
      calm.removeEventListener('change', apply);
    },
  };
}

export function WaveCanvas({ dark }: WaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<WaveController | null>(null);
  const darkRef = useRef(dark);

  useEffect(() => {
    darkRef.current = dark;
    controllerRef.current?.setDark(dark);
  }, [dark]);

  useEffect(() => {
    let alive = true;
    const height = 24;
    const seconds = 18;
    const fadeIn = 3;

    async function start() {
      const images = await Promise.all([waveLightUrl, waveDarkUrl].map(loadImageSource));
      const canvas = canvasRef.current;
      if (!alive || !canvas) return;

      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'low-power',
      });
      if (!gl) {
        controllerRef.current = startSimpleWave(
          canvas,
          images,
          darkRef.current,
          height,
          seconds,
          fadeIn,
        );
        return;
      }

      const prog = gl.createProgram();
      if (!prog) return;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, VS_SOURCE],
        [gl.FRAGMENT_SHADER, FS_SOURCE],
      ] as const) {
        const sh = gl.createShader(type);
        if (!sh) return;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return;
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const uniform = (n: string) => gl.getUniformLocation(prog, n);
      const U = {
        size: uniform('size'),
        ph: uniform('ph'),
        amp: uniform('amp'),
        light: uniform('light'),
        dark: uniform('dark'),
      };
      gl.uniform1i(uniform('tex'), 0);
      gl.uniform1i(uniform('texDark'), 1);

      images.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });

      const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
      let goal = darkRef.current ? 1 : 0;
      let mix = goal;
      let id = 0;
      let t = 0;
      let last = 0;

      const draw = () => {
        let k = Math.min(1, t / fadeIn);
        k = k * k * (3 - 2 * k);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.size, canvas.width, canvas.height);
        gl.uniform1f(U.ph, ((t / seconds) % 1) * Math.PI * 2);
        gl.uniform1f(U.amp, height * k);
        gl.uniform1f(U.light, k);
        gl.uniform1f(U.dark, mix * mix * (3 - 2 * mix));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      const loop = (now: number) => {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        t += dt;
        mix = goal > mix ? Math.min(goal, mix + dt / 0.4) : Math.max(goal, mix - dt / 0.4);
        draw();
        id = requestAnimationFrame(loop);
      };

      const stop = () => {
        cancelAnimationFrame(id);
        id = 0;
        last = 0;
      };

      const apply = () => {
        stop();
        if (calm.matches) {
          t = 0;
          mix = goal;
          draw();
        } else {
          id = requestAnimationFrame(loop);
        }
      };

      const onContextLost = () => {
        stop();
        canvas.style.opacity = '0';
      };

      calm.addEventListener('change', apply);
      canvas.addEventListener('webglcontextlost', onContextLost);

      controllerRef.current = {
        setDark: (on: boolean) => {
          goal = on ? 1 : 0;
          if (!id) {
            mix = goal;
            draw();
          }
        },
        stop: () => {
          stop();
          calm.removeEventListener('change', apply);
          canvas.removeEventListener('webglcontextlost', onContextLost);
        },
      };

      draw();
      canvas.style.opacity = '1';
      apply();
    }

    start().catch(() => {});

    return () => {
      alive = false;
      controllerRef.current?.stop();
      controllerRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={2160}
      height={1260}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '1440px',
        height: '840px',
        opacity: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
