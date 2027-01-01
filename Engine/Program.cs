using System.Text.RegularExpressions;
using System.Diagnostics;
using System.Net;

var root=AppContext.BaseDirectory;
var web=root;
var assets=Path.Combine(root,"Assets/StreamingAssets/Accompaniment");
Directory.SetCurrentDirectory(root);
var paths=new[]{"Styles","Voicings"}.SelectMany(dir=>Directory.GetFiles(Path.Combine(assets,dir),"*.json"))
    .Append(Path.Combine(assets,"Bass","bossanova.json"))
    .Append(Path.Combine(assets,"Drums","bossaDrums.json"))
    .Append(Path.Combine(assets,"Performance.json")).ToDictionary(p=>Path.GetFileName(p));
Arrangement.GuitarFolder=assets;
Arrangement.ValidateHarmony();
var scores=new[]{"Chart","AllTheThings","FlyMeToTheMoon","Ipanema","BlueBossa"}.Select(name=>File.ReadAllText(Path.Combine(root,"Assets/Resources",name+".txt"))).ToArray();
var themes=scores.Select(text=>new Chart(text)).ToArray();
Chart AtTempo(int song,int bpm)=>bpm==0?themes[song]:bpm is >=60 and <=220?new Chart(scores[song],bpm):throw new ArgumentOutOfRangeException(nameof(bpm));
var builder=WebApplication.CreateBuilder();
builder.Logging.ClearProviders();
builder.WebHost.ConfigureKestrel(o=>{o.Listen(IPAddress.Loopback,0);o.Limits.MaxRequestBodySize=2_000_000;});
var app=builder.Build();
string url=null;
app.Use(async (ctx,next)=>{
    ctx.Response.Headers.CacheControl="no-store";
    if("http://"+ctx.Request.Host!=url || (ctx.Request.Method=="POST" &&
       (ctx.Request.Headers.Origin!=url || !ctx.Request.HasJsonContentType()))){
        ctx.Response.StatusCode=403;return;
    }
    await next();
});
app.MapGet("/NineLives.ico",()=>Results.File(Path.Combine(root,"NineLives.ico"),"image/x-icon"));
foreach(var file in new[]{"index.html","patterns.html","stage.js","console.js","club.css","encoder.js","vendor/lame.js","CREDITS.md","studio.css","studio.js","music.js","audio.js","vendor/abcjs-basic-min.js"})
    app.MapGet("/"+(file=="index.html"?"":file),()=>Results.File(Path.Combine(web,file),
        file.EndsWith("js")?"text/javascript":file.EndsWith(".md")?"text/plain; charset=utf-8":file.EndsWith("css")?"text/css":"text/html; charset=utf-8"));
foreach(var name in new[]{"piano","bass","drums","guitar"})
    app.MapGet("/models/"+name+".glb",()=>Results.File(Path.Combine(root,"models",name+".glb"),"model/gltf-binary"));
