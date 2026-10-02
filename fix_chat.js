const fs = require('fs');
let code = fs.readFileSync('client/src/components/ChatPanel.tsx', 'utf8');

// Replace event names with dynamic prefix
code = code.replace(
  /export default function ChatPanel\(\{(.*?)\}: ChatPanelProps\) \{/s,
  "export default function ChatPanel({$1, eventNamePrefix = 'chat'}: ChatPanelProps) {"
);

code = code.replace(/'chat:history'/g, "`${eventNamePrefix}:history`");
code = code.replace(/'chat:message'/g, "`${eventNamePrefix}:message`");
code = code.replace(/'chat:reactionUpdated'/g, "`${eventNamePrefix}:reactionUpdated`");
code = code.replace(/'chat:send'/g, "`${eventNamePrefix}:send`");
code = code.replace(/'chat:react'/g, "`${eventNamePrefix}:react`");

fs.writeFileSync('client/src/components/ChatPanel.tsx', code);
