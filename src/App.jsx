import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CodeMirror from '@uiw/react-codemirror'
import { html as htmlLang } from '@codemirror/lang-html'
import { css as cssLang } from '@codemirror/lang-css'
import { javascript as jsLang } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'

const TEMPLATES = {
  blank: { name: 'Blank', html: '<div class="container">\n  \n</div>', css: '.container {\n  \n}', js: '' },
  hello: { name: 'Hello World', html: '<div class="card">\n  <h1>Hello, World!</h1>\n  <p>Edit this code to see live changes.</p>\n  <button onclick="greet()">Click me</button>\n</div>', css: 'body {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 100vh;\n  background: #0f0f0f;\n  font-family: system-ui;\n}\n\n.card {\n  background: #1a1a1a;\n  border: 1px solid #333;\n  padding: 3rem;\n  text-align: center;\n  border-radius: 12px;\n}\n\nh1 {\n  color: #e8a849;\n  font-size: 2rem;\n  margin-bottom: 0.5rem;\n}\n\np {\n  color: #888;\n  margin-bottom: 1.5rem;\n}\n\nbutton {\n  background: #e8a849;\n  color: #000;\n  border: none;\n  padding: 0.75rem 2rem;\n  font-weight: 600;\n  cursor: pointer;\n  border-radius: 6px;\n  transition: all 0.2s;\n}\n\nbutton:hover {\n  background: #d4943e;\n  transform: translateY(-1px);\n}', js: 'function greet() {\n  const h1 = document.querySelector("h1");\n  h1.textContent = "Welcome to LINT! 🎨";\n  h1.style.transform = "scale(1.1)";\n  setTimeout(() => h1.style.transform = "scale(1)", 200);\n}' },
  gradient: { name: 'Gradient Art', html: '<canvas id="canvas"></canvas>\n<div class="info">\n  <h2>Generative Art</h2>\n  <p>Move your mouse</p>\n</div>', css: '* { margin: 0; padding: 0; }\nbody {\n  background: #0a0a0a;\n  overflow: hidden;\n}\ncanvas {\n  display: block;\n}\n.info {\n  position: fixed;\n  bottom: 2rem;\n  left: 2rem;\n  color: #fff;\n  font-family: system-ui;\n}\nh2 {\n  font-size: 1.5rem;\n  opacity: 0.8;\n}\np {\n  opacity: 0.4;\n  font-size: 0.875rem;\n}', js: 'const canvas = document.getElementById("canvas");\nconst ctx = canvas.getContext("2d");\ncanvas.width = window.innerWidth;\ncanvas.height = window.innerHeight;\n\nlet mouse = { x: canvas.width/2, y: canvas.height/2 };\n\ndocument.addEventListener("mousemove", e => {\n  mouse.x = e.clientX;\n  mouse.y = e.clientY;\n});\n\nfunction draw() {\n  ctx.fillStyle = "rgba(10, 10, 10, 0.05)";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  \n  for (let i = 0; i < 3; i++) {\n    const x = mouse.x + Math.sin(Date.now() * 0.001 + i * 2) * 100;\n    const y = mouse.y + Math.cos(Date.now() * 0.001 + i * 2) * 100;\n    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 80);\n    gradient.addColorStop(0, `hsla(${(Date.now() * 0.05 + i * 120) % 360}, 80%, 60%, 0.8)`);\n    gradient.addColorStop(1, "transparent");\n    ctx.fillStyle = gradient;\n    ctx.fillRect(x - 80, y - 80, 160, 160);\n  }\n  requestAnimationFrame(draw);\n}\ndraw();' },
  cards: { name: 'Card Grid', html: '<div class="grid">\n  <div class="card">\n    <span class="num">01</span>\n    <h3>Design</h3>\n    <p>Craft beautiful interfaces with intention and care.</p>\n  </div>\n  <div class="card">\n    <span class="num">02</span>\n    <h3>Build</h3>\n    <p>Write clean, maintainable code that scales.</p>\n  </div>\n  <div class="card">\n    <span class="num">03</span>\n    <h3>Ship</h3>\n    <p>Deploy with confidence and iterate quickly.</p>\n  </div>\n</div>', css: 'body {\n  min-height: 100vh;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: #0f0f0f;\n  font-family: system-ui;\n  padding: 2rem;\n}\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));\n  gap: 1.5rem;\n  max-width: 900px;\n  width: 100%;\n}\n\n.card {\n  background: #161616;\n  border: 1px solid #252525;\n  padding: 2rem;\n  transition: all 0.3s;\n  cursor: default;\n}\n\n.card:hover {\n  border-color: #e8a849;\n  transform: translateY(-4px);\n  box-shadow: 0 20px 40px rgba(0,0,0,0.3);\n}\n\n.num {\n  font-size: 0.75rem;\n  color: #e8a849;\n  font-weight: 700;\n  letter-spacing: 0.1em;\n}\n\nh3 {\n  color: #fff;\n  font-size: 1.25rem;\n  margin: 0.75rem 0 0.5rem;\n}\n\np {\n  color: #666;\n  font-size: 0.875rem;\n  line-height: 1.6;\n}', js: 'document.querySelectorAll(".card").forEach(card => {\n  card.addEventListener("click", () => {\n    card.style.borderColor = card.style.borderColor === "rgb(232, 168, 73)" ? "#252525" : "#e8a849";\n  });\n});' },
}

