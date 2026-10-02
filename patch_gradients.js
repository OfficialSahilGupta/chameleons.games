const fs = require('fs');

const gradientStyle = `style={{
                color: 'var(--girgit-accent, #BCA6FF)',
                backgroundImage: 'linear-gradient(90deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}`;

function replaceGradient(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Replace <span className="... text-transparent bg-clip-text bg-gradient-to-[^"]+">
  // with <span className="... font-bold" style={{...}}> (or keep other classes)
  
  const regex = /className="([^"]*)text-transparent\s+bg-clip-text\s+bg-gradient-to-[a-z]+\s+from-[^"]+"/g;
  
  content = content.replace(regex, (match, before) => {
    // Keep whatever classes were before (e.g. font-black, etc.)
    return `className="${before.trim()}"\n              ${gradientStyle}`;
  });

  fs.writeFileSync(filePath, content);
}

replaceGradient('client/src/modern-girgit/ModernGirgitLobbyModal.tsx');
replaceGradient('client/src/components/GameVersionPicker.tsx');
replaceGradient('client/src/components/ModernGirgitPreview.tsx');
