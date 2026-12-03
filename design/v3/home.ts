import { face, sample } from './cards';

document.querySelector('#home-cards')?.append(...['cheems', 'khong-ai-hoi'].map(id => face(sample(id), { mode: 'field' })));
