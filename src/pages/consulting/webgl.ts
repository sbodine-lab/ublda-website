/** Lets the page scroll and paint before the next piece of work. */
export const breath = () => new Promise((next) => setTimeout(next));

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
