using System.Text.Json;

// Studio only. One arc goes from a chord root up to (but excluding) the next root.
public sealed partial class Arrangement
{
    sealed class 演奏限制参数 {
        public bool 末尾和弦保持根音 {get;init;}
        public required int 最低音 {get;init;}
        public required int 最高音 {get;init;}
        public required bool 第二拍禁用降二级 {get;init;}
        public required int 最大跳进 {get;init;}
        public required int 衔接最大跳进 {get;init;}
        public required int 片段最大跨度 {get;init;}
        public required int 变化音解决上限 {get;init;}
    }
    sealed class 和声评分参数 {
        public required double 组合频数对数 {get;init;}

        public required int 衔接阈值 {get;init;}
        public required double 超过衔接阈值 {get;init;}
        public required double 第二拍三或五音 {get;init;}
        public required double 第三拍三或五音 {get;init;}
        public required double 第三拍七音 {get;init;}
        public required double 第三拍其他 {get;init;}
        public required double 第三拍音阶外附加 {get;init;}
        public required double 上行趋近 {get;init;}
        public required double 下行趋近 {get;init;}
    }
    sealed class 走向评分参数 {
        public required double 方向概率对数 {get;init;}
        public required double 全局平滑 {get;init;}
        public required double 音区平滑 {get;init;}
        public required int 中心音 {get;init;}
        public required int 中心半径 {get;init;}
        public required double 每半音超出 {get;init;}
        public required double[] 跳进得分 {get;init;}
        public required int 大跳起点 {get;init;}
        public required double 大跳后同向或再跳 {get;init;}
        public required double 原路返回 {get;init;}
        public required double 重复音级型 {get;init;}
        public double 结尾低根音加分 {get;init;} = 6;
        public double 八拍多余转折 {get;init;} = -1.55;
        public double 八拍跳回折返 {get;init;} = -5.5;
        public double 八拍重走 {get;init;} = -4.0;
        public double 八拍平滑连接 {get;init;} = 1.15;
        public double 同和弦顺向加分 {get;init;}
        public required double 重复小节 {get;init;}
    }
    sealed class 路径搜索参数 {
        public required int 候选数 {get;init;}
        public required double 变化幅度 {get;init;}
        public required int 种子基数 {get;init;}
        public required int 种子步长 {get;init;}
    }
    sealed class 发音参数 {
        public required double 大跳前时值 {get;init;}
        public required double 普通时值 {get;init;}
        public required float 根音锚点力度 {get;init;}
        public required float 其余强拍力度 {get;init;}
        public required float 弱拍力度 {get;init;}
    }
    sealed record HalfRule(int 编号,StyleFile.Step[] steps,double 权重);
    sealed class HalfSettings {

        public required float 基础力度 {get;init;}
        public required double 时值比例 {get;init;}
        public required HalfRule[] 音型 {get;init;}
    }
    sealed class Vocabulary {
        public required double Swing {get;init;}
        public required GhostSettings GhostNotes {get;init;}
        public required WaveSettings 整体波形 {get;init;}
        public required HalfSettings 两拍和弦 {get;init;}
        public Dictionary<string,int> intensity {get;init;}=new();
        public int Level(string key)=>intensity.GetValueOrDefault(key,100);
        public HashSet<string> 停用音型 {get;init;}=new();
        public required 演奏限制参数 演奏限制 {get;init;}
        public required 和声评分参数 和声评分 {get;init;}
        public required 走向评分参数 走向评分 {get;init;}
        public required 路径搜索参数 路径搜索 {get;init;}
        public required 发音参数 发音 {get;init;}
        public required Dictionary<string,int> patterns {get;init;}
        public required int[][] counts {get;init;}
    }
    sealed record Arc(int[] notes,int target,string shape,double prior,StyleFile.Pattern rule=null,StyleFile.Event[] rhythm=null);
    sealed record PathState(int[] line,int root,string last,double score,PathState parent=null,Arc arc=null,int at=0);
    static Vocabulary ParseWalk(string json)=>JsonSerializer.Deserialize<Vocabulary>(json,new JsonSerializerOptions{IncludeFields=true})
        ?? throw new Exception("walking.json 为空");

