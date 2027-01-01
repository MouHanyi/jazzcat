using System;
using System.IO;
using System.Collections.Generic;

public sealed class Voicing
{
    public const int Auto=7;
    public static readonly string[] Files={"default","Closed-High","Closed-Low","Open-Low","Shell","Quartal","Rootless","Auto"};
    public static int Resolve(int id,StyleFile style)
    {
        if(id!=Auto) return id;
        if(!string.IsNullOrEmpty(style.voicingName) && style.voicingName!="auto"){
            for(int i=0;i<6;i++)
                if(string.Equals(style.voicingName,Files[i],StringComparison.OrdinalIgnoreCase)) return i;
            throw new FormatException("找不到排列文件 "+style.voicingName);
        }
        return style.voicingType=="closed"?1:3;
    }
    readonly Dictionary<string,int> values=new Dictionary<string,int>();
    readonly int mode;
    readonly StyleFile style;
    readonly bool rootless,all,invert;
    readonly Dictionary<int,List<Option>> cache=new Dictionary<int,List<Option>>();
    int[] previous;
    int Get(string key,int fallback=0){int v;return values.TryGetValue(key,out v)?v:fallback;}
    public Voicing(int id,StyleFile style=null)
    {
        this.style=style;
        mode=id=Resolve(id,style);
        string file=Files[id==6?0:id];
#if STUDIO_PREVIEW
        string text=Preview.Files[file+".json"];
#else
        string text=File.ReadAllText(Path.Combine(StyleFile.Folder,"Voicings",file+".json"));
#endif
        var preset=StyleFile.Read<Preset>(text);
        intensity=StyleFile.Intensity(preset.intensity);
        foreach(var pair in Parse(preset))values.Add(pair.Key,pair.Value);
        rootless=id==6 || Get("rootless")==1;
        all=Get("voice-all")==1;
        invert=Get("invert-9th")==1;
    }
    [Serializable] public class Setting {public string key;public int value;}
    [Serializable] public class Preset {public int intensity;public int version;public Setting[] settings;}
    public readonly float intensity;
    public static Dictionary<string,int> Parse(string text)=>Parse(StyleFile.Read<Preset>(text));
    static Dictionary<string,int> Parse(Preset preset)
    {
        StyleFile.Intensity(preset.intensity);
        if(preset.version!=2 || preset.settings==null)throw new FormatException("钢琴排列格式无效");
        var result=new Dictionary<string,int>();
        foreach(var entry in preset.settings){
            string key=entry.key;
            int max=key.EndsWith("notes")?5:key.Contains("limit")?96:key.EndsWith("spread")?24:
                key=="invert-9th"||key=="voice-all"||key=="rootless"?1:127;
            if(entry.value<(key=="pref-motion"?-12:0) || entry.value>max)throw new FormatException(key+" 超出范围");
            result.Add(key,entry.value);
        }
        foreach(string hand in new[]{"LH","RH"})
            if(result[hand+"-min-notes"]>result[hand+"-max-notes"] || result[hand+"-lower-limit"]<24 ||
               result[hand+"-lower-limit"]>result[hand+"-upper-limit"])throw new FormatException(hand+" 音域或音数无效");
        if(result["LH-max-notes"]+result["RH-max-notes"]==0)throw new FormatException("至少一只手需要允许发音");
        return result;
    }
    sealed class Option
    {
        public int[] notes;
        public double cost;
    }

