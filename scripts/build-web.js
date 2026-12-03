// Tarayıcı/uygulama için gerekenleri public/ altına üretir:
//  - public/engine.js : cards.js + questions.json + referee.js + game.js (çevrimdışı bot modu için)
//  - public/vendor/socket.io.min.js : çevrimiçi mod istemcisi
//  - public/vendor/model-viewer.min.js : 3B karakter görüntüleyici
// Çalıştır: npm run build
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const mods = {
  './cards': read('cards.js'),
  './questions.json': 'module.exports = ' + read('questions.json').trim() + ';',
  './referee': read('referee.js'),
  './quizgen': read('quizgen.js'),
  './game': read('game.js'),
};
let out = '/* Otomatik üretildi: scripts/build-web.js. Elle düzenlemeyin. */\n(function () {\n  var defs = {};\n';
for (const [name, src] of Object.entries(mods)) {
  out += `  defs[${JSON.stringify(name)}] = function (module, exports, require) {\n${src}\n};\n`;
}
out += `  var cache = {};
  function req(name) {
    if (cache[name]) return cache[name].exports;
    var m = (cache[name] = { exports: {} });
    defs[name](m, m.exports, req);
    return m.exports;
  }
  window.SiyerEngine = req('./game');
  window.SiyerCards = req('./cards');
  window.SiyerReferee = req('./referee');
  window.SiyerQuiz = { bank: req('./questions.json'), make: req('./quizgen').make };
})();
`;
fs.writeFileSync(path.join(root, 'public', 'engine.js'), out);

const vendor = path.join(root, 'public', 'vendor');
fs.mkdirSync(vendor, { recursive: true });
fs.copyFileSync(
  path.join(path.dirname(require.resolve('socket.io', { paths: [root] })), '..', 'client-dist', 'socket.io.min.js'),
  path.join(vendor, 'socket.io.min.js')
);
// 3B karakter görüntüleyici (klasik script olarak; Android'de file:// altında da çalışsın diye UMD sürümü).
fs.copyFileSync(
  path.join(path.dirname(require.resolve('@google/model-viewer/package.json', { paths: [root] })), 'dist', 'model-viewer-umd.min.js'),
  path.join(vendor, 'model-viewer.min.js')
);
console.log('public/engine.js, public/vendor/socket.io.min.js ve model-viewer.min.js hazır.');
