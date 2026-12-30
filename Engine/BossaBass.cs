using System;
using System.Collections.Generic;
using System.IO;

public sealed partial class Arrangement
{
    [Serializable] public class BossaRules
    {
        [Serializable] public class Range { public int 最低音,最高音,回落阈值,最大跳进; }
        [Serializable] public class Weights {
            public int 根音,五音,三音,七音;
            public int Total=>根音+五音+三音+七音;
            public int Draw(Random rng){
                int n=rng.Next(Total);
                if(n<根音)return 1;
                if(n<根音+五音)return 5;
                return n<根音+五音+三音?3:7;
            }
        }
        [Serializable] public class Fill { public Weights 二拍后,四拍后; }
        [Serializable] public class Pattern {
            public int 编号,intensity;
            public double 权重;
            public StyleFile.Step[] steps;
        }
        [Serializable] public class Group {
            public Pattern[] 音型;
            [NonSerialized] public double total;
            public Pattern Pick(Random rng){
                double draw=rng.NextDouble()*total;
                foreach(var p in 音型)if((draw-=p.权重)<0)return p;
                throw new FormatException("Bossa Nova 权重错误");
            }
        }
        public Range 演奏限制;
        public Fill 反拍;
        public Group 四拍和弦,两拍和弦,一拍和弦;
        public float 基础力度;
        public double 时值比例,换根趋近概率,下行趋近概率;
        public Group For(int beats)=>beats==4?四拍和弦:beats==2?两拍和弦:一拍和弦;
        public static BossaRules Parse(string json){
            var d=StyleFile.Read<BossaRules>(json);
            var r=d.演奏限制;
            if(r==null || r.最低音<0 || r.最高音>127 || r.最高音-r.最低音<11 ||
               r.回落阈值<r.最低音 || r.回落阈值>r.最高音 || r.最大跳进<1 || r.最大跳进>7 ||
               d.基础力度<=0 || d.基础力度>1 || d.时值比例<=0 || d.时值比例>1 ||
               d.换根趋近概率<0 || d.换根趋近概率>1 || d.下行趋近概率<0 || d.下行趋近概率>1)
                throw new FormatException("检查 Bossa 音域、力度、时值比例及趋近概率");
            var b=d.反拍;
            foreach(var w in new[]{b?.二拍后,b?.四拍后})
                if(w==null || w.Total<=0 || w.根音<0 || w.五音<0 || w.三音<0 || w.七音<0)
                    throw new FormatException("每组落音权重须非负且不能全为零");
            int number=0;
            foreach(int beats in new[]{4,2,1}){
                var g=d.For(beats);
                if(g?.音型==null)throw new FormatException("缺少 Bossa 音型");
                foreach(var p in g.音型){
                    if(p.编号!=++number || p.权重<0 || p.intensity<0 || p.intensity>150 || p.steps==null)
                        throw new FormatException("检查 Bossa 编号、权重及力度");
                    double t=0;
                    foreach(var s in p.steps){
                        double end=t+StyleFile.Duration(s.duration);
                        bool fill=t==1.5 || t==3.5;
                        double boundary=t<2?Math.Min(beats,2):4;
                        if(s.velocity<1 || s.velocity>127 || t>=beats ||
                           s.action!=(fill?"F":t==0?"B":"P") ||
                           (end!=boundary && (fill || beats==1 || end!=boundary-.5)))
                            throw new FormatException("Bossa #"+number+" 仅允许首拍 B、第三拍 P、2& 和 4& 补音 F");
                        t=end;
                    }
                    if(t!=beats)throw new FormatException("Bossa #"+number+" 应为 "+beats+" 拍");
                    if(beats==4 && p.权重>0 && p.steps.Length!=4)
                        throw new FormatException("四拍贝斯必须包含 1、2&、3、4&，请使用 B4. F8 P4. F8");
                    g.total+=p.权重;
                }
                if(g.total<=0)throw new FormatException(beats+" 拍权重不能全为零");
            }
            return d;
        }
    }

    struct BossaNote {
        public int fallback,pc,rule;
        public bool approach,bridge;
        public float gain;
        public double at,length;
    }

