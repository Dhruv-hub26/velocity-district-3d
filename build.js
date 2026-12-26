import fs from 'node:fs'

const manifest = JSON.parse(fs.readFileSync('assets-manifest.json', 'utf8'))
const preview=process.argv.includes('--local')
const requested=process.argv.includes('--originals')
const sourceFor=v=>fs.existsSync(v.localDemoPath)?v.localDemoPath:v.modelPath
const available=manifest.vehicles.every(v=>fs.existsSync(sourceFor(v)))
if(requested&&!available)throw Error('Original fleet incomplete. Supply all 11 GLB files before publishing.')
const originalFleet = requested || (preview && available)
if (originalFleet) for (const car of manifest.vehicles) car.displayName = car.localDemoName || car.displayName
const names = manifest.vehicles.filter(v => v.playable).map(v => v.displayName)
const base = new URL(process.env.SITE_URL || ('https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost'))).origin
const out = process.argv.includes('--local') ? '.local-preview/' : 'dist/'

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

for (const file of ['vendor', 'public', 'style.css', 'game.js', 'physics.js', 'custom-vehicles.js', 'assets-manifest.json', 'credits.html', 'icon.svg']) {
  if (fs.existsSync(file)) {
    fs.cpSync(file, out + file, { recursive: true })
  }
}

if(originalFleet){
  const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  let credits = '<h2>Velocity District · Original models</h2><p>Non-commercial demo. Models rescaled for the game. Traffic meshes are simplified.</p>'
  for(const v of manifest.vehicles){
    const file=sourceFor(v), bytes=fs.readFileSync(file)
    const meta=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))).asset.extras
    credits+='<h3>'+esc(meta.title)+'</h3>'+[meta.author,meta.source,meta.license].map(esc).join('<br>')
    v.modelPath='public/vehicles/'+(v.playable?'playable':'police')+'/'+v.id+'.glb'
    v.license=meta.license
    v.source='glb'
    v.attribution=meta.author
    v.sourceUrl=meta.source
    fs.mkdirSync(out+v.modelPath.split('/').slice(0,-1).join('/'),{recursive:true})
    fs.copyFileSync(file,out+v.modelPath)
  }
  for(const n of [1,3,4]){
    const file='traffic-'+n+'.bin'
    if(!fs.existsSync('models/'+file))throw Error('Missing '+file)
    const modelPath='public/vehicles/traffic/'+file
    fs.copyFileSync('models/'+file,out+modelPath)
    manifest.traffic[n]={source:'bin',modelPath,license:manifest.vehicles[n].license,attribution:manifest.vehicles[n].attribution}
  }
  fs.writeFileSync(out+'credits.html','<!doctype html><meta charset="utf-8"><title>Vehicle credits</title>'+credits+'<p>Traffic meshes use the same licenses as their source vehicles. <a href="vendor/LICENSE">Three.js license</a></p>')
  fs.writeFileSync(out+'assets-manifest.json',JSON.stringify(manifest,null,2))
}
if(originalFleet)for(const v of manifest.vehicles){
  const bytes=fs.readFileSync(out+v.modelPath)
  if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB '+v.modelPath)
}
const seo = {
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name: 'Velocity District',
  genre: 'Racing',
  gamePlatform: 'Web browser',
  playMode: 'SinglePlayer',
  url: base
}

fs.writeFileSync(
  out + 'index.html',
  fs.readFileSync('index.html', 'utf8')
    .replace('<html lang="en">',originalFleet?'<html lang="en" data-originals="true">'+(preview?'<meta name="robots" content="noindex">':''):'<html lang="en">')
    .replaceAll('BASEURL', base)
    .replace('SCHEMA', JSON.stringify(seo))
    .replace('CARS', names.map(n => '<option>' + n + '</option>').join(''))
    .replace('CREDITS', '<a href="credits.html" target="_blank">Vehicle models and licenses ↗</a>')
)

fs.writeFileSync(out + 'robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + base + '/sitemap.xml')
fs.writeFileSync(out + 'sitemap.xml', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + base + '/</loc></url></urlset>')