export default function App() {
  const [activeTab, setActiveTab] = useState('html')
  const [html, setHtml] = useState(TEMPLATES.hello.html)
  const [css, setCss] = useState(TEMPLATES.hello.css)
  const [js, setJs] = useState(TEMPLATES.hello.js)
  const [previewKey, setPreviewKey] = useState(0)
  const [splitPos, setSplitPos] = useState(50)
  const [showTemplates, setShowTemplates] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lint_apikey') || '')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiResult, setAiResult] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [consoleOutput, setConsoleOutput] = useState([])
  const [showConsole, setShowConsole] = useState(false)
  const [fileName, setFileName] = useState('untitled')
  const [saved, setSaved] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const dragRef = useRef(null)
  const iframeRef = useRef(null)

  useEffect(() => { localStorage.setItem('lint_apikey', apiKey) }, [apiKey])
  useEffect(() => { setSaved(false) }, [html, css, js])

  // Auto-refresh preview with debounce
  useEffect(() => {
    const timer = setTimeout(() => setPreviewKey(k => k + 1), 500)
    return () => clearTimeout(timer)
  }, [html, css, js])

  const getPreviewSrc = useCallback(() => {
    return `data:text/html;charset=utf-8,${encodeURIComponent(`<!DOCTYPE html><html><head><style>${css}</style></head><body>${html}<script>try{${js}}catch(e){document.body.innerHTML+='<pre style="color:#e84949;padding:1rem;">'+e.message+'</pre>'}<\/script></body></html>`)}` 
  }, [html, css, js])

  const handleDrag = useCallback((e) => {
    if (!dragRef.current) return
    const rect = dragRef.current.parentElement.getBoundingClientRect()
    const pos = ((e.clientX - rect.left) / rect.width) * 100
    setSplitPos(Math.max(20, Math.min(80, pos)))
  }, [])

  const startDrag = () => {
    dragRef.current = true
    const onMove = (e) => handleDrag(e)
    const onUp = () => { dragRef.current = null; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const loadTemplate = (key) => {
    const t = TEMPLATES[key]
    setHtml(t.html); setCss(t.css); setJs(t.js)
    setShowTemplates(false)
    setFileName(t.name.toLowerCase().replace(/\s/g, '-'))
  }

  const handleSave = () => {
    const data = { html, css, js, name: fileName }
    localStorage.setItem(`lint_project_${fileName}`, JSON.stringify(data))
    setSaved(true)
  }

  const handleExport = () => {
    const blob = new Blob([`<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>${fileName}</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n<script>\n${js}\n<\/script>\n</body>\n</html>`], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${fileName}.html`
    a.click()
  }

  const aiAnalyze = async (type) => {
    if (!apiKey) return
    setAiLoading(true); setAiResult(null)
    const code = `HTML:\n${html}\n\nCSS:\n${css}\n\nJS:\n${js}`
    const prompts = {
      explain: `Explain what this code does in 3-4 simple sentences. Be concise and clear.\n\n${code}`,
      improve: `Suggest 3 specific improvements for this code. Be practical and concise.\n\n${code}`,
      fix: `Find bugs or issues in this code and suggest fixes. Be specific.\n\n${code}`,
      generate: `Based on this code context:\n${code}\n\nThe user wants: ${aiPrompt}\n\nProvide the code changes needed. Show only the modified parts with clear labels (HTML/CSS/JS).`,
    }
    try {
      const res = await fetch('https://token-plan-sgp.xiaomimimo.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'mimo-v2.5',
          messages: [
            { role: 'system', content: 'You are an expert web developer. Be concise, practical, and direct. Use code examples when relevant.' },
            { role: 'user', content: prompts[type] },
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      })
      const data = await res.json()
      setAiResult(data.choices?.[0]?.message?.content || 'No response.')
    } catch (err) { setAiResult(`Error: ${err.message}`) }
    finally { setAiLoading(false) }
  }

  const tabs = [
    { id: 'html', label: 'HTML', color: 'var(--color-html)' },
    { id: 'css', label: 'CSS', color: 'var(--color-css)' },
    { id: 'js', label: 'JS', color: 'var(--color-js)' },
  ]

  const editorMap = {
    html: { value: html, onChange: setHtml, ext: htmlLang() },
    css: { value: css, onChange: setCss, ext: cssLang() },
    js: { value: js, onChange: setJs, ext: jsLang() },
  }

  return (
    <div className="h-screen flex flex-col bg-bg overflow-hidden">
      {/* ─── Header ─── */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-border bg-surface/50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-accent font-bold text-lg">▐</span>
            <span className="text-sm font-bold tracking-tight">LINT</span>
          </div>
          <span className="text-border">|</span>
          <input type="text" value={fileName} onChange={e => setFileName(e.target.value)}
            className="bg-transparent text-xs text-text-dim focus:outline-none focus:text-text font-mono w-32" />
          {!saved && <span className="w-1.5 h-1.5 rounded-full bg-accent" title="Unsaved" />}
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => setShowTemplates(!showTemplates)} className="px-2.5 py-1.5 text-[11px] text-text-dim hover:text-text transition-colors font-mono">
            Templates
          </button>
          <button onClick={handleSave} className="px-2.5 py-1.5 text-[11px] text-text-dim hover:text-accent transition-colors font-mono">
            Save
          </button>
          <button onClick={handleExport} className="px-2.5 py-1.5 text-[11px] text-text-dim hover:text-green transition-colors font-mono">
            Export
          </button>
          <span className="text-border mx-1">|</span>
          <button onClick={() => setShowConsole(!showConsole)} className={`px-2.5 py-1.5 text-[11px] font-mono transition-colors ${showConsole ? 'text-accent' : 'text-text-dim hover:text-text'}`}>
            Console
          </button>
          <button onClick={() => { setShowAI(!showAI); if (!showAI) setShowSettings(false) }} className={`px-2.5 py-1.5 text-[11px] font-mono transition-colors ${showAI ? 'text-accent' : 'text-text-dim hover:text-text'}`}>
            ✦ AI
          </button>
          <button onClick={() => { setShowSettings(!showSettings); if (!showSettings) setShowAI(false) }} className={`px-2.5 py-1.5 text-[11px] font-mono transition-colors ${showSettings ? 'text-accent' : 'text-text-dim hover:text-text'}`}>
            ⚙
          </button>
        </div>
      </header>

      {/* ─── Templates Dropdown ─── */}
      <AnimatePresence>
        {showTemplates && (
          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
            className="absolute top-10 left-32 z-50 bg-surface border border-border shadow-2xl w-48">
            {Object.entries(TEMPLATES).map(([key, t]) => (
              <button key={key} onClick={() => loadTemplate(key)}
                className="w-full text-left px-4 py-2.5 text-xs font-mono text-text-dim hover:text-text hover:bg-surface2 transition-colors">
                {t.name}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Settings Dropdown ─── */}
      <AnimatePresence>
        {showSettings && (
          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
            className="absolute top-10 right-4 z-50 bg-surface border border-border shadow-2xl w-72 p-4">
            <label className="text-[10px] text-text-muted uppercase tracking-widest font-medium block mb-2">MiMo API Key</label>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..."
              className="w-full px-3 py-2 bg-bg border border-border text-xs font-mono text-text focus:outline-none focus:border-accent transition-colors" />
            <p className="text-[10px] text-text-muted mt-2">Connect MiMo for AI code assistance.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Main Area ─── */}
      <div className="flex-1 flex overflow-hidden" ref={dragRef}>
        {/* ─── Code Editor ─── */}
        <div className="flex flex-col overflow-hidden" style={{ width: `${splitPos}%` }}>
          {/* Tabs */}
          <div className="flex items-center border-b border-border bg-surface/30 flex-shrink-0">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-[11px] font-mono font-medium transition-all border-b-2 ${activeTab === tab.id ? 'border-current' : 'border-transparent'}`}
                style={{ color: activeTab === tab.id ? tab.color : 'var(--color-text-dim)' }}>
                {tab.label}
              </button>
            ))}
            <div className="flex-1" />
            <span className="text-[10px] text-text-muted font-mono pr-3">
              {editorMap[activeTab].value.split('\n').length} lines
            </span>
          </div>

          {/* Editor */}
          <div className="flex-1 overflow-hidden">
            <CodeMirror
              value={editorMap[activeTab].value}
              onChange={editorMap[activeTab].onChange}
              extensions={[editorMap[activeTab].ext]}
              theme={oneDark}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                highlightActiveLine: true,
                foldGutter: true,
                bracketMatching: true,
                autocompletion: true,
                indentOnInput: true,
              }}
            />
          </div>

          {/* Console */}
          <AnimatePresence>
            {showConsole && (
              <motion.div initial={{ height: 0 }} animate={{ height: 120 }} exit={{ height: 0 }}
                className="border-t border-border bg-surface/50 overflow-hidden flex-shrink-0">
                <div className="px-3 py-1.5 border-b border-border flex items-center justify-between">
                  <span className="text-[10px] text-text-muted font-mono uppercase tracking-wider">Console</span>
                  <button onClick={() => setConsoleOutput([])} className="text-[10px] text-text-muted hover:text-text">Clear</button>
                </div>
                <div className="p-2 font-mono text-[11px] text-text-dim overflow-y-auto h-[calc(100%-28px)]">
                  {consoleOutput.length === 0 ? <span className="text-text-muted">No output</span> : consoleOutput.map((l, i) => <div key={i}>{l}</div>)}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── Drag Handle ─── */}
        <div onMouseDown={startDrag} className="w-1 bg-border hover:bg-accent cursor-col-resize flex-shrink-0 transition-colors z-10" />

        {/* ─── Preview ─── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center px-4 py-2 border-b border-border bg-surface/30 flex-shrink-0">
            <span className="text-[11px] text-text-dim font-mono">Preview</span>
            <div className="flex-1" />
            <button onClick={() => setPreviewKey(k => k + 1)} className="text-[10px] text-text-muted hover:text-accent font-mono transition-colors">
              ↻ Refresh
            </button>
          </div>
          <iframe ref={iframeRef} key={previewKey} srcDoc={`<!DOCTYPE html><html><head><style>${css}</style></head><body>${html}<script>try{${js}}catch(e){document.body.innerHTML+='<pre style="color:#e84949;padding:1rem;font-family:monospace;">'+e.message+'</pre>'}<\/script></body></html>`}
            className="flex-1 bg-white" sandbox="allow-scripts" />
        </div>

        {/* ─── AI Panel ─── */}
        <AnimatePresence>
          {showAI && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 320, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
              className="border-l border-border bg-surface/80 flex flex-col overflow-hidden flex-shrink-0">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
                  <span className="text-[11px] text-accent font-mono font-medium">MiMo AI</span>
                </div>
                <button onClick={() => setShowAI(false)} className="text-text-muted hover:text-text text-xs">×</button>
              </div>

              <div className="p-3 border-b border-border">
                <div className="flex gap-1.5 mb-2">
                  {['explain', 'improve', 'fix'].map(t => (
                    <button key={t} onClick={() => aiAnalyze(t)}
                      className="flex-1 px-2 py-1.5 text-[10px] font-mono bg-surface2 border border-border text-text-dim hover:text-accent hover:border-accent/30 transition-colors capitalize">
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input type="text" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
                    placeholder="Describe what to build..."
                    className="flex-1 px-2.5 py-1.5 bg-bg border border-border text-[11px] font-mono text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
                    onKeyDown={e => e.key === 'Enter' && aiAnalyze('generate')} />
                  <button onClick={() => aiAnalyze('generate')}
                    className="px-3 py-1.5 bg-accent text-bg text-[10px] font-mono font-bold hover:bg-accent2 transition-colors">
                    Go
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {aiLoading ? (
                  <div className="flex items-center gap-2 py-8 justify-center">
                    <motion.span className="w-1.5 h-1.5 bg-accent rounded-full" animate={{ opacity: [0.3,1,0.3] }} transition={{ duration: 1.2, repeat: Infinity }} />
                    <span className="text-[10px] text-text-muted font-mono">Thinking...</span>
                  </div>
                ) : aiResult ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[11px] text-text-dim font-mono leading-relaxed whitespace-pre-wrap">
                    {aiResult}
                  </motion.div>
                ) : (
                  <p className="text-[10px] text-text-muted text-center font-mono py-8">Select an action or describe what to build</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Status Bar ─── */}
      <footer className="flex items-center justify-between px-4 py-1 border-t border-border bg-surface/30 text-[10px] text-text-muted font-mono flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-accent">▐</span>
          <span>{activeTab.toUpperCase()}</span>
          <span>·</span>
          <span>{editorMap[activeTab].value.length} chars</span>
        </div>
        <div className="flex items-center gap-3">
          {apiKey && <span className="text-green">● MiMo connected</span>}
          <span>UTF-8</span>
          <span>·</span>
          <span>LINT v1.0</span>
        </div>
      </footer>
    </div>
  )
}
