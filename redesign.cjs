const fs = require('fs');
const path = require('path');

const directories = [
  path.join(__dirname, 'src', 'pages'),
  path.join(__dirname, 'src', 'components')
];

const replacements = [
  // Layout and Backgrounds
  { regex: /bg-slate-100/g, replacement: "bg-[#0B1120]" },
  { regex: /bg-white/g, replacement: "bg-slate-900/60 backdrop-blur-xl border-slate-800" },
  { regex: /bg-slate-50/g, replacement: "bg-slate-800/40 backdrop-blur-md border-slate-700/50" },
  
  // Text Colors
  { regex: /text-gray-800/g, replacement: "text-white" },
  { regex: /text-gray-700/g, replacement: "text-slate-200" },
  { regex: /text-gray-600/g, replacement: "text-slate-300" },
  { regex: /text-gray-500/g, replacement: "text-slate-400" },
  { regex: /text-blue-700/g, replacement: "text-blue-400" },
  { regex: /text-green-700/g, replacement: "text-emerald-400" },
  { regex: /text-indigo-700/g, replacement: "text-indigo-400" },
  { regex: /text-red-700/g, replacement: "text-rose-400" },
  
  // Borders
  { regex: /border-slate-200/g, replacement: "border-slate-800/60" },
  { regex: /border-gray-200/g, replacement: "border-slate-700/50" },
  { regex: /border /g, replacement: "border border-slate-700/50 " },
  { regex: /border"/g, replacement: "border border-slate-700/50\"" },
  
  // Inputs and Textareas
  { regex: /w-full border p-3 rounded-xl/g, replacement: "w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-inner shadow-black/20" },
  { regex: /flex-1 border p-3 rounded-xl/g, replacement: "flex-1 border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-inner shadow-black/20" },
  
  // Shadows
  { regex: /shadow-lg/g, replacement: "shadow-2xl shadow-black/50" },
  { regex: /shadow-md/g, replacement: "shadow-xl shadow-black/40 hover:shadow-blue-900/20" },
  { regex: /shadow"/g, replacement: "shadow-xl shadow-black/40\"" },
  { regex: /shadow /g, replacement: "shadow-xl shadow-black/40 " },
  
  // Buttons (Primary Blue)
  { regex: /bg-blue-600 hover:bg-blue-700/g, replacement: "bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5" },
  // Buttons (Primary Indigo)
  { regex: /bg-indigo-600 hover:bg-indigo-700/g, replacement: "bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/50 transition-all duration-300 hover:-translate-y-0.5" },
  // Buttons (Danger Red)
  { regex: /bg-red-600 hover:bg-red-700/g, replacement: "bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/30 hover:shadow-red-500/50 transition-all duration-300 hover:-translate-y-0.5" },
  { regex: /bg-red-500 hover:bg-red-600/g, replacement: "bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 hover:shadow-rose-500/50 transition-all duration-300 hover:-translate-y-0.5" },
  // Buttons (Success Green)
  { regex: /bg-green-600 hover:bg-green-700/g, replacement: "bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/30 hover:shadow-emerald-500/50 transition-all duration-300 hover:-translate-y-0.5" },
  
  // Badges / Tags
  { regex: /bg-green-100 text-green-700/g, replacement: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
  { regex: /bg-gray-100 text-gray-600/g, replacement: "bg-slate-700/50 text-slate-300 border-slate-600/50" }
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;
  
  // Specific fix for Sidebar
  if (filePath.includes('Sidebar.jsx')) {
    content = content.replace(/bg-slate-900/g, "bg-[#040814] border-r border-slate-800/60 shadow-2xl shadow-black/50");
    content = content.replace(/hover:bg-slate-800/g, "hover:bg-slate-800/50 hover:text-blue-400 transition-all duration-300");
  }

  // Specific fix for GroupChatPage (Messages)
  if (filePath.includes('GroupChatPage.jsx')) {
    content = content.replace(/bg-blue-600 text-white/g, "bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-900/20 border border-blue-500/30");
  }

  // Inputs
  content = content.replace(/className="flex-1 border p-3 rounded-xl"/g, 'className="flex-1 border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-inner shadow-black/20"');

  for (const { regex, replacement } of replacements) {
    content = content.replace(regex, replacement);
  }
  
  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${path.basename(filePath)}`);
  }
}

directories.forEach(dir => {
  if (fs.existsSync(dir)) {
    fs.readdirSync(dir).forEach(file => {
      if (file.endsWith('.jsx')) {
        processFile(path.join(dir, file));
      }
    });
  }
});

// Update index.css for global body background
const cssPath = path.join(__dirname, 'src', 'index.css');
if (fs.existsSync(cssPath)) {
  let cssContent = fs.readFileSync(cssPath, 'utf8');
  if (!cssContent.includes('background-color')) {
    cssContent = cssContent.replace('body{', 'body{\n  background-color: #0B1120;\n  color: #f1f5f9;');
    fs.writeFileSync(cssPath, cssContent, 'utf8');
    console.log('Updated: index.css');
  }
}

console.log("Redesign complete!");