    static string RuleKey(StyleFile.Pattern p)=>$"半句 {p.number+1:00} "+string.Join(" ",p.hits.Select(h=>
        h.action+(h.length==1?"4":h.length==.5?"8":h.length==1.5?"4.":$"({h.length})")));
    static StyleFile TwoBeatStyle(Vocabulary model)
    {
        var h=model.两拍和弦;
        if(model.Swing is <.5 or >.75 || h.基础力度 is <0 or >1 || h.时值比例 is <=0 or >1)
            throw new Exception("两拍和弦的 Swing、基础力度或时值比例无效");
        var style=new StyleFile(model.Swing);
        var ids=new HashSet<int>();
        foreach(var r in h.音型){
            if(r.编号<1 || !ids.Add(r.编号) || r.权重<0 || !double.IsFinite(r.权重))
                throw new Exception($"两拍规则 {r.编号} 的编号重复或权重无效");
            if(r.steps==null || r.steps.Any(x=>!new[]{"B","C","S","A"}.Contains(x.action) ||
                !new[]{"4","4.","8"}.Contains(x.duration)))
                throw new Exception($"两拍规则 {r.编号} 的音符无效");
            var pattern=new StyleFile.Pattern();
            StyleFile.Track(pattern,"",r.steps);
            if(pattern==null || StyleFile.BeatGroup(pattern)!=2 || pattern.hits[0].action!="B" ||
                pattern.hits.SkipLast(1).Any(x=>x.action=="A"))
                throw new Exception($"两拍规则 {r.编号} 须从 B 起步，合计两拍，A 仅用于末音");
            pattern.number=r.编号-1;
            pattern.weight=r.权重;
            style.bass.Add(pattern);
        }
        if(!style.bass.Any(p=>p.weight>0))throw new Exception("请保留至少一条正权重的两拍规则");
        return style;
    }
    public static IEnumerable<string> TwoBeatKeys(string json)=>
        TwoBeatStyle(ParseWalk(json)).bass.Select(RuleKey);

    static List<Arc> TwoBeatArcs(int at,int id,int next,StyleFile swing,int[] range,Vocabulary model)
    {
        var limits=model.演奏限制;
        var result=new List<Arc>();
        int root=chords[id][0];
        var picker=new BassPicker(swing,0);
        // Use the original warp and hit volumes. Isolate the singleton draw from preview stats.
        var single=new StyleFile(swing.swing);
        foreach(var rule in swing.bass.Where(p=>p.weight>0)){
            string key=RuleKey(rule);
            if(model.停用音型.Contains(key))continue;
            single.bass.Clear();
            single.bass.Add(rule);
            var events=single.Sequence(single.bass,new Random(0),2,at).ToArray();
            if(events.Length==0 || events[0].at!=at || events[0].hit.action!="B")continue;
            var notes=new int[events.Length];
            void Extend(int i){
                if(i==events.Length){
                    if(notes.Max()-notes.Min()>limits.片段最大跨度)return;
                    foreach(int target in range.Where(t=>t%12==next%12)){
                        int gap=Math.Abs(target-notes[^1]);
                        if(gap==0 || gap>limits.衔接最大跳进)continue;
                        if(events[^1].hit.action=="A" && gap!=1)continue;
                        result.Add(new Arc((int[])notes.Clone(),target,key,0,rule,events));
                    }
                    return;
                }
                var e=events[i];
                int prev=notes[i-1];
                var raw=picker.StudioCandidates(new BassStep{rhythm=e,chordId=id,target=next},prev);
                foreach(int p in range){
                    int gap=Math.Abs(p-prev);
                    if(gap==0 || gap>limits.最大跳进 || !raw.Any(v=>(p-v)%12==0))continue;
                    if(limits.第二拍禁用降二级 && e.at%4>=1 && e.at%4<2 && (p-root+120)%12==1)continue;
                    notes[i]=p;
                    Extend(i+1);
                }
            }
            foreach(int start in range.Where(v=>v%12==root%12)){
                notes[0]=start;
                Extend(1);
            }
        }
        return result;
    }

    int LowestFinalRoot(Vocabulary m)
    {
        int floor=m.演奏限制.最低音;
        return floor+(Chord(BarCount-1,3)[0]%12-floor%12+12)%12;
    }

    int EndingBeat(Vocabulary model)
    {
        int end=4*BarCount;
        if(!model.演奏限制.末尾和弦保持根音)return end;
        var final=Chord(BarCount-1,3);
        while(end>0 && Chord((end-1)/4,(end-1)%4)==final)end--;
        return end;
    }

