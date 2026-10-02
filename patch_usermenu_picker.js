const fs = require('fs');
let code = fs.readFileSync('client/src/components/UserMenu.tsx', 'utf8');

// Add import
code = code.replace(
  "import UserProfileModal from './UserProfileModal';",
  "import UserProfileModal from './UserProfileModal';\nimport AvatarSelectionModal from './AvatarSelectionModal';"
);

// Add state
code = code.replace(
  "const [isSavingName, setIsSavingName] = useState(false);",
  "const [isSavingName, setIsSavingName] = useState(false);\n  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);"
);

// Remove file upload logic and replace with handleAvatarSelect
const handleAvatarUploadRegex = /const handleAvatarUpload = async \[\s\S\]*?  const handleLogout = \(\) => {/s;
const handleAvatarSelectFn = `
  const handleAvatarSelect = async (url: string) => {
    setIsAvatarPickerOpen(false);
    try {
      const res = await fetch((import.meta.env.PROD ? '' : \`http://\${window.location.hostname}:4001\`) + '/api/user/avatar-url', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': \`Bearer \${token}\` },
        body: JSON.stringify({ avatarUrl: url })
      });
      if (!res.ok) throw new Error('Update failed');
      const data = await res.json();
      setAuth(data.avatarUrl ? { ...user, avatarUrl: data.avatarUrl } : user, token);
    } catch (err) {
      console.error('Avatar update error', err);
      alert('Failed to update avatar');
    }
  };

  const handleLogout = () => {`;
  
// Note: previous logic used handleAvatarUpload. I will replace it.
code = code.replace(/const handleAvatarUpload = async \([^)]*\) => {[\s\S]*?const handleLogout = \(\) => {/, handleAvatarSelectFn);

// Replace the Change Avatar button and hidden input
code = code.replace(
  /<button\s+role="menuitem"\s+onClick=\{\(\) => \{ fileInputRef\.current\?\.click\(\); \}\}[\s\S]*?<\/button>\s*<input type="file" ref=\{fileInputRef\} className="hidden" accept="image\/\*" onChange=\{handleAvatarUpload\} \/>/,
  `<button 
              role="menuitem"
              onClick={() => { setIsDropdownOpen(false); setIsAvatarPickerOpen(true); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Change Avatar
            </button>`
);

// Add the AvatarSelectionModal rendering right before </>
code = code.replace(
  "</>",
  `  <AvatarSelectionModal isOpen={isAvatarPickerOpen} onClose={() => setIsAvatarPickerOpen(false)} onSelect={handleAvatarSelect} currentUrl={displayAvatar} />
    </>`
);

fs.writeFileSync('client/src/components/UserMenu.tsx', code);
console.log("Done");
