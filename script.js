// Utilidades
const $ = sel => document.querySelector(sel);
const sup = n => `<sup class="sup">${n}</sup>`;
const times = "×";

/* --- Constructor de potencias --- */
const base = $('#base'), baseR = $('#baseRange'), baseShow = $('#baseShow');
const exp = $('#exp'), expR = $('#expRange'), expShow = $('#expShow');
const addChip = $('#addChip'), removeChip = $('#removeChip');
const prodSteps = $('#prodSteps'), powerDisplay = $('#powerDisplay');
const squareWrap = $('#squareWrap'), sqLegend = $('#sqLegend'), sqArea = $('#sqArea');

// Cálculo básico de potencias naturales
function computePower(a,n){
  if(n===0) return 1;
  let r=1; for(let i=0;i<n;i++) r*=a; return r;
}
function formatPower(a,n){ return `${a}${sup(n)}`; }
function repeatedProduct(a,n){
  if(n===0) return "Producto vacío → 1 (por convenio)";
  return new Array(n).fill(a).join(` ${times} `);
}

function renderSquareGrid(a){
  squareWrap.innerHTML = '';
  if(Number(exp.value)!==2){ return; }
  const grid = document.createElement('div');
  grid.className = 'gridBox';
  grid.style.gridTemplateColumns = `repeat(${a}, minmax(16px, 1fr))`;
  grid.style.gridTemplateRows = `repeat(${a}, 1fr)`;

  let count = 0;
  for(let i=0;i<a*a;i++){
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.addEventListener('click',()=>{
      cell.classList.toggle('active');
      count = grid.querySelectorAll('.cell.active').length;
      sqArea.textContent = `${a*a} (activas: ${count})`;
      cell.style.background = cell.classList.contains('active')
        ? 'linear-gradient(180deg,#1a7040,#14532d)'
        : 'linear-gradient(180deg,#172036,#141c2f)';
    });
    grid.appendChild(cell);
  }
  squareWrap.appendChild(grid);
}

function updateConstructor(){
  const a = clampInt(base.value, 1, 12);
  const n = clampInt(exp.value, 0, 8);

  // Mantener sincronizados número y slider
  base.value = a; baseR.value = a; baseShow.textContent = a;
  exp.value = n; expR.value = n; expShow.textContent = n;

  const prod = repeatedProduct(a,n);
  const val = computePower(a,n);
  prodSteps.innerHTML = `${formatPower(a,n)} = ${prod}\n\nResultado: ${val}`;
  powerDisplay.innerHTML = `${formatPower(a,n)} = <span class="ok">${val}</span>`;

  sqLegend.textContent = `${a} × ${a}`;
  sqArea.textContent = a*a;
  renderSquareGrid(a);
}

function clampInt(v, min, max){
  let x = parseInt(v, 10);
  if(isNaN(x)) x=min;
  return Math.max(min, Math.min(max, x));
}

// Eventos EXPLÍCITOS en cada control (arregla sliders que “no sirven”)
base.addEventListener('input', ()=>{ baseR.value = base.value; updateConstructor(); });
baseR.addEventListener('input', ()=>{ base.value = baseR.value; updateConstructor(); });

exp.addEventListener('input', ()=>{ expR.value = exp.value; updateConstructor(); });
expR.addEventListener('input', ()=>{ exp.value = expR.value; updateConstructor(); });

// Botones de fichas
addChip.addEventListener('click', ()=>{
  exp.value = clampInt(Number(exp.value)+1, 0, 8);
  expR.value = exp.value; updateConstructor();
});
removeChip.addEventListener('click', ()=>{
  exp.value = clampInt(Number(exp.value)-1, 0, 8);
  expR.value = exp.value; updateConstructor();
});

/* --- Explorador de raíces --- */
const rootN = $('#rootN'), checkRoot = $('#checkRoot'), randomSquare = $('#randomSquare'), rootOut = $('#rootOut');

function isPerfectSquare(n){
  const r = Math.floor(Math.sqrt(n));
  return r*r === n ? r : null;
}
function nearestSquares(n){
  const r = Math.floor(Math.sqrt(n));
  return {low:r*r, lowRoot:r, high:(r+1)*(r+1), highRoot:r+1};
}
function fmtPow(a,n){ return `${a}${sup(n)}`; }

