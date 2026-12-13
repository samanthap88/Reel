import SwiftUI

struct Film: Identifiable, Codable {
    let id: String
    let title: String
    let year: String
    var poster: String? = nil
    var tier = -1
    var kind: String { id.hasPrefix("tv") ? "Series" : "Movie" }
}
let samples = [
    Film(id:"movie693134", title:"Dune: Part Two", year:"2024"),
    Film(id:"tv95396", title:"Severance", year:"2022"),
    Film(id:"movie496243", title:"Parasite", year:"2019"),
    Film(id:"movie313369", title:"La La Land", year:"2016"),
    Film(id:"tv136315", title:"The Bear", year:"2022"),
    Film(id:"movie157336", title:"Interstellar", year:"2014"),
    Film(id:"movie129", title:"Spirited Away", year:"2001"),
    Film(id:"tv1396", title:"Breaking Bad", year:"2008")
]
let mint = Color(red:0.54, green:0.95, blue:0.76)
let moods = ["Didn't like it", "It was OK", "Liked it"]
struct Cover: View {
    let film: Film
    var body: some View {
        let colors: [Color] = [.orange,.cyan,.green,.purple,.blue,.indigo,.pink,.teal]
        let color = colors[samples.firstIndex{$0.id == film.id} ?? 5]
        ZStack {
            LinearGradient(colors:[color,color.opacity(0.15)], startPoint:.topLeading,endPoint:.bottomTrailing)
            Image(systemName:film.kind == "Series" ? "tv" : "film").font(.title2)
            if let path = film.poster {
                AsyncImage(url:URL(string:"https://image.tmdb.org/t/p/w342"+path)) { image in
                    image.resizable().scaledToFill()
                } placeholder: { EmptyView() }
            }
        }.frame(width:48,height:68).clipShape(RoundedRectangle(cornerRadius:7))
    }
}
struct Match: View {
    let film: Film
    let others: [Film]
    let save: (Film,Int)->Void
    @Environment(\.dismiss) var dismiss
    @State var tier = -1
    @State var low = 0
    @State var high = 0
    var body: some View {
        VStack(spacing:24) {
            Text(tier < 0 ? "How was it?" : "Which did you prefer?").font(.title.bold())
            if tier < 0 {
                Text(film.title).font(.title2)
                HStack {
                    ForEach([2,1,0],id:\.self) { t in
                        Button(moods[t]) {
                            tier = t
                            narrow(others.filter{$0.tier > t}.count, others.filter{$0.tier >= t}.count)
                        }
                    }
                }
            } else if low < high {
                let mid = (low+high)/2
                HStack {
                    choice(film) { narrow(low,mid) }
                    choice(others[mid]) { narrow(mid+1,high) }
                }
            }
            Button("Cancel") { dismiss() }.keyboardShortcut(.cancelAction)
        }.padding(36).frame(width:520)
    }
    func choice(_ f: Film, action:@escaping ()->Void) -> some View {
        Button(action:action) {
            VStack { Cover(film:f); Text(f.title).bold(); Text(f.year) }.frame(width:185,height:150)
        }
    }
    func narrow(_ a:Int,_ b:Int) {
        if a == b {
            var entry = film
            entry.tier = tier
            save(entry,a)
            dismiss()
        } else { low = a; high = b }
    }
}
struct Library: View {
    @AppStorage("library") var data = Data()
    @State var token = ""
    @State var query = ""
    @State var results = samples
    @State var message = ""
    @State var page = "Discover"
    @State var selected: Film?
    @State var settings = false
    var all: [Film] { (try? JSONDecoder().decode([Film].self,from:data)) ?? [] }
    var ranked: [Film] { all.filter{$0.tier >= 0} }
    var later: [Film] { all.filter{$0.tier < 0} }
    func store(_ entries:[Film]) { if let encoded = try? JSONEncoder().encode(entries) { data = encoded } }
    func score(_ film:Film) -> String {
        let group = ranked.filter{$0.tier == film.tier}
        guard let i = group.firstIndex(where:{$0.id == film.id}) else { return "" }
        let base = [0.0,3.5,7.0][film.tier]
        let span = film.tier == 2 ? 3.0 : 3.4
        return String(format:"%.1f",base + span * (1 - (Double(i)+0.5)/Double(group.count)))
    }
    var body: some View {
        HStack(spacing:0) {
            VStack(alignment:.leading,spacing:18) {
                Label("Reel",systemImage:"movieclapper.fill").font(.largeTitle.bold()).foregroundStyle(mint).padding(.bottom,18)
                ForEach(["Discover","Rankings","Watchlist"],id:\.self) { name in
                    Button {
                        page = name
                    } label: {
                        Label(name,systemImage:name == "Discover" ? "magnifyingglass" : name == "Rankings" ? "list.number" : "bookmark")
                            .frame(maxWidth:.infinity,alignment:.leading).padding(11)
                            .background(page == name ? mint.opacity(0.13) : .clear,in:RoundedRectangle(cornerRadius:9))
                            .foregroundStyle(page == name ? mint : .white)
                    }.buttonStyle(.plain)
                }
                Spacer()
                Button(token.isEmpty ? "Connect TMDB" : "TMDB settings") { settings = true }
            }.padding(22).frame(width:200).background(.white.opacity(0.04))
            VStack(alignment:.leading,spacing:16) {
                Text(page).font(.system(size:32,weight:.bold))
                if page == "Discover" {
                    TextField("Search movies and series",text:$query).textFieldStyle(.roundedBorder).controlSize(.large)
                    Text(message.isEmpty ? (token.isEmpty ? "Sample library  ·  Connect TMDB for full search" : query.isEmpty ? "Starter picks" : "Search results") : message).foregroundStyle(.secondary)
                }
                let rows = page == "Discover" ? results : page == "Rankings" ? ranked : later
                if rows.isEmpty && message != "Searching…" {
                    Text(page == "Discover" ? "No titles found." : "Find a title in Discover to get started.").foregroundStyle(.secondary)
                }
                ScrollView {
                    LazyVStack(spacing:10) {
                        ForEach(rows) { film in row(film) }
                    }
                }
            }.padding(30)
        }.frame(minWidth:820,minHeight:560).background(Color(red:0.055,green:0.065,blue:0.09))
        .sheet(item:$selected) { film in
            Match(film:film,others:ranked.filter{$0.id != film.id}) { entry,index in
                var updated = ranked.filter{$0.id != entry.id}
                updated.insert(entry,at:index)
                store(updated + later.filter{$0.id != entry.id})
            }
        }
        .sheet(isPresented:$settings) {
            VStack(alignment:.leading,spacing:16) {
                Text("Movie and series search").font(.title.bold())
                Link("Get a TMDB API Read Access Token",destination:URL(string:"https://www.themoviedb.org/settings/api")!)
                SecureField("Paste token for this session",text:$token)
                Text("The token is cleared when you quit. Clear the field to disconnect.")
                Text("This product uses the TMDB API but is not endorsed or certified by TMDB.").foregroundStyle(.secondary)
                Button("Done") { settings = false }.keyboardShortcut(.defaultAction)
            }.padding(30).frame(width:440)
        }
        .task(id:[query,token,String(settings),page]) {
            guard !settings, page == "Discover" else { return }
            await search()
        }
    }
    func row(_ film:Film) -> some View {
        let index = ranked.firstIndex{$0.id == film.id}
        let saved = later.contains{$0.id == film.id}
        return HStack(spacing:15) {
            if page == "Rankings", let index { Text("#"+String(index+1)).foregroundStyle(.secondary) }
            Cover(film:film)
            VStack(alignment:.leading,spacing:5) {
                Text(film.title).font(.headline)
                Text(film.kind+"  ·  "+film.year).foregroundStyle(.secondary)
            }
            Spacer()
            if let index {
                Text(score(ranked[index])).font(.title2.bold()).foregroundStyle(mint)
            } else {
                Button(saved ? "Unsave" : "+ Watchlist") {
                    store(saved ? all.filter{$0.id != film.id} : all+[film])
                }
            }
            Button(index == nil ? "Rank" : "Re-rank") { selected = film }.buttonStyle(.borderedProminent).tint(.teal)
            if index != nil {
                Menu {
                    Button("Remove ranking") { store(all.filter{$0.id != film.id}) }
                } label: { Image(systemName:"ellipsis") }.fixedSize()
            }
        }.padding(12).background(.white.opacity(0.055),in:RoundedRectangle(cornerRadius:12))
    }
    func search() async {
        let q = query.trimmingCharacters(in:.whitespacesAndNewlines)
        let key = token.trimmingCharacters(in:.whitespacesAndNewlines)
        message = ""
        guard !q.isEmpty, !key.isEmpty else {
            results = samples.filter{q.isEmpty || $0.title.localizedCaseInsensitiveContains(q)}
            return
        }
        results = []
        message = "Searching…"
        do {
            try await Task.sleep(for:.milliseconds(350))
            var url = URLComponents(string:"https://api.themoviedb.org/3/search/multi")!
            url.queryItems = [URLQueryItem(name:"query",value:q)]
            var request = URLRequest(url:url.url!)
            request.setValue("Bearer "+key,forHTTPHeaderField:"Authorization")
            let (bytes,response) = try await URLSession.shared.data(for:request)
            try Task.checkCancellation()
            guard (response as? HTTPURLResponse)?.statusCode == 200 else {
                message = "TMDB request failed. Check your token or retry later."
                return
            }
            struct Hit: Decodable {
                let id:Int
                let media_type:String
                let name,title,first_air_date,release_date,poster_path:String?
            }
            struct Response: Decodable { let results:[Hit] }
            results = try JSONDecoder().decode(Response.self,from:bytes).results.compactMap { hit in
                guard ["movie","tv"].contains(hit.media_type), let title = hit.title ?? hit.name else { return nil }
                return Film(id:hit.media_type+String(hit.id),title:title,year:String((hit.release_date ?? hit.first_air_date ?? "").prefix(4)),poster:hit.poster_path)
            }
            message = ""
        } catch { if !Task.isCancelled { message = "Couldn’t load results. Check your connection and try again." } }
    }
}
@main struct Reel: App {
    var body: some Scene {
        Window("Reel",id:"main") { Library().preferredColorScheme(.dark) }.defaultSize(width:960,height:720)
    }
}
