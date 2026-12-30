// Forja — ferramentas do chat: contar e resumir texto local (parte do Chat Ao Vivo, sem API)
window.KORVIL_CHAT_PARTS=window.KORVIL_CHAT_PARTS||{};
window.KORVIL_CHAT_PARTS['Forja']={nome:'Forja',funcao:'ferramentas do chat: contar e resumir texto local',
ferramenta(t){const p=t.trim().split(/\s+/).filter(Boolean);return 'Ferramenta Forja: '+p.length+' palavras, '+t.length+' caracteres.'}
};
