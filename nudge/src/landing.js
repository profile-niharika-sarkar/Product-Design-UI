/** Landing page: the gallery narrative around a live demo that runs entirely in this browser. */
import './fonts.js';
import './styles/crm.css';
import './styles/showcase.css';
import Local from './ui/adapters/local.js';
import App from './ui/app.js';
import Showcase from './ui/showcase.js';

const api = Local.createLocalAdapter();
Showcase.start(api.init().then(session => App.start({ api, session })));
