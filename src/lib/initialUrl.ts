// Адреса, з якою браузер ВІДКРИВ застосунок (тобто яку вже обслужив сервер).
// rememberInitialUrl() викликається в main.tsx до рендеру. Використовується в NotFound:
// якщо невідома сторінка відкрита переходом усередині сайту, її варто спитати в сервера —
// там може бути інший сайт з цього ж домену (напр. /career/).
//
// Значення зберігається у window явним викликом, а не як const модуля: інакше збирач
// переносить «невикористаний» модуль у чанк NotFound і адреса запам'ятовується запізно.
declare global {
  interface Window {
    __initialUrl?: string;
  }
}

export function rememberInitialUrl() {
  window.__initialUrl ??= window.location.pathname + window.location.search;
}

export const getInitialUrl = () => window.__initialUrl ?? '';
