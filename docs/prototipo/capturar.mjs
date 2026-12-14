// Genera las capturas del prototipo en escritorio y móvil.
// Uso, desde la raíz del repositorio:  node docs/prototipo/capturar.mjs
import { chromium } from "../../frontend/node_modules/@playwright/test/index.mjs";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const salida = join(aqui, "capturas");
mkdirSync(salida, { recursive: true });
const prototipo = pathToFileURL(join(aqui, "index.html")).href;

const tamanos = {
  escritorio: { width: 1366, height: 900 },
  movil: { width: 390, height: 844 },
};
const vistas = [
  { nombre: "listado", consulta: "?estado=datos", hash: "" },
  { nombre: "detalle", consulta: "?estado=datos", hash: "#detalle" },
  { nombre: "error", consulta: "?estado=error", hash: "" },
  { nombre: "vacio", consulta: "?estado=vacio", hash: "" },
];

const navegador = await chromium.launch();
for (const [dispositivo, viewport] of Object.entries(tamanos)) {
  const pagina = await navegador.newPage({ viewport, deviceScaleFactor: 1 });
  for (const vista of vistas) {
    await pagina.goto(prototipo + vista.consulta + vista.hash);
    await pagina.waitForLoadState("load");
    const archivo = join(salida, `${vista.nombre}-${dispositivo}.png`);
    await pagina.screenshot({ path: archivo, fullPage: true });
    console.log(archivo);
  }
  await pagina.close();
}
await navegador.close();
