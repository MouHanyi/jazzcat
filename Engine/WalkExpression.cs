public sealed partial class Arrangement
{
    sealed record GhostSettings(bool 启用,double 每小节尝试概率,double[] 拍位权重,double[] 力度范围,
        double[] 时长毫秒,double 半音趋近权重倍率,bool 允许连续小节);
    sealed record Template(string 名称,string 来源,double[] 偏移);
    sealed record WaveSettings(bool 启用,int 规划小节数,double 轮廓强度,double 每半音偏离扣分,double 前瞻权重,Template[] 参考线);
    public sealed record WavePlan(int bars,double[] targets,string[] labels);
    public sealed record MutedHit(double at,double length,double gain);
    public WavePlan WalkWave {get;private set;}
    public List<MutedHit> WalkGhosts {get;}=new();

    WavePlan MakeWave(Vocabulary m,int variation)
    {
        var w=m.整体波形;
        if(!w.启用)return null;
        int n=w.规划小节数;
        if(n is <2 or >8 || w.参考线 is not {Length:>0} || w.参考线.Any(x=>x.偏移?.Length!=4)
            || w.轮廓强度<0 || w.每半音偏离扣分<0 || w.前瞻权重<0)
            throw new Exception("整体波形需要 2–8 小节及至少一条含 4 个偏移的参考线");
        var rng=new Random(317+variation*3571);
        var target=new double[BarCount];
        var labels=new List<string>();
        Template last=null;
        for(int start=0;start<BarCount;start+=n){
            int size=Math.Min(n,BarCount-start);
            double Pitch(double offset)=>Math.Clamp(m.走向评分.中心音+offset*w.轮廓强度,
                m.演奏限制.最低音,m.演奏限制.最高音);
            // Prefer templates that join the preceding phrase in the same register.
            var t=w.参考线.OrderBy(x=>rng.NextDouble()*5+(x==last?4:0)+
                (start==0?0:Math.Abs(Pitch(x.偏移[0])-target[start-1]))).First();
            labels.Add(t.名称);
            last=t;
            for(int j=0;j<size;j++){
                double pos=size==1?1.5:3.0*j/(size-1);
                int a=Math.Min(2,(int)pos);
                target[start+j]=Pitch(t.偏移[a]+(pos-a)*(t.偏移[a+1]-t.偏移[a]));
            }
        }
        // Ease the last walking bars down before the sustained tonic.
        int ending=EndingBeat(m);
        if(ending<4*BarCount && m.走向评分.结尾低根音加分>0){
            int low=LowestFinalRoot(m);
            double strength=Math.Min(1,m.走向评分.结尾低根音加分/6);
            for(int i=Math.Max(0,ending/4-3);i<BarCount;i++){
                double weight=Math.Clamp(1-(ending-i*4)/16.0,0,1)*strength;
                target[i]+=weight*(low-target[i]);
            }
        }
        return new WavePlan(n,target,labels.ToArray());
    }

    static double WaveCost(Arc arc,int at,WavePlan wave,WaveSettings w)
    {
        // Duration weighting prevents an eighth-note pickup counting as a full beat.
        double mean=arc.rhythm==null?arc.notes.Average():
            arc.rhythm.Select((e,i)=>(e.end-e.at)*arc.notes[i]).Sum()/2;
        return Math.Abs(mean-wave.targets[at/4])*w.每半音偏离扣分*(arc.rule==null?1:.5);
    }

    static Dictionary<int,Dictionary<int,double>> FutureCosts(Dictionary<int,List<Arc>> choices,
        WavePlan wave,WaveSettings w)
    {
        // Backward dynamic programming over legal octave connections. Upcoming two-beat
        // rules are not yet drawn, so this is the best attainable continuation.
        var result=new Dictionary<int,Dictionary<int,double>>();
        var starts=choices.Keys.Order().ToArray();
        var costs=choices.ToDictionary(k=>k.Key,k=>k.Value.Select(a=>
            (root:a.notes[0],a.target,cost:WaveCost(a,k.Key,wave,w))).ToArray());
        for(int i=0;i<starts.Length;i++){
            int end=(starts[i]/4+wave.bars)*4;
            Dictionary<int,double> next=null;
            for(int j=starts.Length-1;j>i;j--){
                if(starts[j]>=end)continue;
                var current=new Dictionary<int,double>();
                foreach(var arc in costs[starts[j]]){
                    double cost=arc.cost+(next?.GetValueOrDefault(arc.target,1e6)??0);
                    current[arc.root]=Math.Min(current.GetValueOrDefault(arc.root,1e6),cost);
                }
                next=current;
            }
            result[starts[i]]=next??choices[starts[i]].Select(a=>a.target).Distinct().ToDictionary(v=>v,v=>0d);
        }
        return result;
    }

    void AddGhosts(Vocabulary m,int variation)
    {
        var g=m.GhostNotes;
        if(!g.启用)return;
        if(g.每小节尝试概率 is <0 or >1 || g.拍位权重?.Length!=4 || g.拍位权重.Any(x=>x<0)
            || g.力度范围?.Length!=2 || g.时长毫秒?.Length!=2 || g.力度范围[0]<0 ||
            g.力度范围[1]>1 || g.力度范围[0]>g.力度范围[1] || g.时长毫秒[0]<=0 ||
            g.时长毫秒[0]>g.时长毫秒[1] || g.半音趋近权重倍率 is <0 or >1)
            throw new Exception("请检查 GhostNotes 的概率、四拍权重和上下限");
        var rng=new Random(1703+variation*1091);
        double Range(double[] values)=>values[0]+rng.NextDouble()*(values[1]-values[0]);
        var bass=Enumerable.Range(0,sounds.Count).Where(i=>sounds[i].track==1).OrderBy(i=>sounds[i].start).ToArray();
        double Beat(int index)=>sounds[index].start/theme.beat-FirstBeat;
        int last=-2;
        for(int bar=0;bar<BarCount;bar++){
            if(!g.允许连续小节 && last==bar-1 || rng.NextDouble()>=g.每小节尝试概率)continue;
            var options=new List<(int index,int beat,double weight)>();
            for(int i=0;i<bass.Length-1;i++){
                int index=bass[i],beat=(int)Math.Round(Beat(index));
                if(beat/4!=bar || Math.Abs(Beat(index)-beat)>1e-5 ||
                   Math.Abs(Beat(bass[i+1])-beat-1)>1e-5)continue;
                bool approach=(beat%4==3 || Chord(bar,beat%4)!=Chord(bar,beat%4+1))
                    && Math.Abs(sounds[index].pitch-sounds[bass[i+1]].pitch)==1;
                double weight=g.拍位权重[beat%4]*(approach?g.半音趋近权重倍率:1);
                if(weight>0)options.Add((index,beat,weight));
            }
            double pick=rng.NextDouble()*options.Sum(a=>a.weight);
            foreach(var o in options){
                pick-=o.weight;
                if(pick>=0)continue;
                var s=sounds[o.index];
                s.length=Math.Min(s.length,Math.Max(.01,m.Swing*theme.beat-.038));
                sounds[o.index]=s;
                double duration=Math.Min(Range(g.时长毫秒)/1000/theme.beat,(1-m.Swing)*.85);
                WalkGhosts.Add(new MutedHit(o.beat+m.Swing,duration,s.gain*Range(g.力度范围)));
                last=bar;
                break;
            }
        }
    }
}
