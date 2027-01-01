// Sharing the app's web address shows a title, a description and the preview picture.
// Run: node tests/link-preview.test.js "$PWD/index.html"   (no browser needed)
const fs = require('fs'), path = require('path');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + what); if (!ok) failed++; };

const page = process.argv[2], html = fs.readFileSync(page, 'utf8');
const SITE = 'https://triqstr.github.io/Dash-Diet/';
const tag = name => (html.match(new RegExp('<meta (?:property|name)="' + name + '" content="([^"]*)">')) || [])[1] || '';

check(tag('og:title') === "Ward's Diet Helper", 'The preview has the app name');
check(tag('og:description').length > 20, 'The preview has a description');
check(tag('og:url') === SITE, 'The preview points to the online app');
check(tag('twitter:card') === 'summary_large_image', 'The picture is shown large');

const image = tag('og:image');
check(image.startsWith(SITE), 'The picture has a full web address');
const file = path.join(path.dirname(page), image.slice(SITE.length));
check(fs.existsSync(file) && fs.statSync(file).isFile(), 'The picture is in the project');
const png = fs.readFileSync(file);
check(png.readUInt32BE(16) === +tag('og:image:width') && png.readUInt32BE(20) === +tag('og:image:height'), 'The picture size is right (' + png.readUInt32BE(16) + ' x ' + png.readUInt32BE(20) + ')');

console.log(failed ? '\n' + failed + ' check(s) FAILED' : '\nAll checks passed');
process.exit(failed ? 1 : 0);
