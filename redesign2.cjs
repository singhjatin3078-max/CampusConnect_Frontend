const fs = require('fs');
const path = require('path');

const directories = [
  path.join(__dirname, 'src', 'pages'),
  path.join(__dirname, 'src', 'components')
];

const replacements = [
  { regex: /bg-green-100/g, replacement: "bg-emerald-500/20" },
  { regex: /border-green-200/g, replacement: "border-emerald-500/30" },
  { regex: /bg-gray-100/g, replacement: "bg-slate-800" },
  { regex: /bg-gray-200/g, replacement: "bg-slate-700" },
  { regex: /bg-blue-50/g, replacement: "bg-blue-900/30 text-blue-300" }
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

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
console.log("Fixes applied!");
