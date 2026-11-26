import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";

const ejecutar = promisify(execFile);
const script = path.join(process.cwd(), "app.py");
let resultados;

function interpretes() {
  if (process.env.PENDULO_PYTHON) return [[process.env.PENDULO_PYTHON]];
  if (process.platform !== "win32") return [["python3"], ["python"]];
  const raiz = process.env.USERPROFILE;
  const incluido = raiz && path.join(raiz, ".cache", "codex-runtimes", "codex-primary-runtime",
    "dependencies", "python", "python.exe");
  const instalados = [["py", "-3"], ["python"]];
  return incluido ? [[incluido], ...instalados] : instalados;
}

async function calcular(...argumentos) {
  let ultimoError;
  for (const [comando, ...opciones] of interpretes()) {
    try {
      const { stdout } = await ejecutar(comando, [...opciones, "-B", script, ...argumentos], {
        timeout: 8000,
        windowsHide: true,
      });
      return JSON.parse(stdout);
    } catch (error) {
      ultimoError = error;
    }
  }
  throw ultimoError;
}

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const accion = query.get("accion") ?? "simulacion";
  const angulo = Number(query.get("angulo") ?? "90");
  if (accion !== "resultados" && (accion !== "simulacion" || !Number.isFinite(angulo) || angulo < 1 || angulo > 170)) {
    return Response.json({ error: "El ángulo debe estar entre 1° y 170°." }, { status: 400 });
  }
  try {
    if (accion === "resultados") {
      resultados ??= calcular("resultados").catch((error) => {
        resultados = undefined;
        throw error;
      });
      return Response.json(await resultados);
    }
    return Response.json(await calcular("simulacion", String(angulo)));
  } catch (error) {
    console.error("Error del cálculo en Python:", error.message);
    return Response.json({ error: "No se pudo ejecutar el cálculo en Python." }, { status: 503 });
  }
}
