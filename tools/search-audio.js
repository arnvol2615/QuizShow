const { searchFiles, fileInfo, sleep } = require('./wiki');
const qs = process.argv.slice(2);
(async () => {
  for (const q of qs) {
    const files = (await searchFiles(q, 12)).filter(t => /\.(ogg|oga|mp3|opus|flac|wav|webm|jpg|jpeg|png)$/i.test(t));
    console.log('## ' + q);
    for (const f of files) console.log('   ' + f);
    await sleep(800);
  }
})();