    void PlayBossa(int first)
    {
#if STUDIO_PREVIEW
        var d=BossaRules.Parse(Preview.Files["bossanova.json"]);
        var stats=Preview.Stats["bass"]=new Dictionary<int,double>();
        var groups=Preview.Groups["bass"]=new Dictionary<int,int>();
        foreach(int beats in new[]{4,2,1})
            foreach(var p in d.For(beats).音型){
                stats[p.编号-1]=p.权重/d.For(beats).total;
                groups[p.编号-1]=beats;
            }
#else
        var d=BossaRules.Parse(File.ReadAllText(Path.Combine(StyleFile.Folder,"Bass","bossanova.json")));
#endif
        var rhythm=new Random(13291+backing.variation*73);
        var rng=new Random(17837+backing.variation*109);
        var notes=new List<BossaNote>();
        for(int start=0;start<BeatCount;){
            int end=PhraseEnd(start);
            var chord=Chord(start/4,start%4);
            int id=Array.IndexOf(chords,chord),root=chord[0]%12;
            int next=end<BeatCount?Chord(end/4,end%4)[0]%12:root;
            while(start<end){
                // Keep beat 1 anchored when a sustained harmony starts on beat 3.
                int beats=StyleFile.BeatBlock(Math.Min(end-start,4-start%4));
                var p=d.For(beats).Pick(rhythm);
                double at=start;
                foreach(var step in p.steps){
                    double len=StyleFile.Duration(step.duration);
                    int degree=1;
                    bool x=false;
                    if(step.action=="P") degree=5;
                    if(step.action=="F"){
                        degree=beats==4 ? (at%4<2?1:5) : (at%4<2?d.反拍.二拍后:d.反拍.四拍后).Draw(rng);
                        x=beats==2 && at+len==end && root!=next && rng.NextDouble()<d.换根趋近概率;
                    }
                    int pc=(root+Guide(id,degree))%12;
                    int fallback=beats==4?pc:root;
                    if(x){
                        int delta=rng.NextDouble()<d.下行趋近概率?1:-1;
                        pc=(next+delta+12)%12;
                        if(pc==root)pc=(next-delta+12)%12;
                    }
                    notes.Add(new BossaNote{at=at,length=len*d.时值比例,fallback=fallback,pc=pc,approach=x,
                        bridge=beats==4 && at%4==3.5,rule=p.编号,gain=d.基础力度*p.intensity/100f*step.velocity/127f});
                    at+=len;
                }
                start+=beats;
            }
        }
#if STUDIO_PREVIEW
        Preview.Picks["bass"]=notes[0].rule-1;
#endif
        var pitches=BossaOctaves(notes,d.演奏限制);
        // Work in sounding MIDI pitches after octave placement. Keep the
        // fifth unless two steps in the same direction can span the gap.
        for(int i=1;i+1<notes.Count;i++){
            if(!notes[i].bridge)continue;
            int fifth=pitches[i-1],target=pitches[i+1];
            int gap=Math.Abs(target-fifth);
            if(gap>=2 && gap<=4)
                pitches[i]=target-Math.Sign(target-fifth)*(gap==4?2:1);
        }
        for(int i=0;i<notes.Count;i++){
            var n=notes[i];
#if STUDIO_PREVIEW
            sourceRule=n.rule;
#endif
            Add(Voice.Bass,first+n.at,pitches[i],n.length,n.gain,1,n.at%2!=0);
        }
    }

    // Optimize octaves over the entire line. Four-beat bars keep the fifth
    // even when an approach cannot fit the register and leap constraints.
    static int[] BossaOctaves(List<BossaNote> notes,BossaRules.Range range)
    {
        int lo=range.最低音,hi=range.最高音,leap=range.最大跳进;
        var parent=new int[notes.Count,hi+1];
        var prev=new double[hi+1];
        var cost=new double[hi+1];
        for(int i=0;i<notes.Count;i++){
            var n=notes[i];
            for(int p=lo;p<=hi;p++){
                cost[p]=double.PositiveInfinity;
                if(p%12!=n.pc && p%12!=n.fallback)continue;
                double local=Math.Max(0,p-range.回落阈值)*2+(p-lo)*.08;
                if(p%12!=n.pc)local+=100000;
                if(i==0){cost[p]=local;continue;}
                var last=notes[i-1];
                for(int q=Math.Max(lo,p-leap);q<=Math.Min(hi,p+leap);q++){
                    int distance=Math.Abs(p-q);
                    if(last.approach && q%12==last.pc && distance!=1)continue;
                    double value=prev[q]+local+distance;
                    if(value<cost[p]){cost[p]=value;parent[i,p]=q;}
                }
            }
            var temp=cost;cost=prev;prev=temp;
        }
        int best=lo;
        for(int p=lo+1;p<=hi;p++)if(prev[p]<prev[best])best=p;
        if(double.IsInfinity(prev[best]))throw new FormatException("Bossa 音域或最大跳进过窄，无法连接根音");
        var result=new int[notes.Count];
        for(int i=notes.Count-1;i>=0;i--){result[i]=best;best=parent[i,best];}
        return result;
    }
}
