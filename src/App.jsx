import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Trash2, Copy, Check, Download, Loader, X, Eye, Code2, Brain, Moon, Sun, Save, Menu, Settings } from 'lucide-react';

// API Configuration
// අපි මෙතන පාවිච්චි කරන්නේ gemini-1.5-flash (v1beta) මාදිලියයි.
// System Instructions සඳහා v1beta වඩාත් සුදුසුයි.
const API_BASE = 'https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent';

// .env file එකෙන් VITE_GEMINI_API_KEY කියවන නිවැරදි ආකාරය
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY; 

export default function SmartAIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentArtifact, setCurrentArtifact] = useState(null);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState('preview');
  const [darkMode, setDarkMode] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [temperature, setTemperature] = useState(1);
  const [maxTokens, setMaxTokens] = useState(4000);
  const [showSidebar, setShowSidebar] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setShowSettings(false);
        setShowSidebar(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getUniqueId = () => Math.random().toString(36).substr(2, 9);

  const callGeminiAPI = async (userMessage, conversationHistory) => {
    const systemPrompt = `You are an intelligent AI assistant with expertise in:
- Natural conversation in multiple languages (including Sinhala/සිංහල)
- Generating complete, modern web applications (HTML, CSS, JavaScript)
- Creating interactive tools, games, and dashboards
- Writing clean, optimized code

Response Format:
For code generation:
[CHAT]
Brief explanation of what you created
[/CHAT]

[CODE]
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <style>
        /* Your CSS here */
    </style>
</head>
<body>
    <script>
        // Your JavaScript here
    </script>
</body>
</html>
[/CODE]

For normal conversations:
[CHAT]
Your natural response here
[/CHAT]`;

    // ඉතිහාසය Gemini Format එකට සකස් කිරීම
    const contents = conversationHistory.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    // අලුත් පණිවිඩය එකතු කිරීම
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    try {
      // API Key එක URL Query Parameter එකක් ලෙස යවනු ලබයි
      const response = await fetch(`${API_BASE}?key=${API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        // ✔️ CORRECT — Gemini API v1 working version
body: JSON.stringify({
  systemInstruction: {
    parts: [{ text: "You are a helpful AI assistant." }]
  },
  contents: [
    {
      role: "user",
      parts: [{ text: prompt }]
    }
  ]
})


      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `API Error: ${response.status}`);
      }

      const data = await response.json();
      
      // Gemini response එක කියවීම
      if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
        return data.candidates[0].content.parts[0].text;
      } else {
        throw new Error("No response content from Gemini. Check API key validity and network.");
      }

    } catch (err) {
      console.error('API Error:', err);
      throw err;
    }
  };

  const parseResponse = (response) => {
    const chatMatch = response.match(/\[CHAT\]([\s\S]*?)\[\/CHAT\]/);
    const codeMatch = response.match(/\[CODE\]([\s\S]*?)\[\/CODE\]/);

    let chatContent = response;
    if (chatMatch) {
        chatContent = chatMatch[1].trim();
    } else if (codeMatch) {
        chatContent = response.replace(/\[CODE\][\s\S]*?\[\/CODE\]/, '').trim() || "Here is the code you requested:";
    }

    return {
      chat: chatContent || "Error parsing response.",
      code: codeMatch ? codeMatch[1].trim() : null
    };
  };

  const handleSubmit = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage = input.trim();
    setInput('');
    setIsGenerating(true);

    const newUserMessage = {
      id: getUniqueId(),
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    };

    const pendingMessages = [...messages, newUserMessage];
    setMessages(pendingMessages);

    try {
      const aiResponse = await callGeminiAPI(userMessage, messages);
      const parsed = parseResponse(aiResponse);

      const aiMessage = {
        id: getUniqueId(),
        role: 'assistant',
        content: parsed.chat,
        timestamp: new Date().toISOString()
      };

      const finalMessages = [...pendingMessages, aiMessage];
      setMessages(finalMessages);

      if (parsed.code) {
        setCurrentArtifact({
          id: getUniqueId(),
          code: parsed.code,
          title: userMessage.slice(0, 50)
        });
        setViewMode('preview');
      }
    } catch (error) {
      const errorMessage = {
        id: getUniqueId(),
        role: 'assistant',
        content: `❌ Error: ${error.message}\n\n⚠️ කරුණාකර පරීක්ෂා කරන්න:\n• .env file එකේ API Key එක නිවැරදිද?\n• ඔබට Internet connection එකක් තිබේද?`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages([...pendingMessages, errorMessage]);
    }

    setIsGenerating(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const clearChat = () => {
    if (window.confirm('Clear all chat history?')) {
      setMessages([]);
      setCurrentArtifact(null);
    }
  };

  const downloadCode = () => {
    if (!currentArtifact) return;
    const blob = new Blob([currentArtifact.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `generated-app-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCode = async () => {
    if (!currentArtifact) return;
    try {
      await navigator.clipboard.writeText(currentArtifact.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const exportChat = () => {
    const data = { 
      messages, 
      artifact: currentArtifact, 
      exportedAt: new Date().toISOString(),
      settings: { temperature, maxTokens }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickPrompts = [
    { 
      icon: '🍕', 
      text: 'Restaurant Website', 
      prompt: 'Create a beautiful modern restaurant website with animated menu section, image gallery, and contact form with validation' 
    },
    { 
      icon: '💼', 
      text: 'Portfolio Site', 
      prompt: 'Create a creative developer portfolio website with smooth animations, projects showcase with hover effects, and about section' 
    },
    { 
      icon: '🎮', 
      text: 'Snake Game', 
      prompt: 'Create an interactive Snake game with score tracking, levels, speed increase, and game over screen' 
    },
    { 
      icon: '🛒', 
      text: 'E-commerce Page', 
      prompt: 'Create a modern product landing page with image carousel, add to cart functionality, and shopping cart modal' 
    },
    { 
      icon: '📊', 
      text: 'Dashboard UI', 
      prompt: 'Create a professional admin dashboard with animated charts, statistics cards, and data tables' 
    },
    { 
      icon: '📝', 
      text: 'Blog Website', 
      prompt: 'Create an elegant blog website with article cards, categories, search functionality, and responsive design' 
    }
  ];

  const bgClass = darkMode ? 'bg-gray-900' : 'bg-gray-50';
  const cardBg = darkMode ? 'bg-gray-800' : 'bg-white';
  const textClass = darkMode ? 'text-white' : 'text-gray-900';
  const secondaryText = darkMode ? 'text-gray-300' : 'text-gray-600';
  const borderClass = darkMode ? 'border-gray-700' : 'border-gray-200';

  return (
    <div className={`flex h-screen ${bgClass} transition-colors duration-300`}>
      {/* Sidebar */}
      {showSidebar && (
        <div className={`w-80 ${darkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'} border-r flex flex-col`}>
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between mb-3">
              <h2 className={`text-lg font-semibold ${textClass}`}>Menu</h2>
              <button onClick={() => setShowSidebar(false)} className="p-1 hover:bg-gray-700 rounded transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <button 
              onClick={() => {
                setMessages([]);
                setCurrentArtifact(null);
                setShowSidebar(false);
              }}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              ✨ New Chat
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="space-y-3">
              <div className={`p-3 rounded-lg ${cardBg} border ${borderClass}`}>
                <h3 className={`text-sm font-semibold ${textClass} mb-2`}>💡 Quick Tips</h3>
                <ul className={`text-xs ${secondaryText} space-y-1`}>
                  <li>• Ctrl/Cmd + K to focus input</li>
                  <li>• Enter to send message</li>
                  <li>• Shift + Enter for new line</li>
                  <li>• ESC to close panels</li>
                </ul>
              </div>
              
              <div className={`p-3 rounded-lg ${cardBg} border ${borderClass}`}>
                <h3 className={`text-sm font-semibold ${textClass} mb-2`}>📊 Current Session</h3>
                <p className={`text-xs ${secondaryText}`}>
                  Messages: {messages.length}
                </p>
                <p className={`text-xs ${secondaryText}`}>
                  Code Generated: {currentArtifact ? 'Yes ✓' : 'No'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Chat */}
      <div className={`${currentArtifact ? 'w-1/2' : 'w-full'} flex flex-col transition-all duration-300`}>
        {/* Header */}
        <div className={`${cardBg} border-b ${borderClass} p-4 shadow-sm`}>
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-lg">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className={`text-xl font-semibold ${textClass}`}>Smart AI Assistant</h1>
                <p className={`text-sm ${secondaryText}`}>Powered by Gemini 1.5</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowSidebar(!showSidebar)} 
                className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition`}
                title="Toggle Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setDarkMode(!darkMode)} 
                className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition`}
                title="Toggle Theme"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button 
                onClick={() => setShowSettings(!showSettings)} 
                className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition`}
                title="Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
              {messages.length > 0 && (
                <>
                  <button 
                    onClick={exportChat} 
                    className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition`}
                    title="Export Chat"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={clearChat} 
                    className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                    title="Clear Chat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className={`${cardBg} border-b ${borderClass} p-4`}>
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex items-center justify-between">
                <h3 className={`font-semibold ${textClass}`}>⚙️ Settings</h3>
                <button 
                  onClick={() => setShowSettings(false)}
                  className={`text-sm ${secondaryText} hover:text-red-500`}
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`text-sm ${secondaryText} block mb-2`}>
                    🌡️ Temperature: <span className="font-semibold">{temperature}</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="2" 
                    step="0.1" 
                    value={temperature} 
                    onChange={(e) => setTemperature(parseFloat(e.target.value))} 
                    className="w-full accent-blue-600" 
                  />
                  <p className={`text-xs ${secondaryText} mt-1`}>
                    Lower = More focused, Higher = More creative
                  </p>
                </div>
                <div>
                  <label className={`text-sm ${secondaryText} block mb-2`}>
                    📝 Max Tokens: <span className="font-semibold">{maxTokens}</span>
                  </label>
                  <input 
                    type="range" 
                    min="1000" 
                    max="8000" 
                    step="1000" 
                    value={maxTokens} 
                    onChange={(e) => setMaxTokens(parseInt(e.target.value))} 
                    className="w-full accent-blue-600" 
                  />
                  <p className={`text-xs ${secondaryText} mt-1`}>
                    Controls response length (1000-8000)
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-6 animate-pulse">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h2 className={`text-3xl font-bold ${textClass} mb-3`}>Hello! 👋</h2>
                <p className={`${secondaryText} mb-2`}>I can help you create amazing things!</p>
                <p className={`text-sm ${secondaryText} mb-8`}>
                  Websites • Apps • Games • Tools • And More...
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                  {quickPrompts.map((item, i) => (
                    <button 
                      key={i} 
                      onClick={() => setInput(item.prompt)} 
                      className={`p-4 ${cardBg} hover:shadow-xl rounded-xl border ${borderClass} hover:border-blue-500 transition-all text-left transform hover:scale-105`}
                    >
                      <div className="text-3xl mb-2">{item.icon}</div>
                      <div className={`text-sm font-semibold ${textClass} mb-1`}>{item.text}</div>
                      <div className={`text-xs ${secondaryText} line-clamp-2`}>Click to try</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                {msg.role === 'assistant' && (
                  <div className="max-w-3xl flex gap-3">
                    <div className="bg-gradient-to-br from-blue-500 to-purple-600 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
                      <Brain className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className={`p-4 rounded-2xl ${msg.isError ? 'bg-red-900/20 border border-red-700' : `${cardBg} border ${borderClass} shadow-sm`}`}>
                        <div className={`whitespace-pre-wrap ${msg.isError ? 'text-red-300' : textClass}`}>
                          {msg.content}
                        </div>
                      </div>
                      <div className="text-xs mt-2 text-gray-500 flex items-center gap-2">
                        <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                        {msg.isError && <span className="text-red-500">⚠️ Error</span>}
                      </div>
                    </div>
                  </div>
                )}
                {msg.role === 'user' && (
                  <div className="max-w-2xl">
                    <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white p-4 rounded-2xl shadow-md">
                      {msg.content}
                    </div>
                    <div className="text-xs mt-2 text-right text-gray-500">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isGenerating && (
              <div className="flex justify-start">
                <div className={`${cardBg} p-4 rounded-2xl border ${borderClass} shadow-sm`}>
                  <div className="flex items-center gap-3">
                    <Loader className="w-5 h-5 animate-spin text-blue-600" />
                    <span className={secondaryText}>AI is thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className={`border-t ${borderClass} ${cardBg} p-4 shadow-lg`}>
          <div className="max-w-4xl mx-auto">
            <div className={`flex gap-3 p-4 rounded-2xl ${darkMode ? 'bg-gray-800' : 'bg-gray-50'} border ${borderClass}`}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message here... (Enter to send)"
                className={`flex-1 bg-transparent ${textClass} placeholder-gray-500 focus:outline-none resize-none`}
                rows="1"
                disabled={isGenerating}
                style={{ minHeight: '24px', maxHeight: '120px' }}
              />
              <button
                onClick={handleSubmit}
                disabled={!input.trim() || isGenerating}
                className={`p-3 rounded-lg transition-all ${
                  input.trim() && !isGenerating 
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white hover:shadow-lg transform hover:scale-105' 
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isGenerating ? <Loader className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
            <div className="text-xs mt-2 text-center text-gray-500">
              {isGenerating ? (
                <span className="text-blue-500">⚡ AI is generating your response...</span>
              ) : (
                <span>Press <kbd className="px-2 py-1 bg-gray-700 rounded text-white">Enter</kbd> to send • <kbd className="px-2 py-1 bg-gray-700 rounded text-white">Shift+Enter</kbd> for new line</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Panel */}
      {currentArtifact && (
        <div className={`w-1/2 border-l ${borderClass} ${darkMode ? 'bg-gray-900' : 'bg-gray-100'} flex flex-col`}>
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-gray-200'} p-4 border-b ${borderClass} shadow-sm`}>
            <div className="flex items-center justify-between">
              <h3 className={`${textClass} font-semibold truncate flex items-center gap-2`}>
                <Code2 className="w-4 h-4" />
                {currentArtifact.title}
              </h3>
              <div className="flex items-center gap-2">
                <div className="flex bg-gray-700 rounded-lg p-1">
                  <button 
                    onClick={() => setViewMode('preview')} 
                    className={`px-3 py-1 rounded text-xs transition ${viewMode === 'preview' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                    title="Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setViewMode('code')} 
                    className={`px-3 py-1 rounded text-xs transition ${viewMode === 'code' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                    title="View Code"
                  >
                    <Code2 className="w-4 h-4" />
                  </button>
                </div>
                <button 
                  onClick={copyCode} 
                  className="px-3 py-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition"
                  title="Copy Code"
                >
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-white" />}
                </button>
                <button 
                  onClick={downloadCode} 
                  className="px-3 py-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition"
                  title="Download HTML"
                >
                  <Download className="w-4 h-4 text-white" />
                </button>
                <button 
                  onClick={() => setCurrentArtifact(null)} 
                  className="p-2 hover:bg-gray-700 rounded-lg transition"
                  title="Close Preview"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-hidden">
            {viewMode === 'preview' ? (
              <iframe 
                srcDoc={currentArtifact.code} 
                className="w-full h-full bg-white" 
                sandbox="allow-scripts allow-same-origin" 
                title="Code Preview"
              />
            ) : (
              <div className="w-full h-full bg-gray-950 p-4 overflow-auto">
                <pre className="text-green-400 text-xs font-mono leading-relaxed">
                  <code>{currentArtifact.code}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
  @keyframes fadeIn {
      from {
          opacity: 0;
          transform: translateY(10px);
      }
      to {
          opacity: 1;
          transform: translateY(0);
      }
  }

  .animate-fadeIn {
      animation: fadeIn 0.3s ease-out;
  }

  kbd {
      font-family: monospace;
      font-size: 0.75rem;
  }

  .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
  }
`}</style>
    </div>
  );
}