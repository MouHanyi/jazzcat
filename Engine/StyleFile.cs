using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text.RegularExpressions;

// ninelives accompaniment schema and event compiler.
public sealed class StyleFile
{
    public struct Hit
    {
        public string part, action,direction;
        public double at, length;
        public float volume;
    }
    public sealed class Pattern
    {
#if STUDIO_PREVIEW
        public int number;
#endif
        public readonly List<Hit> hits=new List<Hit>();
        public double beats,weight=1,push;
        public bool paired;
        public int rideMask;
    }
    public readonly List<Pattern> bass=new List<Pattern>(), drums=new List<Pattern>(), snare=new List<Pattern>(), chords=new List<Pattern>();
    public readonly double swing,compSwing,drumSwing,rideContinuity,kickChance;
    public readonly bool splitKit,pairedComp,brushMode;
    public readonly double subChance,touchMs,touchPercent;
    public readonly int pianoExpression,pianoSpace;
    public readonly float hatGain,kickGain;
    public readonly int fill4,fill8;
    public readonly float fillGain,snareGhostGain;
    public readonly int snareGhostChance;
    public readonly string[] shortFills,longFills;
    public readonly string[] oneBeatResponses,twoBeatResponses;
    public readonly float responseGain;
    public readonly int bassLow=31,bassHigh=48,bassBase=40,chordLow=36,chordHigh=84;
    public readonly string name="",comments="",voicingType="open",voicingName="";
    public static int Pitch(string value)
    {
        var m=Regex.Match(value,@"^([a-g])([#b]?)(\+*|-*)$");
        if(!m.Success) throw new FormatException("音高格式无效 "+value+"，例如 g--、d-、c、f#+");
        int n=60+new[]{9,11,0,2,4,5,7}[value[0]-'a'];
        string accidental=m.Groups[2].Value,oct=m.Groups[3].Value;
        n+=(accidental=="#"?1:accidental=="b"?-1:0)+oct.Length*(oct.StartsWith("-")?-12:12);
        if(n<0 || n>127) throw new FormatException("音高超出 MIDI 范围 "+value);
        return n;
    }
    public int BassRegister(int pitch,int reference,string direction)
    {
        int best=-1,cost=int.MaxValue;
        for(int n=bassLow;n<=bassHigh;n++){
            if((n-pitch)%12!=0) continue;
            int d=Math.Abs(n-reference);
            if((direction=="U" && n<=reference)||(direction=="D" && n>=reference)) d+=128;
            if(d<cost){best=n;cost=d;}
        }
        if(best<0) throw new FormatException(name+" 贝斯音域不含所需音级，请拓宽音域");
        return best;
    }
    static readonly Dictionary<string,StyleFile> cache=new Dictionary<string,StyleFile>();
    public static void Reset(){cache.Clear();}
#if !STUDIO_PREVIEW
    public static string Folder {get{return Path.Combine(UnityEngine.Application.streamingAssetsPath,"Accompaniment");}}
#endif
    public static StyleFile Get(string name)
    {
        StyleFile result;
        if(!cache.TryGetValue(name,out result)){
#if STUDIO_PREVIEW
            result=new StyleFile(Preview.Files[name+".json"]);
#else
            result=new StyleFile(File.ReadAllText(Path.Combine(Folder,"Styles",name+".json")));
#endif
            cache.Add(name,result);
        }
        return result;
    }
    public static T Read<T>(string json) where T:class
    {
#if STUDIO_PREVIEW
        var value=System.Text.Json.JsonSerializer.Deserialize<T>(json,options);
#else
        var value=UnityEngine.JsonUtility.FromJson<T>(json);
#endif
        return value??throw new FormatException("规则 JSON 为空");
    }
#if STUDIO_PREVIEW
    static readonly System.Text.Json.JsonSerializerOptions options=new System.Text.Json.JsonSerializerOptions{IncludeFields=true};
    public StyleFile(double ratio){swing=compSwing=ratio;}
#endif
    [Serializable] public class Step {public string action,duration,direction;public int velocity;}
    [Serializable] public class Lane {public int intensity;public string part;public Step[] steps;}
    [Serializable] public class Rule {public int intensity;public double weight;public string push;public Lane[] tracks;}
    [Serializable] public class DrumRule {public int intensity; public double weight; public Step[] steps;}
    [Serializable] public class Definition {
        public bool splitKit,pianoOnly;
        public double subChance,touchMs,touchPercent;
        public int pianoExpression,pianoSpace;
        public int hatIntensity,kickIntensity;
        public int fill4,fill8,fillIntensity;
        public int snareGhostChance,snareGhostIntensity;
        public string[] shortFills,longFills;
        public string[] oneBeatResponses,twoBeatResponses;
        public int responseIntensity;
        public double kickChance;
        public DrumRule[] ride,snare;
        public int version;
        public string top,name,comments,bassLow,bassHigh,bassBase,chordLow,chordHigh,voicingType,voicingName;
        public double swing,compSwing,drumSwing,rideContinuity;
        public Rule[] bass,piano,drums;
        public Arrangement.BossaKit.Pair[] pairs;
    }
    static readonly Regex time=new Regex(@"^(?:1|2|4|8|16|32|64|120|480)(?:/3)?\.?(?:\+(?:1|2|4|8|16|32|64|120|480)(?:/3)?\.?)*$");
    static double Num(string s){return double.Parse(s,CultureInfo.InvariantCulture);}
    public static double Duration(string token)
    {
        if(!time.IsMatch(token)) throw new FormatException("无效时值 "+token);
        double sum=0;
        foreach(string item in token.Split('+')){
            var parts=item.TrimEnd('.').Split('/');
            double value=4/Num(parts[0]);
            if(parts.Length>1) value*= (Num(parts[1])-1)/Num(parts[1]);
            if(item.EndsWith(".")) value*=1.5;
            sum+=value;
        }
        if(sum<=0 || double.IsInfinity(sum)) throw new FormatException(token);
        return sum;
    }
    public static float Intensity(int percent)
    {
        if(percent<0 || percent>150)throw new FormatException("力度需要在 0–150% 之间");
        return percent/100f;
    }
    public static void Track(Pattern pattern,string part,Step[] steps,float intensity=1)
    {
        if(steps==null || steps.Length==0)throw new FormatException("空声部 "+part);
        double pos=0;
        foreach(var step in steps){
            if(!Regex.IsMatch(step.action??"",string.IsNullOrEmpty(part)?@"^([BCAS=XR]|X[b#]?[1-9]\d?)$":"^[XR]$") ||
                step.velocity<0 || step.velocity>127 || !Regex.IsMatch(step.direction??"","^[UD]?$"))
                throw new FormatException("无效音符或力度 "+part+" "+step.action);
            double length=Duration(step.duration);
            if(step.action!="R")
                pattern.hits.Add(new Hit{part=part,action=step.action,direction=step.direction??"",
                    at=pos,length=length,volume=step.velocity/127f*intensity});
            pos+=length;
        }
        pattern.beats=Math.Max(pattern.beats,pos);
    }
    void CompilePart(DrumRule[] rules,List<Pattern> target,string part)
    {
        if(rules==null || rules.Length==0)throw new FormatException("缺少 "+part+" 规则");
        Compile(Array.ConvertAll(rules,r=>new Rule{weight=r.weight,intensity=r.intensity,
            tracks=new[]{new Lane{part=part,intensity=100,steps=r.steps}}}),target);
        foreach(int size in new[]{1,2,4})
            if(!target.Exists(p=>BeatGroup(p)==size))throw new FormatException(part+" 缺少 "+size+" 拍规则");
    }
    void Compile(Rule[] rules,List<Pattern> target)
    {
        if(rules==null)throw new FormatException(name+" 缺少规则列表");
        for(int i=0;i<rules.Length;i++){
            var rule=rules[i];
            var p=new Pattern{weight=rule.weight,push=string.IsNullOrEmpty(rule.push)?0:Duration(rule.push)};
            if(!(p.weight>=0 && p.weight<=10000 && p.push<=1) || rule.tracks==null || rule.tracks.Length==0)
                throw new FormatException(name+" 规则 "+(i+1)+" 权重、提前量或声部无效");
#if STUDIO_PREVIEW
            p.number=i;
#endif
            foreach(var lane in rule.tracks){
                if((target==drums || target==snare)==string.IsNullOrEmpty(lane.part))throw new FormatException(name+" 鼓件名称无效");
                Track(p,lane.part,lane.steps,Intensity(rule.intensity)*(target==drums?Intensity(lane.intensity):1f));
            }
            if(target==drums && BeatGroup(p)==4)
                foreach(var h in p.hits)
                    if(h.part=="Ride_Cymbal_1" && Math.Abs(h.at%1-.5)<.00001)
                        p.rideMask|=1<<(int)h.at;
            if(p.weight>0)target.Add(p);
        }
    }
    public StyleFile(string text)
    {
        var d=Read<Definition>(text);
        if(d.version!=2)throw new FormatException("风格版本不支持");
        name=d.name;comments=d.comments;
        swing=d.pianoOnly?.5:d.swing;compSwing=d.compSwing;
        drumSwing=d.drumSwing==0?compSwing:d.drumSwing;
        rideContinuity=d.rideContinuity;
        if(!(drumSwing>=.5 && drumSwing<=.75 && rideContinuity>=0 && rideContinuity<=1))
            throw new FormatException(name+" 鼓 Swing 范围 0.5–0.75，Ride 延续概率范围 0–1");
        if(!(swing>=.5 && swing<=.75 && compSwing>=.5 && compSwing<=.75)) throw new FormatException(name+" Swing 须在 0.5–0.75 之间");
        if(!d.pianoOnly){bassLow=Pitch(d.bassLow);bassHigh=Pitch(d.bassHigh);bassBase=Pitch(d.bassBase);}
        chordLow=Pitch(d.chordLow);chordHigh=Pitch(d.chordHigh);
        voicingName=d.voicingName;voicingType=d.voicingType;
        pairedComp=d.pianoOnly && d.pairs!=null && d.pairs.Length>0;
        touchMs=d.touchMs;
        pianoExpression=d.pianoExpression;
        pianoSpace=d.pianoSpace;
        if(!(touchMs>=0 && touchMs<=20 && pianoExpression>=0 && pianoExpression<=100 && pianoSpace>=0 && pianoSpace<=100))
            throw new FormatException("触键时间 0–20 ms，钢琴表情与留白 0–100%");
        if(pairedComp){
            subChance=d.subChance;touchPercent=d.touchPercent;
            if(!(subChance>=0 && subChance<=100 && touchPercent>=0 && touchPercent<=20))
                throw new FormatException("代理概率 0–100%，力度偏差 0–20%");
            for(int i=0;i<d.pairs.Length;i++){
                var pair=d.pairs[i];
                if(pair==null || !(pair.weight>=0 && pair.weight<=10000))
                    throw new FormatException("两小节和弦权重无效");
                var p=new Pattern{weight=pair.weight,beats=8,paired=true};
#if STUDIO_PREVIEW
                p.number=i;
#endif
                float gain=Intensity(pair.intensity);
                for(int half=0;half<2;half++){
                    string cells=half==0?pair.first:pair.second;
                    int last=-1;
                    if(string.IsNullOrEmpty(cells))throw new FormatException("每小节至少需要一个和弦起音");
                    foreach(char cell in cells){
                        int n=cell-'1';
                        if(n<=last || n>7)throw new FormatException("和弦格号应为递增的 1–8");
                        last=n;
                        p.hits.Add(new Hit{action="X",at=4*half+n*.5,length=.5,volume=gain*(n%2==0?.71f:.62f)});
                    }
                }
                if(p.weight>0)chords.Add(p);
            }
            if(chords.Count==0)throw new FormatException("至少启用一组两小节和弦");
        }else Compile(d.piano,chords);
        splitKit=d.splitKit;
        if(!d.pianoOnly)Compile(d.bass,bass);
        if(splitKit){
            if(!string.IsNullOrEmpty(d.top) && d.top!="Ride" && d.top!="Brush")
                throw new FormatException("请选择 Ride 或 Brush");
            brushMode=d.top=="Brush";
            CompilePart(d.ride,drums,"Ride_Cymbal_1");
            CompilePart(d.snare,snare,"Acoustic_Snare");
            hatGain=Intensity(d.hatIntensity);
            kickGain=Intensity(d.kickIntensity);
            kickChance=d.kickChance;
            fill4=d.fill4; fill8=d.fill8; fillGain=Intensity(d.fillIntensity);
            snareGhostGain=Intensity(d.snareGhostIntensity);
            snareGhostChance=d.snareGhostChance;
            if(snareGhostChance<0 || snareGhostChance>100)
                throw new FormatException("军鼓鬼音概率范围 0–100%");
            shortFills=d.shortFills; longFills=d.longFills;
            responseGain=Intensity(d.responseIntensity);
            oneBeatResponses=d.oneBeatResponses; twoBeatResponses=d.twoBeatResponses;
            if(responseGain>0){
                CheckResponses(oneBeatResponses,3);
                CheckResponses(twoBeatResponses,6);
            }
            if(fill4<0 || fill4>100 || fill8<0 || fill8>100)
                throw new FormatException("过门概率范围 0–100%");
            if(fill4>0)CheckFills(shortFills,3);
            if(fill8>0)CheckFills(longFills,6);
            if(!(kickChance>=0 && kickChance<=1))throw new FormatException("底鼓概率范围 0–1");
        }else if(!d.pianoOnly)Compile(d.drums,drums);
        if(bassLow>bassHigh || chordLow>chordHigh) throw new FormatException(name+" 音域下限不能高于上限");
        if(!d.pianoOnly && bassHigh-bassLow<11) throw new FormatException(name+" 贝斯音域需容纳十二个音级");
        if(voicingType!="open" && voicingType!="closed") throw new FormatException("排列类型须为 open 或 closed");
    }
    // Swing is aligned to the song clock, even when a short pattern
    // leaves the next one starting between beats.
    static double Warp(double b,HashSet<int> swungBeats,double swing)
    {
        double beat=Math.Floor(b), fraction=b-beat;
        if(!swungBeats.Contains((int)beat)) return b;
        return beat+(fraction<=.5?fraction*2*swing:swing+(fraction-.5)*2*(1-swing));
    }
    public struct Event
    {
        public bool lastInPhrase;
#if STUDIO_PREVIEW
        public int rule;
#endif
        public Hit hit;
        public double at,end,push;
    }
    // One weighted draw per block. Never substitute shorter patterns.
    public static int BeatBlock(double beats)
    {
        if(beats>=4-.00001) return 4;
        if(beats>=2-.00001) return 2;
        if(beats>=1-.00001) return 1;
        return 0;
    }
    public static int BeatGroup(Pattern p)
    {
        if(p.paired)return 8;
        int block=BeatBlock(p.beats);
        return Math.Abs(p.beats-block)<.00001?block:0;
    }
    // Per performance, never stored on the cached style. A short block breaks the chain.
    public sealed class DrumHistory
    {
        internal int next=-1,mask;
    }
    public IEnumerable<Event> Sequence(List<Pattern> patterns,Random rng,double duration,int start,DrumHistory history=null)
    {
        // Only swing beats containing a straight eighth offbeat. Move smaller
        // subdivisions with it to keep attacks ordered. Leave triplets intact.
        var events=new List<Event>();
        var swung=new HashSet<int>();
        double cursor=0;
        while(cursor<duration-.00001){
            int block=pairedComp && patterns==chords?8:BeatBlock(duration-cursor);
            if(block==0) throw new FormatException("和弦时长须为整数拍");
            var candidates=patterns.FindAll(p=>BeatGroup(p)==block);
            if(candidates.Count==0){
                string part=patterns==bass?"贝斯":patterns==drums?"鼓组":"和弦";
                throw new FormatException(part+"缺少 "+block+" 拍规则，请为该时长至少保留一条正权重规则");
            }
            int offset=start+(int)cursor;
            bool fullBar=patterns==drums && history!=null && block==4 && offset%4==0;
            if(fullBar && history.next==offset && rideContinuity>0 && rng.NextDouble()<rideContinuity){
                // Keep the ride figure only. Snare/kit alternatives retain relative weights.
                var matching=candidates.FindAll(p=>p.rideMask==history.mask);
                if(matching.Count>0)candidates=matching;
            }
            var pattern=Pick(candidates,rng,patterns);
            if(fullBar){history.next=offset+4;history.mask=pattern.rideMask;}
#if STUDIO_PREVIEW
            if(patterns==chords || patterns==bass)
                Preview.PatternStarts.Add((Math.Max(0,start+cursor-pattern.push),pattern.number+1,patterns==bass?"bass":"chords"));
            if(patterns==drums || patterns==snare)
                Preview.DrumRules.Add((start+cursor,pattern.number+1,patterns==snare?"snare":splitKit?"ride":"drums"));
#endif
            foreach(var h in pattern.hits){
                double at=cursor+h.at, end=at+h.length;
                if(at>=duration-.00001) continue;
                if(Math.Abs(at%1-.5)<.000001) swung.Add((int)at);
                if(Math.Abs(end%1-.5)<.000001) swung.Add((int)end);
                var item=new Event{hit=h,at=at,end=end,push=pattern.push,
                    lastInPhrase=cursor+block>=duration-.00001};
#if STUDIO_PREVIEW
                item.rule=pattern.number+1;
#endif
                events.Add(item);
            }
            cursor+=block;
        }
        double ratio=patterns==bass?swing:patterns==chords?compSwing:drumSwing;
        foreach(var e in events){
            var item=e;
            item.at=start+Warp(e.at,swung,ratio);
            item.end=start+Math.Min(duration,Warp(e.end,swung,ratio));
            yield return item;
        }
    }
    static void CheckResponses(string[] patterns,int size)
    {
        if(patterns==null || patterns.Length==0 || Array.Exists(patterns,s=>
            s==null || s.Length!=size || !Regex.IsMatch(s,"^[gsShml-]+$") ||
            !Regex.IsMatch(s,"[sS]") || s.Contains("---")))
            throw new FormatException("短和弦呼应需要 "+size+" 格，每拍有击打，整句含军鼓 s 或 S");
    }
    static void CheckFills(string[] patterns,int size)
    {
        if(patterns==null || patterns.Length==0 || Array.Exists(patterns,s=>
            s==null || s.Length!=size || !Regex.IsMatch(s,"^[gsShml-]+$") || s.Trim('-').Length==0))
            throw new FormatException("过门需要 "+size+" 格三连音，使用 g s S h m l 或 -");
    }
    public static Pattern Pick(List<Pattern> patterns,Random rng,List<Pattern> source=null)
    {
        double total=0;
        foreach(var p in patterns) total+=p.weight;
        if(total<=0) throw new FormatException("该声部至少需要一条正权重规则");
        double value=rng.NextDouble()*total;
        var picked=patterns[patterns.Count-1];
        foreach(var p in patterns){
            value-=p.weight;
            if(value<0){picked=p;break;}
        }
#if STUDIO_PREVIEW
        Preview.Record(source??patterns,total,picked);
#endif
        return picked;
    }
}
