import ReactDOM from 'react-dom/client';
import 'dayjs/locale/ru';
import './index.css';
import { App } from './App';

const rootElement = document.getElementById('root');

const root = ReactDOM.createRoot(rootElement);

root.render(<App />);
