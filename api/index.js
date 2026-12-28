// Вход для Vercel: тот же сервер, что и при npm start
import { server } from '../src/server.js';
export default (req, res) => { server.emit('request', req, res); };