// TODO before commercial release: replace HQJazzKit or confirm licensing.
var local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
var dataRoot=Path.Combine(local,"ninelives");
var legacyRoot=Path.Combine(local,"JazzCat");
var testing=args.Contains("--test");
var profileRoot=testing?Path.Combine(root,"Library","TestProfiles"):Path.Combine(dataRoot,"Presets");
Directory.CreateDirectory(profileRoot);
string Profile(string id)=>id=="Felix"?"Felix":"default";
string ProfilePath(string id)=>Path.Combine(profileRoot,Profile(id)+".json");
// A new save always goes to ninelives. Leave older installations' files intact.
string SavedPath(string path){
    if(testing || File.Exists(path))return path;
    return Path.Combine(legacyRoot,"Presets",Path.GetFileName(path));
}
string WalkPath(string id){
    var target=SavedPath(Path.Combine(profileRoot,Profile(id)+"-walking.json"));
    return File.Exists(target)?target:Path.Combine(assets,"Bass","walking.json");
}
string ReadProfile(string id){
    var path=SavedPath(ProfilePath(id));
    if(File.Exists(path))return File.ReadAllText(path);
    if(id=="Felix")return File.ReadAllText(Path.Combine(root,"Felix.json"));
    var perf=System.Text.Json.Nodes.JsonNode.Parse(File.ReadAllText(paths["Performance.json"]));
    perf["drumLevels"]=System.Text.Json.JsonSerializer.SerializeToNode(Arrangement.DrumLabels.Select(_=>100));
    perf["melodyGrace"]=100;perf["melodyGhost"]=100;
    return System.Text.Json.JsonSerializer.Serialize(new {files=new Dictionary<string,string>{{"Performance.json",perf.ToJsonString()}},state=new {}});
}
app.MapGet("/profile/{id}",(string id)=>Results.Text(ReadProfile(id),"application/json"));
app.MapGet("/upright/{bank}/{file}",(string bank,string file)=>{
    if(bank!="sneaky" ||
        !Regex.IsMatch(file,@"\A(?:map\.json|[0-9]{2}-[12]\.wav)\z"))return Results.NotFound();
    var path=Path.Combine(web,"Upright",bank,file);
    return File.Exists(path)?Results.File(path,file=="map.json"?"application/json":"audio/wav"):Results.NotFound();
});
var editGate=new object();
string Revision(string text)=>Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(text)));
app.MapPost("/walk-patterns",(WalkEdit edit)=>{
    lock(editGate){
        try {
            var walkFile=WalkPath(edit.profile);
            string original=File.ReadAllText(walkFile),json=original;
            if(edit.disabled!=null){
                if(edit.revision!=Revision(original))throw new Exception("配置已在其他窗口修改，请刷新后重试。");
                var doc=System.Text.Json.Nodes.JsonNode.Parse(original);
                var keys=doc["patterns"].AsObject().Select(p=>p.Key).ToArray();
                var allowed=keys.Select(k=>"1 "+k).Concat(Arrangement.TwoBeatKeys(original)).ToHashSet();
                if(edit.disabled.Any(k=>!allowed.Contains(k)))throw new Exception("无效音型");
                if(edit.intensity!=null){
                    if(edit.intensity.Any(x=>(x.Key!="ending"&&!allowed.Contains(x.Key))||x.Value<0||x.Value>150))throw new Exception("音型力度无效");
                    doc["intensity"]=System.Text.Json.JsonSerializer.SerializeToNode(edit.intensity);
                }
                doc["停用音型"]=System.Text.Json.JsonSerializer.SerializeToNode(edit.disabled.Distinct());
                json=doc.ToJsonString(new System.Text.Json.JsonSerializerOptions{
                    WriteIndented=true,Encoder=System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
                })+"\n";
            }
            var rows=Arrangement.InspectWalk(themes[edit.song],json);
            if(edit.save && edit.disabled!=null && json!=original){
                if(File.ReadAllText(walkFile)!=original)throw new Exception("配置已改变，请刷新后重试。");
                var backup=Path.Combine(root,"Library/RuleBackups");
                Directory.CreateDirectory(backup);
                walkFile=Path.Combine(profileRoot,Profile(edit.profile)+"-walking.json");
                string tmp=walkFile+"."+Guid.NewGuid()+".tmp";
                File.WriteAllText(tmp,json);
                if(!File.Exists(walkFile))File.Move(tmp,walkFile);
                else File.Replace(tmp,walkFile,Path.Combine(backup,"walking-"+Guid.NewGuid()+".json"));
            }
            int ending=System.Text.Json.Nodes.JsonNode.Parse(json)["intensity"]?["ending"]?.GetValue<int>()??100;
            return Results.Json(new {rows,ending,revision=Revision(edit.save?json:original)});
        } catch(Exception ex){return Results.Json(new {error=ex.Message});}
    }
});
// Optional local samples are never copied into the distributable.
var localKit=Path.Combine(dataRoot,"HQJazzKit");
if(!Directory.Exists(localKit))localKit=Path.Combine(legacyRoot,"HQJazzKit");
var kit=Directory.Exists(Path.Combine(root,"HQJazzKit"))?Path.Combine(root,"HQJazzKit"):localKit;
var kitNames=Directory.Exists(kit)?Directory.GetFiles(kit,"*.wav")
    .Select(Path.GetFileNameWithoutExtension)
    .Where(n=>Regex.IsMatch(n,@"\A(?:Ride|Crash|HHClosed|HHOpen|HHPedal|Kick1|SnareHit|SnareSide|Tom[234])[257]\z"))
    .ToHashSet():new HashSet<string>();
