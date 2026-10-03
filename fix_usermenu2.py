import re

with open('client/src/components/UserMenu.tsx', 'r') as f:
    content = f.read()

content = content.replace("const { user, token, setAuth, logout } = useAuthStore();", "const { user, token, setAuth, updateUser, logout } = useAuthStore();")
content = content.replace("setAuth(data.avatarUrl ? { ...user, avatarUrl: data.avatarUrl } : user, token);", "if (data.avatarUrl) updateUser({ avatarUrl: data.avatarUrl });")

# Fix the displayAvatar logic
# Remove the old logic and replace with getAvatarUrl(user.avatarUrl) || getDefaultAvatarUrl(user.username)
old_display_avatar = """  let displayAvatar = user.avatarUrl;
  if (displayAvatar && !displayAvatar.startsWith('http')) {
    displayAvatar = (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + displayAvatar;
  }"""

new_display_avatar = """  const displayAvatar = getAvatarUrl(user.avatarUrl) || getDefaultAvatarUrl(user.username);"""

content = content.replace(old_display_avatar, new_display_avatar)

with open('client/src/components/UserMenu.tsx', 'w') as f:
    f.write(content)

