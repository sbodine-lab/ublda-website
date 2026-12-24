/** Lets the page scroll and paint before the next piece of work. */
export const breath = () => new Promise((next) => setTimeout(next));

/** Thrown where there is no graphics card to draw with. */
export const noCard = new Error("no graphics card");

/** Builds shaders without holding the page up, where the browser can do that. */
export async function build<Name extends string>(gl: WebGL2RenderingContext, sources: Record<Name, readonly [vertex: string, fragment: string]>, check: () => void) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const programs = {} as Record<Name, WebGLProgram>;
  for (const name in sources) {
    const program = (programs[name] = gl.createProgram()!);
    sources[name].forEach((text, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
  }
  for (const program of Object.values<WebGLProgram>(programs)) {
    while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      await breath();
      check();
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "shader");
  }
  return programs;
}

/** Tells when drawing falls behind the screen, which may show 120 frames a
    second, 60 or, to save a phone's battery, 30. `floor` is a time between
    frames that is always quick enough. */
export function pacer(floor: number) {
  let own = 0;
  let late = 0;
  let drew = false;
  let lately = 0;
  return {
    /** A frame that drew nothing. Two in a row show the screen's own pace. */
    rest(ms: number) {
      if (!drew && ms > 4 && ms < 45) own = own ? own + (ms - own) * 0.05 : ms;
      drew = false;
    },
    /** A frame that was drawn. True once it is time to draw less. */
    behind(ms: number) {
      drew = true;
      if (ms >= 250) return false;
      lately = lately ? lately + (ms - lately) * 0.1 : ms;
      late = ms > Math.max(own * 1.45, floor) ? late + 1 : Math.max(0, late - 0.6);
      if (late <= 14) return false;
      // Give the smaller size time to show what it can do.
      late = -40;
      return true;
    },
    /** How long frames have been taking, in milliseconds. */
    lately: () => lately,
  };
}

/** Lets go of a canvas that has left the page. Browsers keep only a few alive.
    Development mounts twice on one canvas, which has to keep its context. */
export function release(gl: WebGL2RenderingContext) {
  if (!(gl.canvas as HTMLCanvasElement).isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
}