app.MapGet("/drums/{name}",(string name)=>{
    if(Regex.IsMatch(name,@"\ABrush(?:Sweep[1-4]|Tap[1-4]|Accent|Crash|Swell)\z"))
        return Results.File(Path.Combine(root,"Assets","StreamingAssets","BrushKit",name+".wav"),"audio/wav");
    if(kitNames.Contains(name))return Results.File(Path.Combine(kit,name+".wav"),"audio/wav");
    return Results.NotFound();
});
app.MapGet("/files",()=>Results.Json(new{kitNames,files=paths.ToDictionary(x=>x.Key,x=>File.ReadAllText(x.Value)),
    drumLabels=Arrangement.DrumLabels,bass=Backing.BassFiles,chords=Backing.CompFiles,drums=Backing.DrumFiles,fv=Voicing.Files.Take(6),auto=Voicing.Auto,nylon=true}));
var renderSlot=new SemaphoreSlim(1);

app.MapPost("/keyboard",async (TakeRequest take,CancellationToken token)=>{
    if(take.preroll is <0 or >.15 || take.reverb is <0 or >100 || (uint)take.song>=themes.Length)return Results.BadRequest();
    if(take.bpm!=0 && take.bpm is <60 or >220)return Results.BadRequest();
    var theme=AtTempo(take.song,take.bpm);
    if(take.pickup<0 || take.pickup>theme.firstBeat || (take.melody && take.nylon) ||
       (!take.melody && take.pickup!=0))return Results.BadRequest();
    if(take.notes==null || take.notes.Length is <1 or >4096) return Results.BadRequest();
    var notes=new List<Arrangement.Sound>();
    foreach(var n in take.notes){
        if(n==null || Math.Abs(n.touchOffset)>.021 || n.pitch is <0 or >127 || n.at< -take.pickup || n.at>=theme.bars.Length*4 || n.length<=0 || n.length>theme.bars.Length*4+1+take.pickup || n.gain is <0 or >1)
            return Results.BadRequest();
        notes.Add(new Arrangement.Sound{track=take.melody?0:2,start=take.preroll+(n.at+take.pickup)*theme.beat,touchOffset=n.touchOffset,length=n.length*theme.beat,pitch=n.pitch,gain=n.gain});
    }
    await renderSlot.WaitAsync(token);
    try{
        using var grand=new GrandPiano(Path.Combine(root,"Assets","StreamingAssets","Grand",take.nylon?"Nylon.bytes":"C5.bytes"),take.nylon);
        return Results.File(grand.Preview(notes,take.reverb),"audio/wav");
    }catch(Exception ex) when(!token.IsCancellationRequested){
        Console.Error.WriteLine(ex.Message);
        return Results.StatusCode(503);
    }finally{renderSlot.Release();}
});
app.MapPost("/preview",(Request req)=>{
    lock(paths){
        try{
            if(req.bass is not (0 or 2)||req.comp!=req.bass||req.drums!=req.bass||req.walking&&req.bass!=0)
                throw new Exception("请选择 Swing Jazz 或 Bossa Nova");
            var theme=AtTempo(req.song,req.bpm);
            if(req.files.Count!=paths.Count || paths.Keys.Any(n=>!req.files.ContainsKey(n)))throw new Exception("规则文件不完整");
            var changed=req.files.Where(x=>x.Value!=req.original[x.Key]).ToArray();
            foreach(var (name,value) in changed){
                if(File.ReadAllText(paths[name])!=req.original[name]) throw new Exception(name+" 已在外部改变，请刷新后重试");
                Preview.Validate(name,req.original[name],value);
            }
            Preview.Files=req.files;
            StyleFile.Reset();
            var setup=new Backing{comp=req.comp,drums=req.drums,variation=req.variation,voicing=req.nylon?Voicing.Auto:req.fv,instrument=req.nylon?2:0};
            Preview.Start(req.bass,setup);
            int resolved=Voicing.Resolve(req.fv,StyleFile.Get(Backing.CompFiles[req.comp]));
            var a=new Arrangement(theme,Style.Swing,(Style)req.bass,setup);
            double? walkSwing=req.walking && !req.save ? a.Walk(WalkPath(req.profile),req.variation) : null;
            a.BassTouch();
            if(req.concert && !req.save)a.ConcertEnding();
            var events=a.sounds.Where(s=>s.voice!=Voice.Click)
                .Select(s=>new{at=Math.Round(s.start/theme.beat-a.FirstBeat,6),s.guitarString,s.fret,s.finger,s.touchOffset,s.graceDelay,s.ornament,s.gridAt,s.scoreAt,s.scoreLength,s.earlyChord,s.pianoChord,length=s.length/theme.beat,writtenLength=(s.writtenLength>0?s.writtenLength:s.length)/theme.beat,s.pitch,s.gain,track=req.nylon && s.voice==Voice.Piano && s.track==2?4:s.track,s.rule,s.tail,s.drumSample,drumPart=Arrangement.DrumPart(s),voice=s.voice.ToString()}).ToArray();
            if(req.save){
                // Check every active file, including edits made on another tab.
                foreach(int i in Enumerable.Range(0,6)){
                    var v=new Voicing(i);
                    Arrangement.CheckChords(v);
                }
                foreach(int i in new[]{0,2}){
                    var test=new Backing{comp=i,drums=i};
                    new Arrangement(theme,Style.Swing,(Style)i,test);
                    var style=StyleFile.Get(Backing.CompFiles[i]);
                    Arrangement.CheckChords(new Voicing(Voicing.Auto,style));
                }
                if(req.profile!=null){
                    var dest=ProfilePath(req.profile);
                    var temp=dest+"."+Guid.NewGuid()+".tmp";
                    var files=changed.ToDictionary(x=>x.Key,x=>x.Value);
                    var json=System.Text.Json.JsonSerializer.Serialize(new {files,req.state});
                    File.WriteAllText(temp,json);
                    if(File.Exists(dest))File.Replace(temp,dest,dest+".bak");
                    else File.Move(temp,dest);
                }
                return Results.Json(new{saved=true});
            }
            return Results.Json(new{events,capo=a.GuitarCapo,pedal=a.KeyboardPedal.Spans.Where(x=>x.up>0).Select(x=>new{down=Math.Max(0,x.down),up=x.up}),req.walking,walkSwing,ghosts=a.WalkGhosts,wave=a.WalkWave,bars=a.BarLabels,changes=a.Changes,beat=theme.beat,resolved,reduced=Preview.Reduced,stats=Preview.Stats,picks=Preview.Picks,groups=Preview.Groups,
                patternStarts=Preview.PatternStarts.Select(d=>new{d.at,d.rule,d.part}).ToArray(),
                drumRules=Preview.DrumRules.Select(d=>new{d.at,d.rule,d.part}).ToArray()});
        }catch(Exception e){return Results.Json(new{error=e.Message});}
    }
});
await app.StartAsync();
url=app.Urls.Single();
Console.WriteLine("ninelives  "+url+"  |  Ctrl+C to stop");
if(args.Contains("--test")){
    Console.WriteLine(url);
    await app.WaitForShutdownAsync();
}else{
    var ui=new Thread(()=>Desktop.Run(url));
    ui.SetApartmentState(ApartmentState.STA);
    ui.Start();
    ui.Join();
    await app.StopAsync();
}

