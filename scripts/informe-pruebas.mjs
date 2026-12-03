// Genera reports/informe-pruebas-front.html y .pdf a partir del resultado de Karma (JUnit) y la cobertura.
// Uso: npm run test:informe   (después de npm run test:ci)
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const xmlRuta = 'reports/karma-junit.xml';
const covRuta = 'coverage/voz-cliente-frontend/coverage-summary.json';
if (!existsSync(xmlRuta)) { console.error('No existe ' + xmlRuta + '. Ejecuta antes: npm run test:ci'); process.exit(1); }

const xml = readFileSync(xmlRuta, 'utf8');
const esc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const html = (s) => esc(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const casos = [...xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)].map((m) => {
  const attr = (n) => (m[1].match(new RegExp(n + '="([^"]*)"')) || [])[1] ?? '';
  const cuerpo = m[3] ?? '';
  const estado = /<failure|<error/.test(cuerpo) ? 'FALLÓ' : /<skipped/.test(cuerpo) ? 'OMITIDA' : 'OK';
  return { suite: esc(attr('classname')).replace(/^Chrome[^.]*\./, ''), nombre: esc(attr('name')), tiempo: Number(attr('time') || 0), estado };
});
const total = casos.length;
const ok = casos.filter((c) => c.estado === 'OK').length;
const fallos = casos.filter((c) => c.estado === 'FALLÓ').length;
const omit = total - ok - fallos;
const cov = existsSync(covRuta) ? JSON.parse(readFileSync(covRuta, 'utf8')).total : null;
const fecha = new Date().toLocaleString('es-CR');
const veredicto = fallos === 0 && total > 0 ? 'APROBADO' : 'CON FALLOS';

const filas = casos.map((c) => `<tr class="${c.estado === 'OK' ? 'ok' : 'mal'}"><td>${html(c.suite)}</td><td>${html(c.nombre)}</td><td>${c.estado}</td><td>${c.tiempo.toFixed(3)} s</td></tr>`).join('\n');
const covHtml = cov ? `<h2>Cobertura de código</h2><table><tr><th>Sentencias</th><th>Ramas</th><th>Funciones</th><th>Líneas</th></tr>
<tr><td>${cov.statements.pct}% (${cov.statements.covered}/${cov.statements.total})</td><td>${cov.branches.pct}% (${cov.branches.covered}/${cov.branches.total})</td>
<td>${cov.functions.pct}% (${cov.functions.covered}/${cov.functions.total})</td><td>${cov.lines.pct}% (${cov.lines.covered}/${cov.lines.total})</td></tr></table>` : '';

const doc = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Informe de pruebas unitarias – Front-end</title>
<style>body{font:14px/1.4 Arial,sans-serif;margin:32px;color:#1a1a1a}h1{margin-bottom:0}.sub{color:#555;margin-top:4px}
table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}th{background:#eee}
.ok td:nth-child(3){color:#0a7a2f;font-weight:700}.mal td{background:#fde8e8}.mal td:nth-child(3){color:#b00020;font-weight:700}
.v{display:inline-block;padding:6px 14px;border-radius:6px;color:#fff;font-weight:700;background:${veredicto === 'APROBADO' ? '#0a7a2f' : '#b00020'}}</style>
<h1>VozCliente – Informe de pruebas unitarias (Front-end)</h1>
<p class="sub">Angular · Jasmine + Karma (Chrome headless) · Generado: ${fecha}</p>
<p><span class="v">${veredicto}</span></p>
<table><tr><th>Total</th><th>Exitosas</th><th>Fallidas</th><th>Omitidas</th></tr><tr><td>${total}</td><td>${ok}</td><td>${fallos}</td><td>${omit}</td></tr></table>
${covHtml}
<h2>Detalle de las pruebas</h2>
<table><tr><th>Suite</th><th>Prueba</th><th>Resultado</th><th>Tiempo</th></tr>
${filas}</table></html>`;

mkdirSync('reports', { recursive: true });
writeFileSync('reports/informe-pruebas-front.html', doc);
console.log('HTML: reports/informe-pruebas-front.html');

const candidatos = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean);
const chrome = candidatos.find((p) => existsSync(p));
if (!chrome) { console.warn('No encontré Chrome/Edge para el PDF. Abre el HTML y usa Imprimir > Guardar como PDF, o define CHROME_BIN.'); process.exit(0); }
const pdf = resolve('reports/informe-pruebas-front.pdf');
execFileSync(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(resolve('reports/informe-pruebas-front.html')).href], { stdio: 'ignore' });
console.log('PDF : reports/informe-pruebas-front.pdf');
