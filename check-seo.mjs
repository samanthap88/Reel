import assert from "node:assert/strict"
import {JSDOM} from "jsdom"
const root=process.env.TEST_URL||'http://localhost:3000'
async function get(path){
 const r=await fetch(new URL(path,root),{headers:{"user-agent":"Twitterbot/1.0"}})
 assert.equal(r.status,200,path)
 return r
}
for (const [path,type] of [['/','WebSite'],['/title/movie-157336','Movie'],['/title/tv-1396','TVSeries'],['/friends/example',null]]){
 const d=new JSDOM(await (await get(path)).text()).window.document
 if(!type){assert.match(d.querySelector('meta[name=robots]').content,/noindex/);continue}
 const schema=JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)
 assert.equal(schema['@type'],type)
 assert.equal(d.querySelector('link[rel=canonical]').href,schema.url)
 assert.equal(new URL(schema.url).pathname,path)
 assert.ok(d.querySelector('meta[name=description]').content)
 assert.ok(d.querySelector('meta[property="og:image"]').content)
 assert.equal(d.querySelector('meta[name="twitter:card"]').content,"summary_large_image")
 console.log(type,d.title)
}
const xml=await (await get('/sitemap.xml')).text()
const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.ok(urls.length>=251)
assert.equal(urls.length,new Set(urls).size)
assert.ok(urls.every(u=>/^\/(title\/(tv|movie)-\d+)?$/.test(new URL(u).pathname)))
assert.match(await (await get('/robots.txt')).text(),/Sitemap:/)
const image=Buffer.from(await (await get('/share')).arrayBuffer())
assert.equal(image.readUInt32BE(16),1200)
assert.equal(image.readUInt32BE(20),630)
console.log(urls.length,"unique public URLs, profile exclusion and preview checks passed")