function renderRoot(){
  const n = Math.max(0, Number(rootN.value||0));
  if(!Number.isFinite(n)){ rootOut.textContent = "Introduce un número válido."; return; }
  const root = isPerfectSquare(n);
  if(root !== null){
    rootOut.innerHTML =
      `✅ ${n} es un cuadrado perfecto.\n\n`+
      `√${n} = ${root} porque ${fmtPow(root,2)} = ${n}.`;
  }else{
    const {low,lowRoot,high,highRoot} = nearestSquares(n);
    rootOut.innerHTML =
      `ℹ️ ${n} no es cuadrado perfecto.\n\n`+
      `${low} = ${fmtPow(lowRoot,2)}  <  ${n}  <  ${fmtPow(highRoot,2)} = ${high}\n`+
      `Por tanto, √${n} está entre ${lowRoot} y ${highRoot}.`;
  }
}
checkRoot.addEventListener('click', renderRoot);
randomSquare.addEventListener('click', ()=>{
  const k = Math.floor(Math.random()*12)+2; // 2..13
  rootN.value = k*k;
  renderRoot();
});

/* --- Comparador de expresiones --- */
/* Sintaxis: enteros positivos, ^ para potencia y * para multiplicación. Sin paréntesis. */
const exprA = $('#exprA'), exprB = $('#exprB'), compare = $('#compare'), swapBtn = $('#swap'), cmpOut = $('#cmpOut');

function safeEvalExpr(expr){
  const clean = expr.replace(/\s+/g,'');
  if(!/^[0-9*^]+$/.test(clean)) throw new Error("Solo dígitos, '^' y '*'. Sin paréntesis ni signos.");
  if(clean === '') throw new Error("Expresión vacía.");

  const factors = clean.split('*');
  let total = 1n; // BigInt para valores grandes
  for(const f of factors){
    if(f === '') throw new Error("Multiplicación mal formada.");
    const parts = f.split('^');
    let base = 0n, expo = 1n;
    if(parts.length === 1){
      if(!/^\d+$/.test(parts[0])) throw new Error("Número inválido.");
      base = BigInt(parts[0]);
    }else if(parts.length === 2){
      if(!/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) throw new Error("Potencia inválida.");
      base = BigInt(parts[0]);
      expo = BigInt(parts[1]);
    }else{
      throw new Error("Demasiados '^'.");
    }
    // Exponenciación rápida
    let pow = 1n, a = base, n = expo;
    if(n===0n){ pow = 1n; }
    else{
      while(n>0n){
        if(n&1n) pow *= a;
        a *= a; n >>= 1n;
      }
    }
    total *= pow;
  }
  return total;
}

function showCompare(){
  try{
    const A = safeEvalExpr(exprA.value);
    const B = safeEvalExpr(exprB.value);
    const eq = (A === B);
    const prettyA = exprA.value.trim() || '—';
    const prettyB = exprB.value.trim() || '—';
    cmpOut.innerHTML =
      `A = ${prettyA}\n↳ valor: ${A}\n\n`+
      `B = ${prettyB}\n↳ valor: ${B}\n\n`+
      (eq ? `✅ <span class="ok mono">A y B son equivalentes</span>`
          : `❌ <span class="bad mono">No son equivalentes</span>`);
  }catch(err){
    cmpOut.innerHTML = `⚠️ Error: ${err.message}`;
  }
}
compare.addEventListener('click', showCompare);
swapBtn.addEventListener('click', ()=>{
  const t = exprA.value; exprA.value = exprB.value; exprB.value = t; showCompare();
});

/* Inicialización */
updateConstructor();
renderRoot();

/* Atajos para el profe */
document.addEventListener('keydown',(e)=>{
  if(e.key === 'ArrowUp'){ exp.value = clampInt(Number(exp.value)+1,0,8); expR.value = exp.value; updateConstructor(); }
  if(e.key === 'ArrowDown'){ exp.value = clampInt(Number(exp.value)-1,0,8); expR.value = exp.value; updateConstructor(); }
  if(e.key === 'ArrowRight'){ base.value = clampInt(Number(base.value)+1,1,12); baseR.value = base.value; updateConstructor(); }
  if(e.key === 'ArrowLeft'){ base.value = clampInt(Number(base.value)-1,1,12); baseR.value = base.value; updateConstructor(); }
});
