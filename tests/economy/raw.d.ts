// Vite/Vitest nạp file dạng chuỗi qua hậu tố ?raw.
declare module '*?raw' { const text: string; export default text; }
