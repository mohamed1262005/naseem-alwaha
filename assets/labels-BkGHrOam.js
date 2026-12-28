function c(m,n=!0){const r=(m||"").trim();if(!r)return"—";const o=r.match(/^(?:غرفة|room)\s*(.+)$/i),t=o?o[1].trim():r;return n?`غرفة ${t}`:`Room ${t}`}export{c as r};
