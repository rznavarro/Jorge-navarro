/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  JorgeConfig, 
  STORAGE_KEYS, 
  MATERIAS, 
  FORMULAS_DATA, 
  EjercicioResuelto, 
  ConceptoEstudiado 
} from './types';
import { callOpenAI, formatSolution } from './services/aiService';

// --- Components ---

const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error', onClose: () => void }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 20 }}
    className={`fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-sm z-[10000] border ${
      type === 'success' ? 'bg-bg-secondary border-signal-ok text-signal-ok' : 'bg-bg-secondary border-signal-error text-text-primary'
    }`}
  >
    <span className="font-mono text-[11px] uppercase tracking-wider">
      {type === 'success' ? '✓ ' : ''}{message}
    </span>
  </motion.div>
);

const LoadingBar = () => (
  <div className="w-full loading-bar mb-4" />
);

// --- Main App ---

export default function App() {
  const [config, setConfig] = useState<JorgeConfig | null>(null);
  const [activeTab, setActiveTab] = useState('RESOLVER');
  const [showConfig, setShowConfig] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  
  // Custom Cursor State
  const cursorRef = useRef<HTMLDivElement>(null);
  const mousePos = useRef({ x: 0, y: 0 });
  const cursorPos = useRef({ x: 0, y: 0 });

  // Onboarding State
  const [onboardingData, setOnboardingData] = useState({ nombre: 'Jorge', apiKey: '', nivel: 'Primer año', modelo: 'gpt-4o' });

  // --- MathJax Rendering ---
  const renderizarMatematicas = useCallback(() => {
    if ((window as any).MathJax && (window as any).MathJax.typesetPromise) {
      (window as any).MathJax.typesetPromise().catch((err: any) => console.error('MathJax error:', err));
    }
  }, []);

  useEffect(() => {
    const savedConfig = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (savedConfig) {
      setConfig(JSON.parse(savedConfig));
    }
    
    // Cursor logic
    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      const target = e.target as HTMLElement;
      if (target.closest('button, a, input, textarea, .clickable')) {
        cursorRef.current?.classList.add('hover');
      } else {
        cursorRef.current?.classList.remove('hover');
      }
    };

    const animateCursor = () => {
      const lerp = 0.12;
      cursorPos.current.x += (mousePos.current.x - cursorPos.current.x) * lerp;
      cursorPos.current.y += (mousePos.current.y - cursorPos.current.y) * lerp;
      
      if (cursorRef.current) {
        cursorRef.current.style.left = `${cursorPos.current.x}px`;
        cursorRef.current.style.top = `${cursorPos.current.y}px`;
      }
      requestAnimationFrame(animateCursor);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        if (e.key === '1') setActiveTab('RESOLVER');
        if (e.key === '2') setActiveTab('FÓRMULAS');
        if (e.key === '3') setActiveTab('PYTHON');
        if (e.key === '4') setActiveTab('CONCEPTOS');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    const animationFrame = requestAnimationFrame(animateCursor);

    // Initial MathJax render
    renderizarMatematicas();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationFrame);
    };
  }, [renderizarMatematicas]);

  useEffect(() => {
    // Re-render MathJax when tab changes
    renderizarMatematicas();
  }, [activeTab, renderizarMatematicas]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), type === 'success' ? 2000 : 3500);
  };

  const handleSaveConfig = (data: JorgeConfig) => {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(data));
    setConfig(data);
    setShowConfig(false);
    showToast('Configuración guardada');
  };

  if (!config) {
    return (
      <div className="fixed inset-0 bg-bg-primary z-[10000] flex items-center justify-center p-8">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="max-w-[460px] w-full space-y-8"
        >
          <div className="text-center space-y-2">
            <h1 className="text-6xl">Hola, Jorge.</h1>
            <p className="text-text-secondary italic text-lg">Tu tutor privado de Ingeniería Civil.</p>
          </div>

          <div className="space-y-6 bg-bg-secondary p-8 border border-border">
            <div className="space-y-2">
              <label className="font-mono text-[10px] uppercase tracking-widest text-text-secondary">Tu nombre</label>
              <input 
                type="text" 
                value={onboardingData.nombre}
                onChange={e => setOnboardingData({...onboardingData, nombre: e.target.value})}
                className="w-full bg-transparent border-b border-border py-2 font-serif-body focus:border-accent outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="font-mono text-[10px] uppercase tracking-widest text-text-secondary">OpenAI API Key</label>
              <input 
                type="password" 
                placeholder="sk-..."
                value={onboardingData.apiKey}
                onChange={e => setOnboardingData({...onboardingData, apiKey: e.target.value})}
                className="w-full bg-transparent border-b border-border py-2 font-mono text-sm focus:border-accent outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="font-mono text-[10px] uppercase tracking-widest text-text-secondary">Año en la carrera</label>
              <select 
                value={onboardingData.nivel}
                onChange={e => setOnboardingData({...onboardingData, nivel: e.target.value})}
                className="w-full bg-bg-tertiary border border-border p-2 font-mono text-xs outline-none focus:border-accent"
              >
                {['Primer año', 'Segundo año', 'Tercer año', 'Cuarto año', 'Quinto año'].map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <button 
              onClick={() => onboardingData.apiKey && handleSaveConfig(onboardingData)}
              className="w-full bg-accent text-bg-primary font-mono text-[11px] uppercase tracking-[0.2em] py-4 hover:brightness-110 transition-all active:scale-[0.99]"
            >
              Comenzar
            </button>
          </div>
          <p className="text-center font-mono text-[10px] text-text-muted">
            Tu clave se guarda solo en este dispositivo.<br/>Nunca sale de tu navegador.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <div id="custom-cursor" ref={cursorRef} />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-bg-primary/80 backdrop-blur-md border-b border-border">
        <div className="max-w-[1100px] mx-auto px-10 py-6 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <h1 className="text-2xl tracking-[0.35em] font-semibold">
                EL <span className="text-accent">INGENIERO</span>
              </h1>
              <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                Tutor Privado · Ingeniería Civil
              </span>
            </div>
            <div className="flex items-center gap-6">
              <button onClick={() => setShowConfig(true)} className="text-text-muted hover:text-text-primary transition-colors">⚙</button>
              <button onClick={() => document.documentElement.requestFullscreen()} className="text-text-muted hover:text-text-primary transition-colors">⛶</button>
            </div>
          </div>
          
          <nav className="flex gap-10 border-t border-border pt-5">
            {['RESOLVER', 'FÓRMULAS', 'PYTHON', 'CONCEPTOS'].map((tab, idx) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`font-mono text-[11px] uppercase tracking-[0.35em] pb-3 transition-all relative flex flex-col items-start group ${
                  activeTab === tab ? 'text-accent' : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[8px] opacity-30 font-mono tracking-normal">0{idx + 1}</span>
                  <span className={activeTab === tab ? 'font-medium' : ''}>{tab}</span>
                </div>
                <span className="text-[7px] opacity-0 group-hover:opacity-40 tracking-[0.1em] mt-1 transition-opacity absolute -bottom-1 left-7">
                  ALT + {idx + 1}
                </span>
                {activeTab === tab && (
                  <motion.div 
                    layoutId="activeTab" 
                    className="absolute bottom-0 left-0 right-0 h-[1px] bg-accent shadow-[0_0_8px_rgba(74,144,217,0.5)]" 
                  />
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
      </header>

      {/* Main Content */}
      <main className="max-w-[1100px] mx-auto px-10 pt-10">
        <AnimatePresence mode="wait">
          {activeTab === 'RESOLVER' && <ResolverModule key="resolver" config={config} showToast={showToast} renderizarMatematicas={renderizarMatematicas} />}
          {activeTab === 'FÓRMULAS' && <FormulasModule key="formulas" config={config} showToast={showToast} renderizarMatematicas={renderizarMatematicas} />}
          {activeTab === 'PYTHON' && <PythonModule key="python" config={config} showToast={showToast} />}
          {activeTab === 'CONCEPTOS' && <ConceptosModule key="conceptos" config={config} showToast={showToast} renderizarMatematicas={renderizarMatematicas} />}
        </AnimatePresence>
      </main>

      {/* Config Modal */}
      <AnimatePresence>
        {showConfig && (
          <div className="fixed inset-0 z-[10001] flex items-center justify-center p-8">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-bg-primary/60 backdrop-blur-sm"
              onClick={() => setShowConfig(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-bg-secondary border border-border p-8 max-w-[460px] w-full space-y-8"
            >
              <h2 className="text-3xl">Configuración</h2>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] uppercase tracking-widest text-text-secondary">Tu nombre</label>
                  <input 
                    type="text" 
                    defaultValue={config.nombre}
                    id="config-nombre"
                    className="w-full bg-transparent border-b border-border py-2 font-serif-body focus:border-accent outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] uppercase tracking-widest text-text-secondary">OpenAI API Key</label>
                  <input 
                    type="password" 
                    defaultValue={config.apiKey}
                    id="config-key"
                    className="w-full bg-transparent border-b border-border py-2 font-mono text-sm focus:border-accent outline-none"
                  />
                </div>
                <button 
                  onClick={() => {
                    const nombre = (document.getElementById('config-nombre') as HTMLInputElement).value;
                    const apiKey = (document.getElementById('config-key') as HTMLInputElement).value;
                    handleSaveConfig({ ...config, nombre, apiKey });
                  }}
                  className="w-full bg-accent text-bg-primary font-mono text-[11px] uppercase tracking-[0.2em] py-4"
                >
                  Guardar Cambios
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}

// --- Modules ---

function ResolverModule({ config, showToast, renderizarMatematicas }: { config: JorgeConfig, showToast: (m: string, t?: any) => void, renderizarMatematicas: () => void, key?: string }) {
  const [materia, setMateria] = useState('MATEMÁTICAS');
  const [image, setImage] = useState<string | null>(null);
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [solution, setSolution] = useState<any[] | null>(null);

  useEffect(() => {
    if (solution) renderizarMatematicas();
  }, [solution, renderizarMatematicas]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        handleResolve();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, materia, context, loading, config]); // Dependencies for handleResolve

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleResolve = async () => {
    if (!image) return showToast('Primero sube una imagen del ejercicio', 'error');
    setLoading(true);
    setSolution(null);
    
    try {
      const prompt = `Eres un profesor de ${materia.toLowerCase()} universitaria de élite. Resuelve el ejercicio de la imagen paso a paso. 
      REGLA ABSOLUTA: Todas las fórmulas matemáticas DEBEN estar en formato LaTeX encerradas entre símbolos de dólar. 
      Ejemplo: $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. 
      Usa bloques de código para pasos largos si es necesario. 
      Estructura tu respuesta con títulos de sección claros. 
      Al final, incluye el resultado final precedido por ===RESULTADO=== y terminado con ===FIN===.`;
      
      const userMsg = {
        role: 'user',
        content: [
          { type: 'text', text: context || 'Resuelve este ejercicio paso a paso.' },
          { type: 'image_url', image_url: { url: image, detail: 'high' } }
        ]
      };

      const result = await callOpenAI(prompt, userMsg, config);
      setSolution(formatSolution(result));
      showToast('Ejercicio resuelto', 'success');
    } catch (err: any) {
      showToast(err.message === 'API_KEY_MISSING' ? 'Agrega tu API Key en ⚙ Configuración' : 'Error al resolver ejercicio', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
      <div className="flex gap-4 overflow-x-auto pb-2">
        {MATERIAS.map(m => (
          <button
            key={m}
            onClick={() => setMateria(m)}
            className={`px-6 py-2 font-mono text-[10px] uppercase tracking-widest border transition-all ${
              materia === m ? 'border-accent text-accent bg-accent/10' : 'border-border text-text-muted hover:text-text-secondary'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div 
        className="relative min-h-[260px] bg-bg-secondary border border-dashed border-border flex flex-col items-center justify-center p-8 group cursor-pointer"
        onClick={() => !image && document.getElementById('file-input')?.click()}
      >
        <input type="file" id="file-input" className="hidden" accept="image/*" onChange={handleImageUpload} />
        
        {image ? (
          <div className="relative w-full flex justify-center">
            <img src={image} className="max-h-[320px] object-contain" alt="Ejercicio" />
            <button 
              onClick={(e) => { e.stopPropagation(); setImage(null); }}
              className="absolute -top-4 -right-4 w-8 h-8 bg-bg-tertiary border border-border flex items-center justify-center text-text-muted hover:text-text-primary"
            >
              ×
            </button>
          </div>
        ) : (
          <div className="text-center space-y-4">
            <span className="font-mono text-4xl text-text-muted">+</span>
            <p className="text-text-muted">Arrastra tu ejercicio aquí</p>
            <p className="font-mono text-[11px] text-text-muted uppercase tracking-wider">o toca para seleccionar desde la cámara</p>
          </div>
        )}
      </div>

      <input 
        type="text" 
        placeholder="¿Hay algo específico que no entendiste? (opcional)"
        value={context}
        onChange={e => setContext(e.target.value)}
        className="w-full bg-transparent border-b border-border py-4 font-mono text-sm focus:border-accent outline-none transition-colors"
      />

      <button 
        onClick={handleResolve}
        disabled={loading}
        className="w-full bg-accent text-bg-primary font-mono text-[11px] uppercase tracking-[0.2em] py-4 hover:brightness-110 disabled:opacity-50 flex flex-col items-center gap-1"
      >
        <span>{loading ? 'Analizando...' : 'Resolver Ejercicio'}</span>
        {!loading && <span className="text-[8px] opacity-60 tracking-normal">(CTRL + ENTER)</span>}
      </button>

      {loading && <LoadingBar />}

      {solution && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-bg-secondary border-l-2 border-accent-gold p-8 space-y-8">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <span className="font-mono text-[9px] text-accent uppercase tracking-widest">{materia} — SOLUCIÓN</span>
            <div className="flex gap-4">
              <button className="font-mono text-[9px] text-text-muted hover:text-text-primary uppercase tracking-widest">Guardar</button>
              <button onClick={() => {setSolution(null); setImage(null);}} className="font-mono text-[9px] text-text-muted hover:text-text-primary uppercase tracking-widest">Nuevo</button>
            </div>
          </div>

          <div className="space-y-6">
            {solution.map((sec, i) => {
              const isResult = sec.content.includes('===RESULTADO===');
              if (isResult) {
                const resultText = sec.content.replace(/===RESULTADO===|===FIN===/g, '').trim();
                return (
                  <div key={i} className="py-8 border-y border-accent-gold/30 text-center">
                    <h2 className="text-base text-accent-gold">{resultText}</h2>
                  </div>
                );
              }
              return (
                <div key={i} className="space-y-2">
                  {sec.title && <h3 className="font-mono text-[10px] text-accent uppercase tracking-widest">[{sec.title}]</h3>}
                  <p className="text-text-primary whitespace-pre-wrap">{sec.content}</p>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

function FormulasModule({ config, showToast, renderizarMatematicas }: { config: JorgeConfig, showToast: (m: string, t?: any) => void, renderizarMatematicas: () => void, key?: string }) {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('CÁLCULO');
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [loadingExp, setLoadingExp] = useState<string | null>(null);

  useEffect(() => {
    renderizarMatematicas();
  }, [activeCat, explanations, renderizarMatematicas]);

  const handleExplain = async (formula: string) => {
    if (explanations[formula]) {
      const newExp = { ...explanations };
      delete newExp[formula];
      setExplanations(newExp);
      return;
    }

    setLoadingExp(formula);
    try {
      const prompt = `Eres un profesor universitario de Ingeniería Civil de Chile. Explica la fórmula que te doy en exactamente 3 partes: 1. QUÉ SIGNIFICA FÍSICAMENTE, 2. CUÁNDO SE USA EN INGENIERÍA CIVIL, 3. EJEMPLO NUMÉRICO. PARA RECORDAR: [frase corta]. 
      REGLA ABSOLUTA: Todas las fórmulas matemáticas DEBEN estar en formato LaTeX encerradas entre símbolos de dólar.`;
      const result = await callOpenAI(prompt, { role: 'user', content: `Explica la fórmula: ${formula}` }, config);
      setExplanations({ ...explanations, [formula]: result });
    } catch (err) {
      showToast('Error al obtener explicación', 'error');
    } finally {
      setLoadingExp(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
      <input 
        type="text" 
        placeholder="Buscar fórmula, variable o tema..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full bg-bg-secondary border border-border p-4 font-serif-body text-lg focus:border-accent outline-none"
      />

      <div className="flex gap-6 overflow-x-auto pb-2 border-b border-border">
        {Object.keys(FORMULAS_DATA).map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCat(cat)}
            className={`font-mono text-[10px] uppercase tracking-[0.2em] pb-2 transition-all relative ${
              activeCat === cat ? 'text-accent' : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {cat}
            {activeCat === cat && <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-accent" />}
          </button>
        ))}
      </div>

      <div className="space-y-12">
        {(FORMULAS_DATA as any)[activeCat].map((sec: any, i: number) => (
          <div key={i} className="space-y-6">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted flex items-center gap-4">
              <span>▼</span> {sec.seccion}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {sec.items.filter((item: any) => 
                item.nombre.toLowerCase().includes(search.toLowerCase()) || 
                item.formula.toLowerCase().includes(search.toLowerCase())
              ).map((item: any, j: number) => (
                <div key={j} className="bg-bg-secondary border border-border p-6 space-y-4">
                  <h4 className="text-xl">{item.nombre}</h4>
                  <div className="bg-code-bg p-4 font-mono text-accent-gold text-sm border-l border-accent-gold/30">
                    {item.formula}
                  </div>
                  <p className="text-sm text-text-secondary">{item.desc}</p>
                  <button 
                    onClick={() => handleExplain(item.formula)}
                    className="font-mono text-[10px] text-text-muted hover:text-accent uppercase tracking-widest"
                  >
                    {loadingExp === item.formula ? 'Consultando...' : explanations[item.formula] ? 'Ocultar Explicación' : 'Explicar'}
                  </button>
                  
                  {explanations[item.formula] && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} 
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-4 pt-4 border-t border-border text-sm whitespace-pre-wrap font-serif-body leading-relaxed"
                    >
                      {explanations[item.formula]}
                    </motion.div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function PythonModule({ config, showToast }: { config: JorgeConfig, showToast: (m: string, t?: any) => void, key?: string }) {
  const [code, setCode] = useState('import numpy as np\n\n# Cálculo de viga simple\nL = 5.0  # metros\nw = 10.0 # kN/m\n\nM_max = (w * L**2) / 8\nprint(f"Momento máximo: {M_max} kNm")');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        handleAnalyze();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [code, loading, config]);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const prompt = `Eres un instructor de Python para Ingeniería Civil universitaria. Analiza el código que te envían y responde en 4 partes exactas: [ERRORES], [QUÉ HACE], [OUTPUT ESPERADO], [MEJORAS].`;
      const result = await callOpenAI(prompt, { role: 'user', content: code }, config);
      setAnalysis(result);
      showToast('Análisis completado', 'success');
    } catch (err) {
      showToast('Error al analizar código', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="font-mono text-[10px] text-accent uppercase tracking-widest">PYTHON 3</span>
            <div className="flex gap-4">
              <button onClick={() => setCode('')} className="font-mono text-[10px] text-text-muted hover:text-text-primary uppercase tracking-widest">Limpiar</button>
              <button onClick={handleAnalyze} className="font-mono text-[10px] text-accent hover:brightness-110 uppercase tracking-widest flex items-center gap-2">
                Analizar <span className="text-[8px] opacity-60 tracking-normal">(CTRL + ENTER)</span>
              </button>
            </div>
          </div>
          <textarea 
            value={code}
            onChange={e => setCode(e.target.value)}
            className="w-full h-[400px] bg-code-bg border-l-2 border-accent p-6 font-mono text-sm text-text-primary outline-none resize-none"
            spellCheck={false}
          />
        </div>

        <div className="bg-bg-secondary border border-border p-6 space-y-4 overflow-y-auto max-h-[440px]">
          <h3 className="font-mono text-[9px] text-accent uppercase tracking-widest border-b border-border pb-2">ANÁLISIS DEL MAESTRO</h3>
          {loading ? (
            <div className="space-y-4">
              <LoadingBar />
              <p className="font-mono text-xs text-text-muted animate-pulse">El ingeniero está revisando tu código...</p>
            </div>
          ) : analysis ? (
            <div className="font-serif-body text-sm whitespace-pre-wrap leading-relaxed">
              {analysis}
            </div>
          ) : (
            <p className="text-text-muted italic text-sm">Escribe tu código y presiona ANALIZAR para recibir feedback del tutor.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ConceptosModule({ config, showToast, renderizarMatematicas }: { config: JorgeConfig, showToast: (m: string, t?: any) => void, renderizarMatematicas: () => void, key?: string }) {
  const [query, setQuery] = useState('');
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (explanation) renderizarMatematicas();
  }, [explanation, renderizarMatematicas]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        handleExplain('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query, loading, config]);

  const chips = [
    'Integral definida', 'Momento de inercia', 'Determinante de matriz',
    'Segunda ley de Newton', 'Producto vectorial', 'Análisis de vigas',
    'Método de Gauss', 'Funciones en Python', 'Ley de Hooke'
  ];

  const handleExplain = async (q: string) => {
    const targetQuery = q || query;
    if (!targetQuery) return;
    
    setLoading(true);
    setExplanation(null);
    try {
      const prompt = `Eres el mejor profesor de Ingeniería Civil de Chile. Explica el concepto: ${targetQuery}. Estructura: [EN UNA LÍNEA], [POR QUÉ IMPORTA EN INGENIERÍA CIVIL], [EL CONCEPTO DESDE CERO], [EJEMPLO TRABAJADO], [ERRORES COMUNES], [PARA RECORDAR]. 
      REGLA ABSOLUTA: Todas las fórmulas matemáticas DEBEN estar en formato LaTeX encerradas entre símbolos de dólar. Ejemplo: $E = mc^2$.`;
      const result = await callOpenAI(prompt, { role: 'user', content: targetQuery }, config);
      setExplanation(result);
    } catch (err) {
      showToast('Error al explicar concepto', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
      <div className="flex gap-4">
        <input 
          type="text" 
          placeholder="¿Qué concepto quieres entender?"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleExplain('')}
          className="flex-1 bg-bg-secondary border border-border p-4 font-serif-body text-lg focus:border-accent outline-none"
        />
        <button 
          onClick={() => handleExplain('')}
          className="bg-accent text-bg-primary px-8 font-mono text-[11px] uppercase tracking-widest hover:brightness-110 flex flex-col items-center justify-center gap-0.5"
        >
          <span>Explicar</span>
          <span className="text-[8px] opacity-60 tracking-normal">(CTRL + ENTER)</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        {chips.map(chip => (
          <button
            key={chip}
            onClick={() => { setQuery(chip); handleExplain(chip); }}
            className="px-4 py-2 bg-bg-secondary border border-border rounded-sm font-serif-body text-[13px] text-text-secondary hover:border-accent hover:text-accent transition-all"
          >
            {chip}
          </button>
        ))}
      </div>

      {loading && <LoadingBar />}

      {explanation && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-bg-secondary p-8 space-y-8 border border-border">
          <div className="space-y-8">
            {explanation.split(/\n(?=\[)/).map((sec, i) => {
              const match = sec.match(/^\[(.*?)\]\n?([\s\S]*)$/);
              if (!match) return null;
              const title = match[1];
              const content = match[2].trim();

              if (title === 'PARA RECORDAR') {
                return (
                  <div key={i} className="bg-accent-gold/10 border-l-2 border-accent-gold p-6 italic">
                    <h4 className="font-mono text-[10px] text-accent-gold uppercase tracking-widest mb-2">[PARA RECORDAR]</h4>
                    <p className="text-xl font-serif-display text-accent-gold">{content}</p>
                  </div>
                );
              }

              return (
                <div key={i} className="space-y-3">
                  <h4 className="font-mono text-[10px] text-accent uppercase tracking-widest">[{title}]</h4>
                  <div className="font-serif-body text-text-primary leading-relaxed whitespace-pre-wrap">
                    {content}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