    (Dictionary<int,List<Arc>> choices, Func<int,PathState> run) PlanWalk(Vocabulary model,StyleFile swing)
    {
        var limits=model.演奏限制;
        var h=model.和声评分;
        var w=model.走向评分;
        var search=model.路径搜索;
        var tone=model.发音;
        if(limits.最低音<0 || limits.最高音>127 || limits.最低音>limits.最高音 ||
            limits.最大跳进<1 || limits.衔接最大跳进<1 || limits.片段最大跨度<1 ||
            limits.变化音解决上限<1 || search.候选数 is <1 or >512 ||
            w.跳进得分.Length<2 || w.全局平滑<=0 || w.音区平滑<=0 ||
            w.中心半径<0 || w.大跳起点<1 ||
            tone.大跳前时值 is <=0 or >1 || tone.普通时值 is <=0 or >1 ||
            new[]{tone.根音锚点力度,tone.其余强拍力度,tone.弱拍力度}.Any(g=>g is <0 or >1))
            throw new Exception("walking.json 的音域、跳进、平滑、搜索或发音参数超出范围");
        var walkRange=Enumerable.Range(limits.最低音,limits.最高音-limits.最低音+1).ToArray();
        var directions=new Dictionary<(int,int),int[]>();
        foreach(var row in model.counts){
            if(row.Length!=5 || row.Any(v=>v<0))throw new Exception("walking.json 的 counts 行格式错误");
            directions.Add((row[0],row[1]),row[2..]);
        }
        if(Enumerable.Range(0,7).Any(k=>!directions.ContainsKey((0,k))) ||
            model.patterns.Any(p=>p.Value<0 || !System.Text.RegularExpressions.Regex.IsMatch(p.Key,@"^[♭♯]?[1-7] [♭♯]?[1-7] ([♭♯]?[1-7]|X)$")))
            throw new Exception("walking.json 的全局方向统计不完整或音级型无效");

        double Direction(int from,int previous,int delta)
        {
            int z=from<=35?1:from<=40?2:from<=44?3:from<=47?4:5;
            int k=previous==0?0:(previous>0?0:3)+(Math.Abs(previous)<=2?1:Math.Abs(previous)<=4?2:3);
            int d=delta>0?0:1;
            var global=directions[(0,k)];
            double prior=(global[d]+w.全局平滑)/(global.Sum()+global.Length*w.全局平滑);
            if(!directions.TryGetValue((z,k),out var row))return prior;
            return (row[d]+w.音区平滑*prior)/(row.Sum()+w.音区平滑);
        }

        int NextBlock(int at)=>at+StyleFile.BeatBlock(Math.Min(4-at%4,PhraseEnd(at)-at));
        List<Arc> Arcs(int at)
        {
            int id=Array.IndexOf(chords,Chord(at/4,at%4));
            int end=NextBlock(at);
            int root=chords[id][0],next=end==4*BarCount?root:Chord(end/4,end%4)[0];
            var scale=bassHarmony[id].scale;
            var output=new List<Arc>();
            if(end-at==1){
                foreach(int p in walkRange.Where(v=>v%12==root%12))
                foreach(int q in walkRange.Where(v=>v%12==next%12 && Math.Abs(v-p)<=limits.衔接最大跳进))
                    output.Add(new Arc(new[]{p},q,"root",0));
                return output;
            }
            if(end-at==2)return TwoBeatArcs(at,id,next,swing,walkRange,model);
            var patterns=model.patterns;
            foreach(var (shape,freq) in patterns){
                if(freq==0 || model.停用音型.Contains("1 "+shape))continue;
                var tokens=shape.Split(' ');
                bool approach=tokens[^1]=="X";
                foreach(int target in walkRange.Where(v=>v%12==next%12))
                foreach(int start in walkRange.Where(v=>v%12==root%12)){
                    var notes=new int[end-at];
                    notes[0]=start;
                    void Extend(int i){
                        if(i==notes.Length){
                            int gap=Math.Abs(target-notes[^1]);
                            bool closing=end==4*BarCount;
                            if((closing?gap!=0:gap==0||gap>limits.衔接最大跳进)||notes.Max()-notes.Min()>limits.片段最大跨度)return;

                            double prior=h.组合频数对数*Math.Log(freq)+(gap>h.衔接阈值?h.超过衔接阈值:0);
                            {
                                int third=(notes[2]-root+120)%12;
                                prior+=bassHarmony[id].triad.Contains(third)?h.第三拍三或五音:third==Guide(id,7)?h.第三拍七音:h.第三拍其他;
                                if(!scale.Contains(third))prior+=h.第三拍音阶外附加;
                                if(bassHarmony[id].triad.Contains((notes[1]-root+120)%12))prior+=h.第二拍三或五音;
                            }
                            if(approach)prior+=target>notes[^1]?h.上行趋近:h.下行趋近;
                            output.Add(new Arc((int[])notes.Clone(),target,shape,prior));
                            return;
                        }
                        string token=tokens[i-1];
                        foreach(int p in walkRange){
                            int jump=Math.Abs(p-notes[i-1]);
                            if(jump==0||jump>limits.最大跳进)continue;
                            // Exclude b2 by sounding pitch on bar beat 2, including X approaches.
                            if(limits.第二拍禁用降二级 && (at+i)%4==1 && (p-root+120)%12==1)continue;
                            if(token=="X"){
                                if(Math.Abs(p-target)!=1)continue;
                            }else{
                                int pc=root+bassHarmony[id].degrees[token[^1]-'1']+(token[0]=='♭'?-1:token[0]=='♯'?1:0);
                                if((p-pc)%12!=0)continue;
                                // Outside-scale notes must resolve by step.
                                if(token.Length>1 && i==notes.Length-1 && Math.Abs(p-target)>limits.变化音解决上限)continue;
                            }
                            if(i>1 && tokens[i-2].Length>1 && jump>limits.变化音解决上限)continue;
                            notes[i]=p;
                            Extend(i+1);
                        }
                    }
                    Extend(1);
                }
            }
            // When beat 3 and the next root are a whole step apart, prefer
            // two half steps in the same direction. Only compare enabled arcs
            // with identical first three pitches and target octave. Ghosts are
            // added later and never count as a beat here.
            var bridges=output.Where(a=>Math.Abs(a.target-a.notes[2])==2
                    && 2*a.notes[3]==a.notes[2]+a.target)
                .Select(a=>(a.notes[0],a.notes[1],a.notes[2],a.target)).ToHashSet();
            output.RemoveAll(a=>2*a.notes[3]!=a.notes[2]+a.target
                && bridges.Contains((a.notes[0],a.notes[1],a.notes[2],a.target)));
            return output;
        }

        int ending=EndingBeat(model);
        var choices=new Dictionary<int,List<Arc>>();
        for(int i=0;i<ending;i=NextBlock(i))
            choices[i]=Arcs(i);
        if(ending>0 && ending<4*BarCount){
            int last=choices.Keys.Max();
            int low=LowestFinalRoot(model);
            choices[last]=choices[last].Select(a=>a.target==low
                ? a with {prior=a.prior+w.结尾低根音加分} : a).ToList();
        }
        double PairScore(int[] a,int[] b)
        {
            Span<int> d=stackalloc int[7];
            for(int i=0;i<3;i++){
                d[i]=a[i+1]-a[i];
                d[i+4]=b[i+1]-b[i];
            }
            d[3]=b[0]-a[3];
            int turns=0;
            for(int i=1;i<7;i++)if(d[i]*d[i-1]<0)turns++;
            double score=w.八拍多余转折*Math.Max(0,turns-2);
            if(Math.Abs(d[3])>=4 && d[2]*d[3]<0 && d[3]*d[4]<0)score+=w.八拍跳回折返;
            if(a[0]==b[0] && d[0]*d[4]>0 && d[1]*d[5]>0 &&
               Math.Abs(a[2]-b[2])<=2)score+=w.八拍重走;
            if(Math.Abs(d[3])<=2 && Math.Abs(d[2])<=3 && Math.Abs(d[4])<=3)
                score+=w.八拍平滑连接;
            return score;
        }
        PathState Run(int variation)
        {
            var wave=MakeWave(model,variation);
            var horizon=wave==null?null:FutureCosts(choices,wave,model.整体波形);
            var rng=new Random(search.种子基数+variation*search.种子步长);
            var draw=new Random(9001+variation*73);
            var beam=walkRange.Where(v=>v%12==Chord(0,0)[0]%12)
                .Select(v=>new PathState(Array.Empty<int>(),v,"",0)).ToList();
            foreach(var (at,arcs) in choices.OrderBy(x=>x.Key)){
                // Draw one rule per two-beat chord, independent of octave candidate counts.
                var eligible=arcs.Where(a=>a.rule!=null && beam.Any(b=>b.root==a.notes[0]))
                    .Select(a=>a.rule).Distinct().ToList();
                var chosen=eligible.Count==0?null:StyleFile.Pick(eligible,draw);
                // Reward continuity on both sides of the repeated chord's downbeat.
                bool fromSame=at>0 && at%4==0 && Chord(at/4-1,3)==Chord(at/4,0);
                bool toSame=at/4+1<BarCount && Chord(at/4,3)==Chord(at/4+1,0);
                var expanded=new List<PathState>();
                foreach(var path in beam)
                foreach(var arc in arcs){
                    if(arc.rule!=chosen || path.root!=arc.notes[0])continue;
                    double score=path.score+arc.prior;
                    if(fromSame && path.arc is {rule:null} prior && prior.notes.Length==4 &&
                       arc.rule==null && arc.notes.Length==4)
                        score+=PairScore(prior.notes,arc.notes);
                    if(wave!=null)score-=WaveCost(arc,at,wave,model.整体波形);
                    if(path.last==arc.shape)score+=w.重复音级型;
                    int prev=at==0?0:path.root-path.line[^1];
                    for(int j=0;j<arc.notes.Length;j++){
                        if(at+j==4*BarCount-1)break; // No phantom transition past the final tonic.
                        int p=arc.notes[j],to=j+1==arc.notes.Length?arc.target:arc.notes[j+1];
                        int delta=to-p,gap=Math.Abs(delta);
                        score+=w.方向概率对数*Math.Log(Direction(p,prev,delta));
                        score+=w.每半音超出*Math.Max(0,Math.Abs(p-w.中心音)-w.中心半径);
                        score+=w.跳进得分[Math.Min(gap,w.跳进得分.Length-1)];
                        if(Math.Abs(prev)>=w.大跳起点 && (gap>=w.大跳起点 || prev*delta>0))score+=w.大跳后同向或再跳;
                        bool seam=(j==0 && fromSame) ||
                            (j==arc.notes.Length-1 && toSame && (arc.rule==null || at%4==2));
                        if(seam && prev*delta>0 && Math.Abs(prev)<w.大跳起点 && gap<w.大跳起点)
                            score+=w.同和弦顺向加分;
                        if(prev==-delta)score+=w.原路返回;
                        prev=delta;
                    }
                    if(path.arc?.rule==null && arc.rule==null && path.arc!=null && path.arc.notes.AsSpan().SequenceEqual(arc.notes))score+=w.重复小节;
                    // Seeded variation ranks complete voicings, never individual random pitches.
                    score+=search.变化幅度*rng.NextDouble();
                    expanded.Add(new PathState([..path.line,..arc.notes],arc.target,arc.shape,score,path,arc,at));
                }
                // Future costs guide pruning only, so future bars are never double charged.
                // Keep distinct first-bar voicings until the continuation has been scored.
                bool pairAhead=toSame && at%4==0 && arcs.Any(a=>a.rule==null && a.notes.Length==4)
                    && choices.TryGetValue(at+4,out var next) && next.Any(a=>a.rule==null && a.notes.Length==4);
                beam=pairAhead ? expanded.OrderByDescending(x=>x.score)
                    .DistinctBy(x=>(x.line[^4],x.line[^3],x.line[^2],x.line[^1],x.root,x.last)).ToList()
                    : expanded.OrderByDescending(x=>x.score-(horizon==null?0:
                    model.整体波形.前瞻权重*horizon[at].GetValueOrDefault(x.root,1e6)))
                    .DistinctBy(x=>(x.root,x.line[^1],x.last)).Take(search.候选数).ToList();
                if(beam.Count==0)throw new Exception($"第 {at/4+1} 小节没有连贯的贝斯路径");
            }
            return beam[0];
        }
        return (choices,Run);
    }

