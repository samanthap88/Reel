const url = new URL('https://api.themoviedb.org/3/search/multi')
url.searchParams.set('api_key',process.env.TMDB_API_KEY)
url.searchParams.set('query','Dune')
try {
  const res = await fetch(url, {redirect:'error',signal:AbortSignal.timeout(10000)})
  console.log('HTTP',res.status)
  if(res.ok) console.log('Results:',(await res.json()).results.length)
} catch(e) {console.log(e.cause?.code ?? e.name); process.exitCode=1}
