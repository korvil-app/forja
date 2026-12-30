// K-ONECTOR:motor:forja — carrega o motor aberto da dona sob demanda (pesos no aparelho)
export const MOTOR={"ia": "FORJA", "key": "forja", "motor": "Vite + Tauri", "licenca": "MIT / MIT-Apache", "fonte": "vitejs/vite + tauri-apps/tauri", "uso": "gerar setup/programa", "repo_dona": "forja", "regra": "arquivo do motor SO na dona; outras IAs so comando/link K-ONECTOR, sem duplicar arquivo inteiro", "pesos": "pesos grandes baixam uma vez no aparelho dele, nao pesam no repo"};
export async function carregarMotor(){return MOTOR}