    // ninelives uses deterministic cost minimization, with a separate
    // candidate set for each hand and each chord in the active style.
    List<Option> Options(int id,int[] c)
    {
        List<Option> found;
        if(cache.TryGetValue(id,out found)) return found;
        int bass=c[0]%12,root=Arrangement.UpperRoot(id);
        int third=(bass+Arrangement.Guide(id,3))%12,seventh=(bass+Arrangement.Guide(id,7))%12;
        int fifth=(bass+Arrangement.Guide(id,5))%12;
        var pcs=new HashSet<int>{third,seventh};
        if(mode!=4){
            for(int i=1;i<c.Length;i++)pcs.Add(c[i]%12);
            pcs.Add(root);
            pcs.Add(fifth);
            if(rootless) pcs.Remove(root);
        }
        if(style!=null && style.pairedComp && Arrangement.PlainDiminished(id)){
            pcs.Clear();pcs.UnionWith(new[]{root,third,fifth,seventh});
        }else if(style!=null && style.pairedComp){
            pcs.Remove(root);
            if(Arrangement.BossaFlatNine(id))pcs.Remove((root+2)%12);
            if(mode!=4)pcs.Add(Arrangement.PianoColor(id));
        }
        int priority=Get("max-priority",6);
        double priorityScale=Get("priority-multiplier",6)*.025;
        int center=mode==1?62:mode==2?57:mode==4?63:59;
        bool open=style!=null?style.voicingType=="open":mode==3;
        var hands=new List<Option>[2];
        for(int hand=0;hand<2;hand++){
            bool lh=hand==0;
            string prefix=lh?"LH-":"RH-";
            int lo=Math.Max(Get(prefix+"lower-limit"),style==null?0:style.chordLow);
            int hi=Math.Min(Get(prefix+"upper-limit"),style==null?127:style.chordHigh);
            int spread=Get(prefix+"spread"),minimum=Get(prefix+"min-notes"),maximum=Get(prefix+"max-notes");
            int gap=Math.Max(1,Get(lh?"left-min-interval":"right-min-interval"));
            int color=Get(prefix+"color-priority");
            var notes=new int[maximum];
            var options=hands[hand]=new List<Option>();
            void Search(int start,int count,double cost){
                if(count>=minimum){
                    int[] copy=new int[count];
                    Array.Copy(notes,copy,count);
                    options.Add(new Option{notes=copy,cost=cost});
                }
                if(count==maximum) return;
                int limit=count==0?hi:Math.Min(hi,notes[0]+spread);
                for(int n=start;n<=limit;n++){
                    int pc=n%12;
                    if(!pcs.Contains(pc)) continue;
                    bool guide=pc==third || pc==seventh;
                    bool extension=!guide && pc!=root && pc!=fifth;
                    int rank=guide?priority:extension?color:Math.Max(0,priority-3);
                    double extra=Math.Abs(n-(center+(lh?-4:4)))*.18-rank*priorityScale;
                    notes[count]=n;
                    Search(n+gap,count+1,cost+extra);
                }
            }
            Search(lo,0,0);
            // Retain choices for each hand size, even if the best independent
            // candidates would all use the same number of voices.
            options.Sort((x,y)=>x.cost.CompareTo(y.cost));
            int[] kept=new int[maximum+1];
            options.RemoveAll(o=>++kept[o.notes.Length]>32);
        }
        var result=new List<Option>();
        int desired=Math.Max(Get("LH-min-notes")+Get("RH-min-notes"),all?pcs.Count:4);
        double repeat=Get("repeat-multiplier")*.35;
        double half=Get("half-step-reducer")*.3,full=Get("full-step-reducer")*.3;
        void Combine(){
            foreach(var l in hands[0]) foreach(var r in hands[1]){
                int left=l.notes.Length,count=left+r.notes.Length;
                if(count==0 || (left>0 && r.notes.Length>0 && l.notes[left-1]>=r.notes[0])) continue;
                int[] notes=new int[count];
                l.notes.CopyTo(notes,0);r.notes.CopyTo(notes,left);
                int mask=0,unique=0;
                double cost=l.cost+r.cost+Math.Abs(count-desired)*5;
                for(int i=0;i<count;i++){
                    int n=notes[i],bit=1<<(n%12);
                    if((mask&bit)!=0) cost+=repeat+2;
                    else unique++;
                    mask|=bit;
                    if(i==0) continue;
                    int gap=n-notes[i-1];
                    cost+=Math.Abs(gap-(open?6:3))*.85;
                    if(mode==5) cost+=Math.Abs(gap-5)*3;
                    if(gap==1) cost+=half;
                    if(gap==2) cost+=full;
                    if(invert) for(int j=0;j<i;j++) if(n-notes[j]==13) cost+=80;
                }
                if((mask&(1<<third))==0) cost+=32;
                if((mask&(1<<seventh))==0) cost+=32;
                if(all) cost+=100*(pcs.Count-unique);
                result.Add(new Option{notes=notes,cost=cost});
            }
        }
        Combine();
        if(result.Count==0){
            // A narrow style may prevent the requested minimum. Keep the
            // pitch limits and relax only the number of notes.
            for(int h=0;h<2;h++){
                string prefix=h==0?"LH-":"RH-";
                if(Get(prefix+"min-notes")==0) continue;
                hands[h].Add(new Option{notes=new int[0],cost=15});
                int lo=Math.Max(Get(prefix+"lower-limit"),style==null?0:style.chordLow);
                int hi=Math.Min(Get(prefix+"upper-limit"),style==null?127:style.chordHigh);
                if(Get(prefix+"min-notes")>1)
                    for(int n=lo;n<=hi;n++) if(pcs.Contains(n%12))
                        hands[h].Add(new Option{notes=new[]{n},cost=8+Math.Abs(n-center)*.2});
            }
            Combine();
#if STUDIO_PREVIEW
            Preview.Reduced=true;
#endif
        }
        if(result.Count==0) throw new InvalidDataException(Files[mode]+" 与 "+(style==null?"":style.name)+" 音域交集无法演奏和弦 "+id+"，请调整音域或排列");
        result.Sort((x,y)=>x.cost.CompareTo(y.cost));
        if(result.Count>256) result.RemoveRange(256,result.Count-256);
        return cache[id]=result;
    }
    public int[] Next(int id,int[] c,int ceiling=127)
    {
        double lowest=double.MaxValue;
        int[] best=null;
        int motion=Get("pref-motion"),range=Get("pref-motion-range");
        double same=Get("prev-voicing-multiplier")*.035;
        double half=Get("half-step-multiplier")*.035,full=Get("full-step-multiplier")*.035;
        foreach(var option in Options(id,c)){
            double score=option.cost;
            var notes=option.notes;
            // Prefer a complete voicing under the moving melody. If no full
            // voicing fits, minimize the number of keys that need folding.
            foreach(int pitch in notes)if(pitch>ceiling)score+=45+2*(pitch-ceiling);
            if(previous!=null){
                for(int i=0;i<notes.Length;i++){
                    int j=notes.Length==1?0:(int)Math.Round(i*(previous.Length-1.0)/(notes.Length-1));
                    int delta=notes[i]-previous[j],d=Math.Abs(delta);
                    score+=d*.85+Math.Max(0,Math.Abs(delta-motion)-range)*1.8;
                    if(d<=2) score-=d==0?same:d==1?half:full;
                }
            }
            if(score<lowest){lowest=score;best=notes;}
        }
        if(best[best.Length-1]>ceiling){
            // Keep the third and seventh when a full grip won't fit. Look
            // first inside the preset, then use the lower hand's bass range.
            int low=Math.Max(43,Math.Min(Get("LH-lower-limit"),Get("RH-lower-limit")));
            int third=(c[0]+Arrangement.Guide(id,3))%12;
            int seventh=(c[0]+Arrangement.Guide(id,7))%12;
            int upper=Math.Min(ceiling,style==null?127:style.chordHigh);
            int a=upper-(upper-third+12)%12,b=upper-(upper-seventh+12)%12;
            if(a!=b && Math.Min(a,b)>=low && (best.Length<3 || best[2]>ceiling))
                best=new[]{Math.Min(a,b),Math.Max(a,b)};
        }
        return previous=best;
    }
}
