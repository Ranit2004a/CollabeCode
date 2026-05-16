import './App.css';
import { useState, useRef, useMemo, useEffect } from 'react';
import { Editor } from '@monaco-editor/react';
import { MonacoBinding } from 'y-monaco';
import * as Y from 'yjs';
import { SocketIOProvider } from 'y-socket.io';

const Icons = {
  Code: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  ChevronDown: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="m6 9 6 6 6-6"/></svg>,
  Users: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Crown: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>,
  Zap: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  LogOut: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>,
  X: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>,
  Plus: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
  PanelRight: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="15" x2="15" y1="3" y2="21"/></svg>,
  MoreVertical: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>,
  Check: (p) => <svg xmlns="http://www.w3.org/2000/svg" width={p.size||24} height={p.size||24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}><polyline points="20 6 9 17 4 12"/></svg>
};

const getAvatarColor = (name) => {
  const colors = ['bg-indigo-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-pink-500', 'bg-purple-500', 'bg-red-500'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

const languageConfig = {
  javascript: { label: 'JS', color: 'bg-yellow-400 text-black', ext: 'js', name: 'JavaScript' },
  python: { label: 'PY', color: 'bg-blue-500 text-white', ext: 'py', name: 'Python' },
  java: { label: 'JV', color: 'bg-red-500 text-white', ext: 'java', name: 'Java' },
  cpp: { label: 'C++', color: 'bg-blue-600 text-white', ext: 'cpp', name: 'C++' },
  csharp: { label: 'C#', color: 'bg-purple-600 text-white', ext: 'cs', name: 'C#' },
  go: { label: 'GO', color: 'bg-cyan-400 text-black', ext: 'go', name: 'Go' },
  rust: { label: 'RS', color: 'bg-orange-500 text-white', ext: 'rs', name: 'Rust' },
};

function App() {
  const [language, setLanguage] = useState("javascript");
  const [username, setUsername] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("username") || "";
  });

  const [users, setUsers] = useState([]);
  const editorRef = useRef(null);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const [cursorPos, setCursorPos] = useState({ lineNumber: 1, column: 1 });

  const langDetails = languageConfig[language] || languageConfig.javascript;

  const ydoc = useMemo(() => new Y.Doc(), []);
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc]);

  const handleEditorWillMount = (monaco) => {
    monaco.editor.defineTheme('collabTheme', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#131825',
        'editor.lineHighlightBackground': '#1e2436',
      }
    });
  };

  const handleMount = (editor) => {
    editorRef.current = editor;
    setIsEditorReady(true);
    
    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({
        lineNumber: e.position.lineNumber,
        column: e.position.column
      });
    });
  };

  useEffect(() => {
    if (!username || !isEditorReady) return;
    
    const provider = new SocketIOProvider(
      'http://localhost:3000',
      'monaco-demo',
      ydoc,
      { autoConnect: true } 
    );

    provider.awareness.setLocalStateField('user', { username });
    
    const handleAwarenessChange = () => {
      const states = Array.from(provider.awareness.getStates().values());
      setUsers(
        states
          .map(state => state.user)
          .filter(user => user?.username)
      );
    };

    handleAwarenessChange();
    provider.awareness.on('change', handleAwarenessChange);

    const handleBeforeUnload = () => {
      provider.awareness.setLocalStateField('user', null);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    const monacoBinding = new MonacoBinding(
      yText,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      provider.awareness
    );

    return () => {
      provider.awareness.off('change', handleAwarenessChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      provider.disconnect();
      monacoBinding.destroy();
    };
  }, [username, isEditorReady, ydoc, yText]);

  const handleJoin = (e) => {
    e.preventDefault();
    const name = e.target.username.value;
    setUsername(name);
    window.history.pushState({}, "", "?username=" + name);
  };

  if (!username) {
    return (
      <main className="h-screen w-full bg-[#0a0f1c] flex items-center justify-center font-sans">
        <form
          className="flex flex-col gap-4 bg-[#131825] p-8 rounded-xl border border-slate-800 shadow-2xl w-full max-w-sm"
          onSubmit={handleJoin}>
          <div className="flex items-center gap-3 mb-4 justify-center">
             <div className="flex items-center justify-center bg-indigo-600/20 text-indigo-400 p-2 rounded-lg">
                <Icons.Code size={24} />
             </div>
             <span className="text-2xl font-bold tracking-tight text-white">CollabCode</span>
          </div>
          <input
            type="text"
            placeholder="Enter your username"
            className="w-full p-3 rounded-lg bg-[#1e2436] text-white border border-slate-700 outline-none focus:border-indigo-500"
            name="username"
            required
          />
          <button className="w-full p-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 transition-colors text-white font-bold flex items-center justify-center gap-2">
            Join Session
          </button>
        </form>
      </main>
    );
  }

  const currentUserInitial = username ? username[0].toUpperCase() : 'U';

  return (
    <main className="h-screen w-full bg-[#0a0f1c] text-white flex flex-col p-4 gap-4 font-sans overflow-hidden">
      
      {/* Top Header */}
      <header className="flex justify-between items-center bg-[#131825] rounded-xl px-6 py-3 border border-slate-800 shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center bg-indigo-600/20 text-indigo-400 p-2.5 rounded-lg">
            <Icons.Code size={20} />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">CollabCode</span>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#1e2436] border border-slate-700 text-sm ml-2">
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
            <span className="text-gray-300 font-medium">Connected</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3 bg-[#1e2436] hover:bg-slate-700/50 cursor-pointer px-2 py-1.5 rounded-full border border-slate-700 transition-colors">
          <div className={`w-8 h-8 rounded-full ${getAvatarColor(username)} flex items-center justify-center text-sm font-bold shadow-inner`}>
            {currentUserInitial}
          </div>
          <span className="text-sm font-medium pr-1">{username}</span>
          <Icons.ChevronDown size={16} className="text-gray-400 mr-2" />
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex gap-4 overflow-hidden min-h-0">
        
        {/* Left Sidebar */}
        <aside className="w-[260px] bg-[#131825] rounded-xl border border-slate-800 flex flex-col overflow-hidden shrink-0 shadow-sm">
          <div className="p-4 flex flex-col h-full gap-5">
            
            {/* Users Section */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-2">
              <div className="flex items-center gap-2 mb-5 text-slate-300">
                <Icons.Users size={18} className="text-indigo-400" />
                <h2 className="font-semibold text-[15px]">Users Online</h2>
                <span className="bg-[#1e2436] border border-slate-700 text-indigo-300 px-2.5 py-0.5 rounded-full text-xs font-bold ml-auto">
                  {users.length}
                </span>
              </div>
              
              <ul className="flex flex-col gap-4">
                {users.map((u, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${getAvatarColor(u.username)} shadow-inner`}>
                         {u.username[0].toUpperCase()}
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-[#131825]"></div>
                    </div>
                    <span className="text-[15px] font-medium text-slate-200 truncate">{u.username}</span>
                    {u.username === username && (
                       <div className="flex items-center ml-auto bg-indigo-500/10 px-2 py-0.5 rounded text-xs">
                         <Icons.Crown size={12} className="text-indigo-400 mr-1" />
                         <span className="text-indigo-300 font-medium">(You)</span>
                       </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="h-[1px] w-full bg-slate-800/60 my-1 shrink-0"></div>

            {/* Language Section */}
            <div className="shrink-0">
              <div className="flex items-center gap-2 mb-3 text-slate-300">
                <Icons.Code size={18} className="text-indigo-400" />
                <h2 className="font-semibold text-[15px]">Language</h2>
              </div>
              <div className="relative">
                 <div className={`absolute left-3 top-2.5 w-6 h-5 ${langDetails.color} rounded-sm flex items-center justify-center text-[10px] font-bold z-10`}>
                   {langDetails.label}
                 </div>
                 <select 
                   value={language}
                   onChange={(e) => setLanguage(e.target.value)}
                   className="w-full bg-[#1e2436] border border-slate-700 rounded-lg pl-12 pr-10 py-2.5 appearance-none text-[15px] text-slate-200 outline-none focus:border-indigo-500 transition-colors shadow-sm cursor-pointer"
                 >
                   <option value="javascript">JavaScript</option>
                   <option value="python">Python</option>
                   <option value="java">Java</option>
                   <option value="cpp">C++</option>
                   <option value="csharp">C#</option>
                   <option value="go">Go</option>
                   <option value="rust">Rust</option>
                 </select>
                 <Icons.ChevronDown size={16} className="absolute right-3 top-3 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Collaboration Card */}
            <div className="bg-[#1e2436]/60 border border-slate-800/80 rounded-xl p-4 shrink-0 mt-2">
               <div className="flex items-center gap-2 mb-2">
                  <Icons.Zap size={16} className="text-purple-400" />
                  <h3 className="text-[13px] font-bold text-purple-300">Real-time Collaboration</h3>
               </div>
               <p className="text-[13px] text-slate-400 leading-relaxed">
                 Edit together in real time. Changes are instantly synced with everyone.
               </p>
            </div>

            {/* Leave Session Button */}
            <button 
              onClick={() => {
                setUsername("");
                window.history.pushState({}, "", "/");
              }}
              className="w-full mt-2 shrink-0 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-red-900/40 bg-red-950/20 text-red-400 font-medium text-[15px] hover:bg-red-900/30 transition-colors"
            >
               <Icons.LogOut size={16} />
               Leave Session
            </button>
          </div>
        </aside>

        {/* Editor Section */}
        <section className="flex-1 bg-[#131825] rounded-xl border border-slate-800 flex flex-col overflow-hidden relative shadow-sm min-w-0">
           {/* Editor Header */}
           <div className="h-[46px] border-b border-slate-800 flex justify-between items-center px-2 bg-[#131825] shrink-0">
              <div className="flex items-center h-full pt-2">
                 {/* Active Tab */}
                 <div className="flex items-center gap-2.5 bg-[#1e2436] border border-slate-800 border-b-0 rounded-t-lg px-4 py-2 h-full text-[13px] text-slate-200">
                    <div className={`w-5 h-5 ${langDetails.color} rounded-sm flex items-center justify-center text-[10px] font-bold`}>{langDetails.label}</div>
                    <span className="font-medium">main.{langDetails.ext}</span>
                    <Icons.X size={14} className="text-slate-400 hover:text-slate-200 cursor-pointer ml-1" />
                 </div>
                 {/* Plus button */}
                 <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-400 transition-colors ml-1">
                    <Icons.Plus size={16} />
                 </button>
              </div>
              <div className="flex items-center gap-2 pr-2">
                 <div className="flex items-center gap-1.5 text-slate-400 px-3 py-1.5 bg-[#1e2436] rounded-lg border border-slate-800">
                    <Icons.Users size={14} />
                    <span className="text-[13px] font-medium">{users.length}</span>
                 </div>
                 <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>
                 <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#1e2436] text-slate-400 transition-colors">
                    <Icons.PanelRight size={16} />
                 </button>
                 <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#1e2436] text-slate-400 transition-colors">
                    <Icons.MoreVertical size={16} />
                 </button>
              </div>
           </div>

           {/* Editor Core */}
           <div className="flex-1 w-full relative min-h-0">
             <Editor
               height="100%"
               language={language}
               theme="collabTheme"
               beforeMount={handleEditorWillMount}
               onMount={handleMount}
               options={{
                 minimap: { enabled: true, scale: 0.75, renderCharacters: false },
                 fontSize: 14,
                 fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
                 padding: { top: 16 },
                 scrollBeyondLastLine: false,
                 smoothScrolling: true,
                 cursorBlinking: "smooth",
                 cursorSmoothCaretAnimation: "on",
                 formatOnPaste: true,
                 overviewRulerBorder: false,
                 renderLineHighlight: "all",
               }}
             />
           </div>

           {/* Editor Footer */}
           <div className="h-8 border-t border-slate-800 flex justify-between items-center px-4 bg-[#131825] text-[12px] text-slate-400 shrink-0">
              <div className="flex items-center gap-5">
                 <div className="flex items-center gap-1.5 text-green-400 font-medium">
                    <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                    Live
                 </div>
                 <span>Ln {cursorPos.lineNumber}, Col {cursorPos.column}</span>
                 <span>Spaces: 2</span>
                 <span>UTF-8</span>
                 <span>LF</span>
                 <div className="flex items-center gap-1.5 hover:text-slate-300 cursor-pointer">
                    <Icons.Code size={12} />
                    {langDetails.name}
                 </div>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400 hover:text-slate-300 cursor-pointer">
                 <Icons.Check size={12} />
                 No errors
              </div>
           </div>
        </section>

      </div>
    </main>
  );
}

export default App;