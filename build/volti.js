// Ritaglia i volti dei coach per il voucher regalo: da staff-mini/*.webp a staff-mini/volti/*.jpg (quadrati).
// Sono JPEG perché il motore che disegna il voucher nell'email non legge i WebP.
// Nuovo coach: aggiungi qui la sua riga e lancia "npm run build:volti".
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// centro del viso, cima della testa e mento, in pixel della foto di partenza
const VOLTI = {
    arcaini: [203, 38, 200], bernini: [220, 96, 304], cappadonna: [236, 48, 207], ceccoli: [150, 19, 265],
    latini: [210, 41, 214], lucca: [194, 156, 295], mannino: [268, 84, 290], passi: [203, 62, 229],
    pesce: [243, 62, 304], verrigni: [217, 67, 279], zangrandi: [207, 164, 297], james: [381, 313, 573],
};
const LATO = 400, dir = path.join(__dirname, '../staff-mini');
fs.mkdirSync(path.join(dir, 'volti'), { recursive: true });

Promise.all(Object.entries(VOLTI).map(async ([id, [cx, cima, mento]]) => {
    const foto = sharp(path.join(dir, `${id}.webp`));
    const { width, height } = await foto.metadata();
    const lato = Math.min(width, height, Math.round((mento - cima) / 0.5));
    const left = Math.max(0, Math.min(width - lato, Math.round(cx - lato / 2)));
    const top = Math.max(0, Math.min(height - lato, Math.round(cima - lato * 0.13)));
    await foto.extract({ left, top, width: lato, height: lato }).resize(LATO, LATO)
        .jpeg({ quality: 84 }).toFile(path.join(dir, 'volti', `${id}.jpg`));
})).then(() => console.log(`${Object.keys(VOLTI).length} volti in staff-mini/volti`));