    public static object InspectWalk(Chart source,string json)=>new Arrangement(source).InspectWalk(json);
    object InspectWalk(string json)
    {
        var model=ParseWalk(json);
        var swing=TwoBeatStyle(model);
        var (choices,run)=PlanWalk(model,swing);
        var labels=model.patterns.Keys.Select(k=>"1 "+k)
            .Concat(swing.bass.Select(RuleKey)).Distinct().ToArray();
        var uses=labels.ToDictionary(k=>k,k=>new List<(int varNo,int at,int[] notes)>());
        for(int v=0;v<100;v++){
            var path=run(v);
            while(path.parent!=null){
                int at=path.at;
                if(path.arc.shape!="root")uses[path.arc.rule==null?"1 "+path.last:path.last].Add((v,at,path.arc.notes));
                path=path.parent;
            }
        }
        var rows=labels.Select(key=>{
            bool half=key.StartsWith("半句 ");
            string shape=half?key:key[2..];
            var available=choices.Where(pair=>pair.Value.Any(a=>a.shape==shape)).Select(pair=>pair.Key).ToArray();
            var hits=uses[key];
            int at=hits.Count>0?hits[0].at:available.FirstOrDefault(-1);
            int[] notes=hits.Count>0?hits[0].notes:at<0?[]:choices[at].First(a=>a.shape==shape).notes;
            return new {key,intensity=model.Level(key),beats=half?2:4,disabled=model.停用音型.Contains(key),
                positions=available.Length,count=hits.Count,variants=hits.Select(h=>h.varNo).Distinct().Count(),
                example=at<0?"":(hits.Count>0?$"VAR {hits[0].varNo:00} · ":"")+$"第 {at/4+1} 小节第 {at%4+1} 拍 · {Symbol(at/4,at%4)}",
                notes};
        }).ToArray();
        return rows;
    }

