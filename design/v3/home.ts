import { face, sample } from './cards';

document.querySelector('#home-cards')?.append(face(sample('cheems')), face(sample('khong-ai-hoi')));
