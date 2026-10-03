import re

with open('client/src/components/UserMenu.tsx', 'r') as f:
    content = f.read()

old_logic = """    try {
      const imageRes = await fetch(url);
      if (!imageRes.ok) throw new Error('Failed to fetch avatar image');
      const blob = await imageRes.blob();
      
      const formData = new FormData();
      formData.append('avatar', blob, 'avatar.jpg');

      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', {
        credentials: 'include',
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });"""

new_logic = """    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar-url', {
        credentials: 'include',
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ avatarUrl: url })
      });"""

content = content.replace(old_logic, new_logic)

with open('client/src/components/UserMenu.tsx', 'w') as f:
    f.write(content)