    public double Walk(string modelPath,int variation)
    {
        var model=ParseWalk(File.ReadAllText(modelPath));
        var swing=TwoBeatStyle(model);
        var w=model.走向评分;
        var tone=model.发音;
        var result=PlanWalk(model,swing).run(variation);
        sounds.RemoveAll(s=>s.track==1);
        // The preceding arc already resolved to this exact octave. Sustain it once.
        int ending=EndingBeat(model);
        if(ending<4*BarCount){
            if(result.root%12!=Chord(ending/4,ending%4)[0]%12)throw new Exception("末尾根音校验失败");
            sounds.Add(new Sound{track=1,voice=Voice.Bass,pitch=result.root,
                start=(FirstBeat+ending)*theme.beat,length=(4*BarCount-ending)*theme.beat,gain=tone.根音锚点力度*StyleFile.Intensity(model.Level("ending"))});
        }
        for(var part=result;part.arc!=null;part=part.parent){
            var arc=part.arc;
            float level=StyleFile.Intensity(model.Level(arc.rule==null?"1 "+arc.shape:arc.shape));
            if(arc.notes[0]%12!=Chord(part.at/4,part.at%4)[0]%12)throw new Exception("根音校验失败");
            for(int i=0;i<arc.notes.Length;i++){
                int p=arc.notes[i];
                if(arc.rhythm!=null){
                    var e=arc.rhythm[i];
                    sounds.Add(new Sound{track=1,voice=Voice.Bass,pitch=p,rule=e.rule,
                        start=(FirstBeat+e.at)*theme.beat,length=(e.end-e.at)*model.两拍和弦.时值比例*theme.beat,gain=model.两拍和弦.基础力度*e.hit.volume*level});
                }else{
                    int next=i+1<arc.notes.Length?arc.notes[i+1]:arc.target;
                    bool leap=Math.Abs(next-p)>=w.大跳起点;
                    sounds.Add(new Sound{track=1,voice=Voice.Bass,pitch=p,start=(FirstBeat+part.at+i)*theme.beat,
                        length=theme.beat*(leap?tone.大跳前时值:tone.普通时值),gain=level*(i==0?tone.根音锚点力度:i==2?tone.其余强拍力度:tone.弱拍力度)});
                }
            }
        }
        WalkWave=MakeWave(model,variation);
        AddGhosts(model,variation);
        // Preserve piano/drum ordering at simultaneous attacks.
        var ordered=sounds.OrderBy(s=>s.start).ToArray();
        sounds.Clear();sounds.AddRange(ordered);
        return swing.swing;
    }
}
