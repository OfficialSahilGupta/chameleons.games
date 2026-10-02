const fs = require('fs');

let content = fs.readFileSync('client/src/components/UserMenu.tsx', 'utf8');

// 1. Add refs and states
content = content.replace(
  'const dropdownRef = useRef<HTMLDivElement>(null);',
  `const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);`
);

// 2. Add handleAvatarUpload function
const handleAvatarUploadFn = `
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile || !token) return;
    if (rawFile.size > 5 * 1024 * 1024) {
      alert('File is too large! Maximum size is 5MB.');
      return;
    }
    setIsUploadingAvatar(true);
    setIsDropdownOpen(false);
    try {
      const { compressImage } = await import('../utils/imageCompression');
      const blob = await compressImage(rawFile, 400, 400, 0.6);
      const formData = new FormData();
      formData.append('avatar', blob, rawFile.name.replace(/\\.[^/.]+$/, "") + ".jpg");
      const res = await fetch((import.meta.env.PROD ? '' : \`http://\${window.location.hostname}:4001\`) + '/api/user/avatar', {
        method: 'POST',
        headers: { 'Authorization': \`Bearer \${token}\` },
        body: formData
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setAuth(data.avatarUrl ? { ...user, avatarUrl: data.avatarUrl } : user, token);
    } catch (err) {
      console.error('Avatar upload error', err);
      alert('Failed to upload avatar');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = () => {`;
content = content.replace('  const handleLogout = () => {', handleAvatarUploadFn);

// 3. Add hidden input and Change Avatar button
const buttonHtml = `
            {user.isGuest && (
              <button 
                role="menuitem"
                onClick={() => { setIsDropdownOpen(false); setNewName(user.username); setError(null); setIsEditNameOpen(true); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Change Name
              </button>
            )}
            <button 
              role="menuitem"
              onClick={() => { fileInputRef.current?.click(); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {isUploadingAvatar ? 'Uploading...' : 'Change Avatar'}
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
`;

content = content.replace(
  /{user\.isGuest && \(\s*<button[\s\S]*?Change Name\s*<\/button>\s*\)}/,
  buttonHtml
);

fs.writeFileSync('client/src/components/UserMenu.tsx', content);
console.log("Done");