record WalkEdit(string revision,string[] disabled,bool save,int song=0,Dictionary<string,int> intensity=null,string profile=null);
record TakeNote(int pitch,double at,double length,float gain,double touchOffset=0);
record TakeRequest(TakeNote[] notes,int song=0,int reverb=16,double preroll=0,bool nylon=false,bool melody=false,double pickup=0,int bpm=0);
record Request(Dictionary<string,string> files,Dictionary<string,string> original,int bass,int comp,int drums,int fv,int variation,bool save,bool walking=false,int song=0,bool nylon=false,bool concert=false,int bpm=0,string profile=null,System.Text.Json.Nodes.JsonObject state=null);
public partial class Arrangement {
    int sourceRule;
    string Symbol(int bar,int beat)=>symbols[Array.IndexOf(chords,Chord(bar,beat))];
    public int[][] Changes=>form.Select(ids=>Enumerable.Range(0,4).Where(i=>i==0||ids[i]!=ids[i-1]).ToArray()).ToArray();
    public string[][] BarLabels=>Changes.Select((positions,bar)=>positions.Select(i=>Symbol(bar,i)).ToArray()).ToArray();
    public static void CheckChords(Voicing v){for(int i=0;i<chords.Length;i++)v.Next(i,chords[i]);}
}
static class Preview {
    public static bool Reduced;
    public static Dictionary<string,Dictionary<int,int>> Groups;
    public static List<(double at,int rule,string part)> DrumRules,PatternStarts;
    public static Dictionary<string,string> Files;
    public static Dictionary<string,Dictionary<int,double>> Stats;
    public static Dictionary<string,int> Picks;
    static Dictionary<List<StyleFile.Pattern>,string> tracks;
    public static void Start(int bass,Backing b){
        Reduced=false;
        DrumRules=new();
        PatternStarts=new();
        Stats=new();
        Groups=new();
        Picks=new();
        tracks=new(){
            [StyleFile.Get(Backing.CompFiles[b.comp]).chords]="chords",
        };
        if(bass!=(int)Style.Bossa)tracks[StyleFile.Get(Backing.BassFiles[bass]).bass]="bass";
        if(b.drums!=Backing.BossaDrumIndex){
            var kit=StyleFile.Get(Backing.DrumFiles[b.drums]);
            tracks[kit.drums]=kit.splitKit?"ride":"drums";
            tracks[kit.snare]="snare";
        }
    }
    public static void Record(List<StyleFile.Pattern> list,double total,StyleFile.Pattern picked){
        if(tracks==null || !tracks.TryGetValue(list,out var key)||Stats.ContainsKey(key))return;
        Picks[key]=picked.number;
        var groups=Groups[key]=list.ToDictionary(p=>p.number,StyleFile.BeatGroup);
        var totals=list.GroupBy(StyleFile.BeatGroup).ToDictionary(g=>g.Key,g=>g.Sum(p=>p.weight));
        Stats[key]=list.ToDictionary(p=>p.number,p=>groups[p.number]==0?0:p.weight/totals[groups[p.number]]);
    }
    public static void Validate(string name,string old,string value){
        if(name=="bossaDrums.json"){Arrangement.BossaKit.Parse(value);return;}
        if(name=="bossanova.json"){Arrangement.BossaRules.Parse(value);return;}
        if(name=="Performance.json")return; // Validated when constructing the arrangement.
        if(Voicing.Files.Take(6).Any(f=>f+".json"==name)){
            if(!Voicing.Parse(old).Keys.ToHashSet().SetEquals(Voicing.Parse(value).Keys))
                throw new Exception(name+" 排列参数不完整");
        }else{
            var style=new StyleFile(value);
            if(style.comments?.Length>500 || !Regex.IsMatch(style.name??"",@"^[\w.\-]{0,60}$"))
                throw new Exception(name+" 名称或注释无效");
            Voicing.Resolve(Voicing.Auto,style);
        }
    }
}
