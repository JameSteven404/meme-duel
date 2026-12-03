import { face, sample } from './cards';
import license from '../v2/fonts/inter-OFL.txt?url';

const gallery = document.querySelector('#mood-cards');
gallery?.append(...['cheems', 'block', 'tat-thong-bao'].map(id => face(sample(id))));
const licenseLink = document.querySelector<HTMLAnchorElement>('#display-font-license');
if (licenseLink) licenseLink.href = license;
