using System;
using System.Collections.Generic;

public sealed class PedalTrack
{
    public struct Span
    {
        public readonly double down,up;
        public Span(double start,double end){down=start;up=end;}
    }
    readonly List<Span> spans=new List<Span>();
    public IEnumerable<Span> Spans {get{return spans;}}
    public PedalTrack Hold(double downBeat,double upBeat)
    {
        if(!(downBeat<upBeat) || double.IsInfinity(downBeat) || double.IsInfinity(upBeat) ||
           (spans.Count>0 && downBeat<spans[spans.Count-1].up))
            throw new ArgumentException("踏板拍点须按时间排列，抬起晚于踩下，区间不可重叠");
        spans.Add(new Span(downBeat,upBeat));
        return this;
    }
    // Test the key release, not the attack. A later pedal cannot revive a damped note.
    public double Release(double keyUp)
    {
        foreach(var s in spans){
            if(keyUp<s.down-1e-7)break;
            if(keyUp<s.up-1e-7)return s.up;
            if(Math.Abs(keyUp-s.up)<=1e-7)return keyUp;
        }
        return keyUp;
    }
}

public sealed class Backing
{
    public static readonly string[] BassFiles={"swing",null,"bossanova"};
    public static readonly string[] CompFiles={"swing",null,"bossaPairs"};
    public static readonly string[] DrumFiles={"swing",null,"bossaDrums"};
    public const int BossaDrumIndex=2;
    public static readonly Voice[] Instruments={Voice.Piano,Voice.Rhodes,Voice.Guitar,Voice.Organ,Voice.Bell};
    public int comp,drums,instrument,variation;
    // Beat zero is the first downbeat. Null follows Performance.json.
    public PedalTrack pianoPedal,vibesPedal;
    public int voicing=Voicing.Auto;
    public static Backing For(Style style)
    {
        if(style==Style.Bossa) return new Backing{comp=2,drums=BossaDrumIndex,instrument=2};

        return new Backing();
    }
}

public sealed partial class Arrangement
{
    readonly Backing backing;
    readonly Voicing voicing;
    int PhraseEnd(int start)
    {
        int[] chord=Chord(start/4,start%4);
        int end=start+1;
        while(end<BeatCount && Chord(end/4,end%4)==chord) end++;
        return end;
    }
    // C selects the third or fifth from the underlying triad, excluding the root.
    // Intervals are measured from the written bass. Keep pitch collections
    // separate from chord functions (e.g. a sixth is not scale degree seven).
    sealed class BassHarmony
    {
        public readonly int[] triad,scale,degrees;
        public readonly int guide,ninth;
        public BassHarmony(int third,int fifth,int guide,int ninth,int[] scale,int[] degrees=null){
            triad=new[]{third,fifth};this.guide=guide;this.ninth=ninth;
            this.scale=scale;this.degrees=degrees??scale;
        }
        public int Tone(int degree){
            switch(degree){
                case 1:return 0;
                case 3:return triad[0];
                case 5:return triad[1];
                case 7:return guide;
                case 9:return ninth;
                default:return degrees[(degree-1)%7];
            }
        }
    }
    static readonly BassHarmony
        minor7=new BassHarmony(3,7,10,2,new[]{0,2,3,5,7,9,10}),
        dominant7=new BassHarmony(4,7,10,2,new[]{0,2,4,5,7,9,10}),
        major7=new BassHarmony(4,7,11,2,new[]{0,2,4,5,7,9,11}),
        lydian=new BassHarmony(4,7,11,2,new[]{0,2,4,6,7,9,11}),
        halfDim=new BassHarmony(3,6,10,2,new[]{0,2,3,5,6,8,10}),
        flatNine=new BassHarmony(4,7,10,1,new[]{0,1,4,5,7,8,10}),
        alteredFive=new BassHarmony(4,6,10,1,new[]{0,1,3,4,6,8,10}),
        sharpNine=new BassHarmony(4,7,10,3,new[]{0,1,3,4,6,7,9,10},new[]{0,3,4,6,7,9,10}),
        augmented=new BassHarmony(4,8,10,2,new[]{0,2,4,5,8,9,10}),
        sixth=new BassHarmony(4,7,9,2,new[]{0,2,4,5,7,9,11}),
        // F whole-half diminished over a C pedal, G Mixolydian over F, D Dorian over G.
        fdimC=new BassHarmony(8,11,2,7,new[]{0,1,2,4,5,7,8,10,11},new[]{0,2,4,5,7,8,11}),
        gOverF=new BassHarmony(6,9,0,4,new[]{0,2,4,6,7,9,11}),
        dOverG=new BassHarmony(10,2,5,9,new[]{0,2,4,5,7,9,10}),
        diminished=new BassHarmony(3,6,9,2,new[]{0,2,3,5,6,8,9,11},new[]{0,2,3,5,6,8,9});
    // Same order as Arrangement.chords.
    static readonly BassHarmony[] bassHarmony={
        minor7,dominant7,major7,lydian,halfDim,dominant7,minor7,dominant7,minor7,dominant7,dominant7,
        minor7,major7,major7,dominant7,major7,flatNine,major7,sharpNine,minor7,halfDim,
        dominant7,major7,augmented,minor7,dominant7,diminished,dominant7,
        minor7,major7,halfDim,flatNine,flatNine,dominant7,flatNine,major7,minor7,fdimC,minor7,dominant7,gOverF,halfDim,dOverG,sixth,dominant7,sixth,sixth,sixth,
        dominant7,alteredFive,major7,dominant7,minor7,dominant7,alteredFive,alteredFive,
        halfDim,minor7,dominant7
    };
    public static int Guide(int id,int degree)=>bassHarmony[id].Tone(degree);
    internal static bool PlainDiminished(int id)=>bassHarmony[id]==halfDim || bassHarmony[id]==diminished || bassHarmony[id]==fdimC;
    // Bossa piano color is independent of the walking bass scale.
    internal static bool BossaFlatNine(int id){
        string upper=symbols[id].Split('/')[0];
        return (bassHarmony[id]==dominant7 && upper.EndsWith("7"))
            || bassHarmony[id]==gOverF || bassHarmony[id]==augmented;
    }
    internal static int PianoColor(int id)=>BossaFlatNine(id)
        ?(UpperRoot(id)+1)%12:(chords[id][0]+Guide(id,9))%12;
    static int[] UpperTones(int id){
        int bass=chords[id][0]%12;
        return new[]{PlainDiminished(id)?UpperRoot(id):PianoColor(id),(bass+Guide(id,3))%12,
                     (bass+Guide(id,5))%12,(bass+Guide(id,7))%12};
    }
#if UNITY_EDITOR || STUDIO_PREVIEW
    public static void ValidateHarmony(){
        if(symbols.Length!=chords.Length || symbols.Length!=bassHarmony.Length)
            throw new InvalidOperationException("Chord table length");
        for(int i=0;i<symbols.Length;i++){
            string name=symbols[i],upper=name.Split('/')[0];
            int root=UpperRoot(i),bass=chords[i][0]%12;
            string quality=upper.Substring(upper[1]=='b'||upper[1]=='#'?2:1);
            int[] expected;
            switch(quality){
                case "m7":case "m9":expected=new[]{2,3,7,10};break;
                case "maj7":case "maj9":expected=new[]{2,4,7,11};break;
                case "7":expected=new[]{1,4,7,10};break;
                case "9":expected=new[]{2,4,7,10};break;
                case "7b9":expected=new[]{1,4,7,10};break;
                case "7#9":expected=new[]{3,4,7,10};break;
                case "7b5":case "7b5b9":expected=new[]{1,4,6,10};break;
                case "7#5":expected=new[]{1,4,8,10};break;
                case "m7b5":expected=new[]{0,3,6,10};break;
                case "dim7":expected=new[]{0,3,6,9};break;
                case "6":case "69":expected=new[]{2,4,7,9};break;
                default:throw new InvalidOperationException("Unknown quality "+name);
            }
            int[] tones=UpperTones(i),scale=bassHarmony[i].scale;
            int last=-1;
            foreach(int n in scale){
                if(n<=last || n>=12)throw new InvalidOperationException("Scale order "+name);
                last=n;
            }
            for(int j=0;j<4;j++)
                if(tones[j]!=(root+expected[j])%12 || (!(j==0 && BossaFlatNine(i)) && Array.IndexOf(scale,(tones[j]+12-bass)%12)<0))
                    throw new InvalidOperationException("Chord tone "+name+" index "+j);
            foreach(int n in chords[i])
                if(Array.IndexOf(scale,(n+12-bass)%12)<0)throw new InvalidOperationException("Outside scale "+name);
        }
    }
#endif
    struct BassStep
    {
        public StyleFile.Event rhythm;
        public int chordId,target;
    }
    sealed class BassPicker
    {
        readonly Random notes,octaves;
        readonly StyleFile file;
        readonly int[] pool=new int[4];
        const int HighRegisterThreshold=40; // E2
        static readonly int[] steps={-1,1,2};
        static readonly int[] approaches={1,-1};
        public BassPicker(StyleFile file,int variation)
        {
            this.file=file;
            // Independent streams keep the weighted pattern draws unchanged.
            var seeds=new Random(17431+variation*7919);
            notes=new Random(seeds.Next());
            octaves=new Random(seeds.Next());
        }
        // Fill the raw pitch candidates without consuming any random draws.
        int Candidates(BassStep stepInfo,int previous)
        {
            var hit=stepInfo.rhythm.hit;
            string action=hit.action;
            int chordId=stepInfo.chordId,target=stepInfo.target;
            if(action=="="){pool[0]=previous;return 1;}
            if(action.StartsWith("X") && action.Length>1){
                string code=action.Substring(1);
                int degree=int.Parse(code.TrimStart('b','#'))-1;
                if(degree<0 || degree>12) throw new FormatException("贝斯级数须为 1–13");
                int interval=major7.scale[degree%7];
                if(code.StartsWith("b")) interval--;
                else if(code.StartsWith("#")) interval++;
                else interval=Guide(chordId,degree+1);
                pool[0]=chords[chordId][0]+interval;
                return 1;
            }
            if(action!="S" && action!="C" && action!="A"){
                pool[0]=36+chords[chordId][0]%12;
                return 1;
            }
            var harmony=bassHarmony[chordId];
            int root=chords[chordId][0]%12;
            // PitchClass.findRise uses downward transposition for Eb, F and Bb.
            int origin=36+root-((root==3 || root==5 || root==10)?12:0);
            int count=0;
            if(action=="S" && harmony.scale.Length>0){
                var scale=harmony.scale;
                // With assertions off, getIntervals keeps index -1 for a chromatic previous note.
                int index=Array.IndexOf(scale,(previous%12-root+12)%12);
                foreach(int step in steps)
                    pool[count++]=origin+scale[(index+step+scale.Length)%scale.Length];
            }else{
                bool approach=action=="A";
                if(approach) origin=36+target%12;
                foreach(int interval in approach?approaches:harmony.triad)
                    pool[count++]=origin+interval;
            }
            int valid=0;
            for(int i=0;i<count;i++)
                if(count==1 || (pool[i]-previous)%12!=0) pool[valid++]=pool[i];
            return valid;
        }
#if STUDIO_PREVIEW
        public int[] StudioCandidates(BassStep step,int previous)
        {
            int count=Candidates(step,previous);
            var result=new int[count];
            Array.Copy(pool,result,count);
            return result;
        }
#endif
        const int MaxLeap=7;
        // Search every reachable octave. The cost of the remaining phrase includes
        // the actual root after an approach, not just its pitch class.
        int Connect(int raw,int previous,double[,] future,int next,bool resolve,out double cost,int preferred=-1)
        {
            int low=next==1?file.bassLow:Math.Max(file.bassLow,previous-MaxLeap);
            int high=next==1?file.bassHigh:Math.Min(file.bassHigh,previous+MaxLeap);
            int best=-1;
            cost=double.PositiveInfinity;
            for(int p=low+((raw-low)%12+12)%12;p<=high;p+=12){
                int distance=Math.Abs(p-previous);
                if(resolve && distance!=1) continue;
                int excess=Math.Max(0,p-HighRegisterThreshold);
                double movement=distance+2*Math.Max(0,distance-4);
                double pressure=.45*excess;
                if(previous>HighRegisterThreshold && p>previous) pressure+=1+.35*excess;
                double score=movement+pressure+.75*future[next,p-file.bassLow];
                if(preferred>=0 && p!=preferred) score+=2;
                if(score<cost){best=p;cost=score;}
            }
            return best;
        }
        public int[] Plan(List<BassStep> line)
        {
            int width=file.bassHigh-file.bassLow+1;
            // Infinity means no legal continuation. The terminal row costs zero.
            var future=new double[line.Count+1,width];
            var resolve=new bool[line.Count];
            for(int i=1;i<line.Count;i++)
                resolve[i]=line[i-1].rhythm.hit.action=="A" && line[i].rhythm.hit.action=="B"
                    && line[i-1].target%12==chords[line[i].chordId][0]%12;
            for(int i=line.Count-1;i>=1;i--){
                for(int j=0;j<width;j++){
                    int prev=file.bassLow+j;
                    int count=Candidates(line[i],prev);
                    double best=double.PositiveInfinity;
                    for(int k=0;k<count;k++){
                        double cost;
                        Connect(pool[k],prev,future,i+1,resolve[i],out cost);
                        best=Math.Min(best,cost);
                    }
                    future[i,j]=best;
                }
            }
            int previous=file.bassBase;
            var pitches=new int[line.Count];
            var candidate=new int[pool.Length];
            var costs=new double[pool.Length];
            int direction=0;
            for(int i=0;i<line.Count;i++){
                var hit=line[i].rhythm.hit;
                bool approach=i+1<line.Count && resolve[i+1];
                int count=Candidates(line[i],previous),valid=0;
                double best=double.PositiveInfinity;
                for(int k=0;k<count;k++){
                    int raw=pool[k];
                    int preferred=approach?-1:resolve[i] || hit.action=="="?previous:hit.action.Length>1
                        ?file.BassRegister(raw,previous,hit.direction):Place(raw,previous);
                    double cost;
                    int p=Connect(raw,previous,future,i+1,resolve[i],out cost,preferred);
                    if(p<0) continue;
                    candidate[valid]=p;
                    costs[valid++]=cost;
                    best=Math.Min(best,cost);
                }
                if(valid==0) throw new FormatException(file.name+" 贝斯第 "+(i+1)+" 音无法在纯五度内连接，请拓宽音域或调整规则");
                int pitch=candidate[0];
                if(valid>1){
                    double total=0;
                    int excess=Math.Max(0,previous-HighRegisterThreshold);
                    for(int k=0;k<valid;k++){
                        int delta=candidate[k]-previous;
                        int sign=Math.Sign(delta);
                        double w;
                        if(approach){
                            // Keep the smoothest legal approach and randomize exact ties.
                            w=costs[k]==best?1:0;
                        }else{
                            w=Math.Abs(delta)<=2?2.0:Math.Abs(delta)<=4?1.0:.35;
                            if(excess>0){
                                // Cancel upward momentum above E2. Keep rewarding descent.
                                double bias=2+.6*excess;
                                if(sign<0) w*=bias*(direction<0?4:1);
                                if(sign>0) w/=bias;
                            }else if(direction!=0 && sign!=0){
                                w*=sign==direction?4.0:.25;
                            }
                            // Favor routes that leave a smooth exit to the upcoming root.
                            w*=Math.Exp(-.22*(costs[k]-best));
                        }
                        costs[k]=w;
                        total+=w;
                    }
                    double draw=notes.NextDouble()*total;
                    for(int k=0;k<valid;k++){
                        draw-=costs[k];
                        if(draw<0){pitch=candidate[k];break;}
                    }
                }
                if(i>0 && pitch!=previous) direction=Math.Sign(pitch-previous);
                previous=pitches[i]=pitch;
            }
            return pitches;
        }
        int Place(int pitch,int previous)
        {
            while(pitch>previous+11) pitch-=12;
            while(pitch<previous-11) pitch+=12;
            // pressure(): center uses high.getSemitonesAbove(low), a distance in 1..12.
            int low=file.bassLow,high=file.bassHigh;
            int center=low+12-(high-low)%12;
            int excess=Math.Abs(pitch-center)-6;
            if(excess>0){
                int margin=pitch>center?high-center-6:center-6-low;
                double ratio=(double)excess/margin;
                if(octaves.NextDouble()<ratio*ratio*ratio*ratio) pitch+=pitch>center?-12:12;
            }
            // Preserve the chosen octave unless it violates ninelives's hard bass range.
            return pitch<low || pitch>high?file.BassRegister(pitch,pitch,""):pitch;
        }
    }
    void PlayBass(int first)
    {
        if(bass==Style.Bossa){PlayBossa(first);return;}
        var file=StyleFile.Get(Backing.BassFiles[(int)bass]);
        var rng=new Random(9001+backing.variation*73);
        var picker=new BassPicker(file,backing.variation);
        const float gain=.29f;
        var line=new List<BassStep>();
        for(int start=0;start<BeatCount;){
            int end=PhraseEnd(start);
            var c=Chord(start/4,start%4);
            int chordId=Array.IndexOf(chords,c);
            int next=end<BeatCount?Chord(end/4,end%4)[0]:c[0];
            foreach(var e in file.Sequence(file.bass,rng,end-start,start))
                line.Add(new BassStep{rhythm=e,chordId=chordId,target=e.lastInPhrase?next:c[0]});
            start=end;
        }
        int[] pitches=picker.Plan(line);
        int lastBar=-1;
        for(int i=0;i<line.Count;i++){
            var e=line[i].rhythm;
#if STUDIO_PREVIEW
            sourceRule=e.rule;
#endif
            int bar=(int)((e.at+.00001)/4);
            bool gold=bar==lastBar;
            Add(Voice.Bass,first+e.at,pitches[i],(e.end-e.at)*.9,gain*e.hit.volume,1,gold);
            lastBar=bar;
        }
    }
    int PianoCeiling(double start,double end)
    {
        int limit=127;
        foreach(var n in leadLine){
            if(n.start>=end+.025)break;
            if(n.start+n.length>start-.025)limit=Math.Min(limit,n.pitch-3);
        }
        return limit;
    }
    // A long pedal or a descending melody may leave too little space for a
    // full voicing. Fold upper keys by octaves, omitting crowded doublings.
    void FitPianoUnderLead(StyleFile file,bool reserveTouch=false)
    {
        leadLine.Clear();
        var groups=new List<List<int>>();
        for(int i=0;i<sounds.Count;i++){
            var n=sounds[i];
            if(n.track==0)leadLine.Add(n);
            if(n.track!=2 || n.voice!=Voice.Piano)continue;
            if(groups.Count==0 || sounds[groups[groups.Count-1][0]].start!=n.start)
                groups.Add(new List<int>());
            groups[groups.Count-1].Add(i);
        }
        var omit=new HashSet<int>();
        foreach(var group in groups){
            var first=sounds[group[0]];
            double end=first.start;
            // Long Swing replies can hold up to 1.03 + .05 of the written gate.
            foreach(int i in group)end=Math.Max(end,first.start+sounds[i].touchOffset+
                sounds[i].length*(reserveTouch?1.08:1));
            int limit=PianoCeiling(first.start,end);
            if(!group.Exists(i=>sounds[i].pitch>limit))continue;
            group.Sort((a,b)=>sounds[a].pitch.CompareTo(sounds[b].pitch));
            var used=new List<int>();
            double center=0,weight=0;
            foreach(int i in group){
                var key=sounds[i];
                if(key.pitch>limit){
                    int p=key.pitch;
                    while(p>limit)p-=12;
                    if(p<file.chordLow || used.Exists(q=>Math.Abs(q-p)<3)){
                        omit.Add(i);
                        continue;
                    }
                    key.pitch=p;
                    sounds[i]=key;
                }
                used.Add(key.pitch);
                center+=key.touchOffset*key.gain;
                weight+=key.gain;
            }
            if(weight>0)foreach(int i in group){
                var key=sounds[i];
                key.touchOffset-=center/weight;
                sounds[i]=key;
            }
        }
        for(int i=sounds.Count-1;i>=0;i--)if(omit.Contains(i))sounds.RemoveAt(i);
    }
    void Comp(double b,int[] c,double length,float volume=1)
    {
        var instrument=Backing.Instruments[backing.instrument];
        int ceiling=instrument==Voice.Piano?PianoCeiling(b*chart.beat,(b+length)*chart.beat):127;
        int[] pitches=voicing.Next(Array.IndexOf(chords,c),c,ceiling);
        float gain=(instrument==Voice.Organ?.039f:instrument==Voice.Guitar?.078f:.062f)*volume;
        foreach(int p in pitches)
            Add(instrument,b,p,Math.Max(.05,length*.93),gain*(pitches.Length==2?1.27f:1)*voicing.intensity,track:2);
    }
    // Work on the sorted performance after writtenLength has been captured.
    // No draws from the rhythm, voicing or drum streams.
    void SwingPianoTouch(StyleFile file)
    {
        double depth=file.pianoExpression*.01;
        if(depth==0 && file.pianoSpace==0)return;
        double beat=chart.beat;
        int Bar(double time)=>(int)Math.Floor((time/beat-FirstBeat+1e-6)/4);
        bool Key(Sound s)=>s.track==2 && s.voice==Voice.Piano;
        if(file.pianoSpace>0){
            // Leave a busy melody or snare a whole bar. Protect phrase entries,
            // short changes, the ending, and either side of an existing rest.
            var busy=new int[BarCount];
            var played=new bool[BarCount];
            foreach(var s in sounds){
                int b=Bar(s.start);
                if(b<0 || b>=BarCount)continue;
                if(Key(s) && s.gain>0)played[b]=true;
                if(s.track==0 || s.voice==Voice.Snare)busy[b]++;
            }
            var rest=new Random(2131+Variant*3433);
            var omit=new bool[BarCount];
            for(int b=1;b<BarCount-2;b++){
                if(b%4==0 || !played[b-1] || !played[b] || !played[b+1] || omit[b-1] ||
                   busy[b]<5 || PhraseEnd(4*b)<4*b+4)continue;
                omit[b]=rest.Next(100)<file.pianoSpace;
            }
            sounds.RemoveAll(s=>Key(s) && omit[Bar(s.start)]);
        }
        if(depth==0)return;

        var chordsByTime=new List<List<int>>();
        for(int i=0;i<sounds.Count;i++){
            var s=sounds[i];
            if(!Key(s) || s.gain<=0)continue;
            int last=chordsByTime.Count-1;
            if(last<0 || sounds[chordsByTime[last][0]].start!=s.start)
                chordsByTime.Add(new List<int>());
            chordsByTime[chordsByTime.Count-1].Add(i);
        }
        var touch=new Random(4967+Variant*1277);
        int lead=0;
        double lastAccent=double.NegativeInfinity;
        for(int i=0;i<chordsByTime.Count;i++){
            var keys=chordsByTime[i];
            keys.Sort((a,b)=>sounds[a].pitch.CompareTo(sounds[b].pitch));
            var chord=sounds[keys[0]];
            double at=chord.start/beat-FirstBeat;
            double next=i+1<chordsByTime.Count?sounds[chordsByTime[i+1][0]].start:(FirstBeat+BeatCount)*beat;
            double gap=next-chord.start;
            while(lead<leadLine.Count && leadLine[lead].start<chord.start-.16*beat)lead++;
            bool together=lead<leadLine.Count && leadLine[lead].start<=chord.start+.16*beat;
            bool answer=!together && (lead==leadLine.Count || leadLine[lead].start>chord.start+beat);
            bool shortHit=chord.length<.8*beat || gap<.8*beat;
            bool offbeat=Math.Abs(at-Math.Round(at))>.15;
            bool echo=shortHit && at-lastAccent<=2.01;
            if(shortHit && offbeat && !echo && !together)lastAccent=at;
            else if(!shortHit)lastAccent=double.NegativeInfinity;

            // A light touch under the lead, a crisp syncopation or a held reply.
            // One contour and one release gesture per chord, even with two hands.
            double arc=Math.Abs(Math.Sin(Math.PI*at/16));
            double db=(arc-.63)*2.1+(together ? -1.8 : answer ? 1.1 : 0)
                +(echo ? -1.45 : shortHit && offbeat ? .55 : 0)+(touch.NextDouble()-.5)*1.2;
            double gate=together ? .67 : echo ? .73 : shortHit ? .89 : answer ? 1.03 : .91;
            gate+=(touch.NextDouble()-.5)*(shortHit ? .18 : .10);
            double hold=chord.length*(1+depth*(gate-1));
            double spread=depth*file.touchMs*.001*(.5+.5*touch.NextDouble())*(shortHit ? .7 : 1);
            spread=Math.Min(spread,.1*Math.Min(gap,chord.length));
            if(i>0)spread=Math.Min(spread,.1*(chord.start-sounds[chordsByTime[i-1][0]].start));
            int n=keys.Count;
            int focus=n>2 && (together || !answer && touch.NextDouble()<.35)?touch.Next(1,n-1):n-1;
            double level=Math.Pow(10,depth*db/20);
            double weight=0,center=0;
            // Give the outer notes opposite ends of the span, alternating the
            // leading hand. Inner fingers can arrive in either order.
            bool reverse=touch.Next(2)==0;
            for(int k=0;k<n;k++){
                var s=sounds[keys[k]];
                double pos=k==0?0:k==n-1?1:.12+.76*touch.NextDouble();
                s.touchOffset=spread*(reverse?1-pos:pos);
                double accent=k==focus?n-1:-1;
                s.gain*=(float)(level*(1+depth*.16*accent/n));
                weight+=s.gain;
                center+=s.touchOffset*s.gain;
                sounds[keys[k]]=s;
            }
            center/=weight;
            foreach(int index in keys){
                var s=sounds[index];
                s.touchOffset-=center;
                // Release together, with room for an early finger on the next attack.
                s.length=Math.Min(hold,gap-Math.Min(.021,gap*.2))-s.touchOffset;
                sounds[index]=s;
            }
        }
    }
    // Keep the original voice as fallback when the local FL kit is absent.
    static string DrumSample(string part,float volume)
    {
        string name;
        switch(part){
            case "Ride_Cymbal_1": name="Ride";break;
            case "Crash_Cymbal_1": name="Crash";break;
            case "Closed_Hi-Hat": name="HHClosed";break;
            case "Open_Hi-Hat": name="HHOpen";break;
            case "Pedal_Hi-Hat": name="HHPedal";break;
            case "Acoustic_Bass_Drum": name="Kick1";break;
            case "Acoustic_Snare": name="SnareHit";break;
            case "Side_Stick": name="SnareSide";break;
            case "Hi-Mid_Tom": name="Tom2";break;
            case "Low_Tom": name="Tom3";break;
            case "Low_Floor_Tom": name="Tom4";break;
            default: return null;
        }
        return name+(volume<.45f?"2":volume<.8f?"5":"7");
    }
    void Drum(StyleFile.Hit h,double b)
    {
        string part=h.part;
        Voice v=Voice.Hat;
        float g=.034f;
        if(part.Contains("Bass_Drum")){v=Voice.Kick;g=.124f;}
        else if(part.Contains("Snare")){v=Backing.DrumFiles[backing.drums]=="rock-brushes"?Voice.Brush:Voice.Snare;g=.095f;}
        else if(part.Contains("Claves") || part.Contains("Stick")){v=Voice.Rim;g=.069f;}
        else if(part.Contains("Tom") || part.Contains("Conga")){v=Voice.Tom;g=.077f;}
        else if(part.Contains("Cymbal")){v=Voice.Ride;g=.052f;}
        if(backing.drums==1){v=Voice.Brush;g=part.Contains("Hi-Hat")?.082f:.044f;}
        int pitch=v==Voice.Tom?(part.Contains("Low")?43:52):v==Voice.Snare?50:0;
        // Raise the hat after choosing its velocity layer, preserving the timbre.
        if(v==Voice.Hat && (backing.drums==0 || backing.drums==Backing.BossaDrumIndex))g*=1.30f;
        Add(v,b,pitch,Math.Min(h.length,.84),g*h.volume,drumSample:DrumSample(part,h.volume));
    }
    int sweepIndex,tapIndex;
    void JazzKitHit(StyleFile.Hit h,double at,bool brush)
    {
        if(brush && h.part=="Ride_Cymbal_1"){
            Add(Voice.Brush,at,0,.5,.040f*h.volume,drumSample:"BrushSweep"+(1+(sweepIndex++%4)));
        }else if(brush && (h.part=="Side_Stick" || h.part=="Acoustic_Snare")){
            int stroke=tapIndex++;
            bool accent=h.volume>=.8f && stroke%5==3;
            Add(Voice.Snare,at,50,.5,.078f*h.volume,drumSample:accent?"BrushAccent":"BrushTap"+(1+(stroke%4)));
        }else Drum(h,at);
    }
    void PhraseCrashes(int first,bool brush,bool[] landings=null){
        // Count from the first full bar, independently of pickup and chord lengths.
        for(int bar=0;bar<BarCount;bar+=8){
            if(landings!=null && landings[bar*4])continue;
            Add(Voice.Crash,first+4*bar,0,2,brush?.050f:.023f,drumSample:brush?"BrushCrash":"Crash2");
        }
    }
    void IndependentDrums(StyleFile file,int first)
    {
        // One stream per part. Changing snare weights cannot advance the ride RNG.
        int seed=backing.variation*113;
        var ride=new Random(2290+seed);
        var snare=new Random(3929+seed);
        var kick=new Random(7283+seed);
        // Follow actual harmonic spans, never the 1/2-beat blocks used to tile longer chords.
        var responding=new bool[BeatCount];
        var landings=new bool[BeatCount];
        if(file.responseGain>0){
            for(int start=0;start<BeatCount;){
                int end=PhraseEnd(start);
                if(end-start<=2)for(int i=start;i<end;i++)responding[i]=true;
                start=end;
            }
            for(int i=1;i<BeatCount;i++)landings[i]=responding[i-1] && !responding[i];
        }
        var responseRng=new Random(4391+seed);
        var previousResponse=new int[]{-1,-1,-1};
        int run=0;
        // The ride hand keeps time through fills. Only replace the snare line.
        var fillRng=new Random(9103+seed);
        var fills=new string[BarCount];
        int previousShort=-1,previousLong=-1;
        for(int bar=3;bar+1<BarCount && file.fillGain>0;bar+=4){
            bool longer=bar%8==7;
            if(fillRng.Next(100)>=(longer?file.fill8:file.fill4))continue;
            var choices=longer?file.longFills:file.shortFills;
            int previous=longer?previousLong:previousShort;
            int index=fillRng.Next(choices.Length);
            if(index==previous && choices.Length>1)index=(index+1+fillRng.Next(choices.Length-1))%choices.Length;
            int last=4*bar+3;
            if(responding[last] || (longer && responding[last-1]))continue;
            if(longer)previousLong=index;else previousShort=index;
            fills[bar]=choices[index];
        }
        bool InFill(double at){
            string grid=fills[(int)at/4];
            return grid!=null && at%4>=4-grid.Length/3;
        }
        var snareTimes=new List<double>[BarCount];
        for(int bar=0;bar<BarCount;bar++)snareTimes[bar]=new List<double>();
        var history=new StyleFile.DrumHistory();
        for(int start=0;start<BeatCount;){
            int end=PhraseEnd(start);
            foreach(var e in file.Sequence(file.drums,ride,end-start,start,history)){
#if STUDIO_PREVIEW
                sourceRule=e.rule;
#endif
                JazzKitHit(e.hit,first+e.at,file.brushMode);
            }
            foreach(var e in file.Sequence(file.snare,snare,end-start,start)){
                if(responding[start] || InFill(e.at) || e.hit.volume<=0)continue;
                snareTimes[(int)e.at/4].Add(e.at);
#if STUDIO_PREVIEW
                sourceRule=e.rule;
#endif
                JazzKitHit(e.hit,first+e.at,file.brushMode);
            }
            if(responding[start]){
                int beats=end-start;
                var options=beats==1?file.oneBeatResponses:file.twoBeatResponses;
                int pick=responseRng.Next(options.Length);
                if(pick==previousResponse[beats] && options.Length>1)
                    pick=(pick+1+responseRng.Next(options.Length-1))%options.Length;
                previousResponse[beats]=pick;
                string grid=options[pick];
#if STUDIO_PREVIEW
                sourceRule=beats==1?-5:-6;
#endif
                for(int i=0;i<grid.Length;i++){
                    char c=grid[i];
                    if(c=='-')continue;
                    double at=start+i/3+(i%3==2?file.drumSwing:i%3==1?1.0/3:0);
                    string part=c=='h'?"Hi-Mid_Tom":c=='m'?"Low_Tom":c=='l'?"Low_Floor_Tom":"Acoustic_Snare";
                    if(part=="Acoustic_Snare")snareTimes[(int)at/4].Add(at);
                    float level=c=='g'?.17f:c=='s'?.49f:c=='S'?.89f:.68f;
                    float lift=.84f+.065f*Math.Min(run,3)+.11f*i/(grid.Length-1);
                    JazzKitHit(new StyleFile.Hit{part=part,length=.25,volume=level*file.responseGain*lift},
                        first+at,file.brushMode);
                }
                run++;
            }else run=0;
            if(landings[start]){
#if STUDIO_PREVIEW
                sourceRule=-7;
#endif
                Add(Voice.Crash,first+start,0,2,(file.brushMode?.055f:.026f)*file.responseGain,
                    drumSample:file.brushMode?"BrushCrash":"Crash2");
                Drum(new StyleFile.Hit{part="Acoustic_Bass_Drum",length=.5,volume=.78f*file.kickGain*file.responseGain},
                    first+start);
            }
            start=end;
        }
#if STUDIO_PREVIEW
        sourceRule=0;
#endif
        for(int bar=3;bar<BarCount;bar+=4){
            string grid=fills[bar];
            if(grid==null)continue;
#if STUDIO_PREVIEW
            sourceRule=-1;
#endif
            for(int i=0;i<grid.Length;i++){
                char c=grid[i];
                if(c=='-')continue;
                double at=4*(bar+1)-(grid.Length-i)/3.0;
                string part=c=='h'?"Hi-Mid_Tom":c=='m'?"Low_Tom":c=='l'?"Low_Floor_Tom":"Acoustic_Snare";
                float level=c=='g'?.16f:c=='s'?.42f:c=='S'?.93f:.76f;
                if(part=="Acoustic_Snare")snareTimes[bar].Add(at);
                JazzKitHit(new StyleFile.Hit{part=part,length=1.0/3,volume=level*file.fillGain},
                    first+at,file.brushMode);
            }
#if STUDIO_PREVIEW
            sourceRule=-4;
#endif
            Drum(new StyleFile.Hit{part="Acoustic_Bass_Drum",length=.5,volume=.72f*file.kickGain},
                first+4*(bar+1));
        }
        // Check the actual hits after fill replacement, independent of chord boundaries.
        // Keep the guaranteed stroke and optional ghosts on separate random streams.
        var anchor=new Random(6107+seed);
        var ghosts=new Random(8123+seed);
        for(int bar=0;bar<BarCount;bar++){
            var times=snareTimes[bar];
            var free=new List<double>(4);
            for(int beat=0;beat<4;beat++){
                double at=4*bar+beat+file.drumSwing;
                if(!responding[(int)at] && !InFill(at) && !times.Exists(t=>Math.Abs(t-at)<.22))free.Add(at);
            }
            if(times.Count==0 && free.Count>0){
                int pick=anchor.Next(free.Count);
#if STUDIO_PREVIEW
                sourceRule=-2;
#endif
                JazzKitHit(new StyleFile.Hit{part="Acoustic_Snare",length=.25,volume=.43f},
                    first+free[pick],file.brushMode);
                free.RemoveAt(pick);
            }
            if(file.snareGhostGain<=0)continue;
            int added=0;
            while(free.Count>0 && added<2){
                int pick=ghosts.Next(free.Count);
                double at=free[pick];
                free.RemoveAt(pick);
                if(ghosts.Next(100)>=file.snareGhostChance)continue;
#if STUDIO_PREVIEW
                sourceRule=-3;
#endif
                float level=(.13f+.07f*(float)ghosts.NextDouble())*file.snareGhostGain;
                JazzKitHit(new StyleFile.Hit{part="Acoustic_Snare",length=.18,volume=level},first+at,file.brushMode);
                added++;
            }
        }
#if STUDIO_PREVIEW
        sourceRule=0;
#endif
        PhraseCrashes(first,file.brushMode,landings);
        // Backbeat follows the bar, even across one- or two-beat chord changes.
        for(int beat=1;beat<BeatCount;beat+=2)
            Drum(new StyleFile.Hit{part="Closed_Hi-Hat",length=1,volume=file.hatGain},first+beat);
        for(int bar=0;bar<BarCount;bar++)
            if(kick.NextDouble()<file.kickChance && !responding[4*bar+3])
                Drum(new StyleFile.Hit{part="Acoustic_Bass_Drum",length=.5,volume=file.kickGain},first+4*bar+3+file.drumSwing);
    }
    // Four close-position voices, with the second-highest dropped one octave.
    // The slash bass belongs to the bass player, not the upper structure.
    internal static int UpperRoot(int id)
    {
        string s=symbols[id];
        return (12+"C D EF G A B".IndexOf(s[0])+(s[1]=='b'?11:s[1]=='#'?1:0))%12;
    }
    static List<int[]> DropOptions(int id,StyleFile file,bool substitute,int[] colors=null)
    {
        // Read accidentals from the harmonic table. In Bb9 the flat belongs
        // to the root, while in G7b9 it belongs to the extension.
        int[] pcs=colors??UpperTones(id);
        if(substitute){
            int root=(UpperRoot(id)+1)%12;
            pcs=new[]{(root+1)%12,(root+4)%12,(root+7)%12,(root+10)%12};
        }
        Array.Sort(pcs);
        var options=new List<int[]>();
        for(int n=file.chordLow;n<=file.chordHigh;n++){
            int pos=Array.IndexOf(pcs,n%12);
            if(pos<0)continue;
            int[] notes=new int[4];
            for(int i=0;i<4;i++){
                int k=pos+i;
                notes[i]=n+pcs[k%4]-pcs[pos]+12*(k/4);
            }
            int dropped=notes[2]-12;
            notes[2]=notes[1];notes[1]=notes[0];notes[0]=dropped;
            if(dropped<file.chordLow || notes[3]>file.chordHigh)continue;
            options.Add(notes);
        }
        if(colors==null && options.Count==0)throw new FormatException("Drop 2 音域不足："+symbols[id]+"，请扩大钢琴音域");
        return options;
    }
    // Plan once per harmony change. Repeated comping attacks share the voicing.
    sealed class DropPath
    {
        public int[] notes;
        public int mask;
        public string label;
        public DropPath previous;
        public int topStartBar;
        public bool alteredTop;
        public int cap;
        public int Top=>cap>0?cap:notes[3];
        public double cost;
    }
    // Optional colors must resolve in the same ordered voice on the next attack group.
    static IEnumerable<DropPath> ColorOptions(int id,StyleFile file,bool sub,bool hasNext)
    {
        bool flexible=!sub && BossaFlatNine(id) && bassHarmony[id]!=augmented;
        int root=UpperRoot(id);
        if(!flexible){
            // Preserve third and seventh: major 13 instead of 9, or minor 11 instead of 5.
            if(!sub && bassHarmony[id]==major7 && symbols[id].EndsWith("maj7")){
                var tones=UpperTones(id);
                tones[0]=(root+9)%12;
                foreach(var notes in DropOptions(id,file,false,tones))
                    yield return new DropPath{notes=notes,label=symbols[id].Replace("maj7","maj13"),cost=35};
            }
            if(!sub && bassHarmony[id]==minor7){
                var tones=UpperTones(id);
                tones[2]=(root+5)%12;
                foreach(var notes in DropOptions(id,file,false,tones))
                    yield return new DropPath{notes=notes,label=symbols[id].Replace("m7","m11").Replace("m9","m11"),cost=28};
            }
            foreach(var notes in DropOptions(id,file,sub))
                yield return new DropPath{notes=notes,label=sub?"C Db D Eb E F Gb G Ab A Bb B".Split(' ')[(root+1)%12]+"7b9":
                    BossaFlatNine(id)?symbols[id].Replace("7","7b9"):symbols[id]};
            yield break;
        }
        // Unaltered 13 is the no-natural-nine fallback. Pair b13 with
        // an altered ninth instead of placing it against the perfect fifth.
        foreach(int ninth in new[]{1,3,9}){
            if(!hasNext && ninth!=9)continue;
            foreach(int fifth in new[]{7,8}){
                if(ninth==9 && fifth==8)continue;
                int[] pcs={(root+ninth)%12,(root+4)%12,(root+fifth)%12,(root+10)%12};
                string suffix=ninth==9?"13":(ninth==1?"7b9":"7#9")+(fifth==8?"b13":"");
                foreach(var notes in DropOptions(id,file,false,pcs)){
                    int mask=0;
                    for(int j=0;j<4;j++){
                        int interval=(notes[j]-root+12)%12;
                        if(interval==1 || interval==3 || interval==8)mask|=1<<j;
                    }
                    yield return new DropPath{notes=notes,mask=mask,label=symbols[id].Replace("7",suffix),
                        cost=(ninth==9?21:ninth==3?2:0)+(fifth==8?-3:0)+
                            (notes[0]%12==(root+ninth)%12 || (fifth==8 && notes[0]%12==(root+8)%12)?14:0)};
                }
            }
        }
    }
    static IEnumerable<DropPath> LineOptions(int id,StyleFile file,bool sub,bool hasNext)
    {
        foreach(var option in ColorOptions(id,file,sub,hasNext)){
            double baseCost=option.cost;
            yield return option;
            // A doubled guide or fifth can carry the line into a tonic chord.
            if(sub || AlteredTop(id,false,option.notes[3]) || (bassHarmony[id]!=minor7 &&
                bassHarmony[id]!=major7 && bassHarmony[id]!=dominant7 && bassHarmony[id]!=flatNine))continue;
            var n=option.notes;
            for(int j=1;j<=2;j++){
                int cap=n[j]+12,degree=(cap-UpperRoot(id))%12;
                if(cap>file.chordHigh || cap-n[3]<2 || cap-n[3]>5 || cap-n[0]==13)continue;
                if(degree!=4 && degree!=7 && degree!=10 && degree!=11 &&
                   !(degree==3 && bassHarmony[id]==minor7))continue;
                yield return new DropPath{notes=n,label=option.label,mask=option.mask,cap=cap,cost=baseCost+46};
            }
        }
    }
    static bool AlteredTop(int id,bool sub,int pitch)
    {
        var quality=bassHarmony[id];
        if(!sub && quality!=dominant7 && quality!=flatNine && quality!=sharpNine &&
            quality!=augmented && quality!=gOverF)return false;
        int degree=(pitch-UpperRoot(id)-(sub?1:0)+12)%12;
        return degree==1 || degree==3 || degree==8;
    }
    static int GuideAbove(int id,bool sub,int[] n,int ceiling)
    {
        // Double the third or seventh above an exposed alteration.
        int pitch=n[1]+12;
        int degree=(pitch-UpperRoot(id)-(sub?1:0))%12;
        // A sharp ninth sits one semitone below the third. Use the fifth
        // instead of placing those two notes adjacent in the upper register.
        if(degree==4 && pitch-n[3]==1 && (n[2]-UpperRoot(id)-(sub?1:0))%12==7)
            pitch=n[2]+12;
        else if(degree!=4 && degree!=10)return 0;
        if(pitch>ceiling || pitch-n[3]<2 || pitch-n[3]>5)return 0;
        foreach(int note in n)if(pitch-note==13)return 0;
        return pitch;
    }
    static bool Resolves(DropPath from,int[] to)
    {
        for(int j=0;j<4;j++)
            if((from.mask&(1<<j))!=0 && Math.Abs(from.notes[j]-to[j])!=1)return false;
        return true;
    }
    static double RegisterCost(int[] n,int id,bool substitute,double target)
    {
        // Follow a phrase contour softly, leaving the voice-leading constraints intact.
        double cost=.24*Math.Abs(n[0]-52)+2.1*(n[3]-target)*(n[3]-target);
        // Keep color tones above the lower hand, especially when a ninth
        // below the third would form an exposed minor ninth.
        int color=substitute?(UpperRoot(id)+2)%12:
            PlainDiminished(id) || (BossaFlatNine(id) && bassHarmony[id]!=augmented)?-1:PianoColor(id);
        if(n[0]%12==color)cost+=14;
        if(n[1]-n[0]<5)cost+=5-n[1]+n[0];
        for(int i=0;i<3;i++)
            for(int j=i+1;j<4;j++)
                if(n[j]-n[i]==13)cost+=3500;
        return cost;
    }
    static double ConnectionCost(int[] from,int[] to)
    {
        double cost=0;
        for(int j=0;j<4;j++){
            // A shared pitch class an octave away is not a held key.
            if(Array.IndexOf(from,to[j])<0)cost+=16;
            int move=Math.Abs(from[j]-to[j]),excess=Math.Max(0,move-4);
            cost+=move+.15*move*move+450*excess*excess;
            if(j==3 && move>2)cost+=3*(move-2);
        }
        return cost;
    }
    static double GuideCost(int id,int target,int[] from,int[] to)
    {
        var quality=bassHarmony[id];
        if(quality!=dominant7 && quality!=gOverF && quality!=flatNine &&
           quality!=sharpNine && quality!=augmented)return 0;
        if((UpperRoot(id)+5)%12!=UpperRoot(target))return 0;
        // V -> I / i: the seventh descends to the third in the same voice.
        int seventh=(UpperRoot(id)+10)%12;
        int third=(chords[target][0]+Guide(target,3))%12;
        for(int j=0;j<4;j++)
            if(from[j]%12==seventh && to[j]%12==third && from[j]-to[j]>0 && from[j]-to[j]<=2)return 0;
        return 2400;
    }
    double MelodyCost(int[] notes,List<StyleFile.Event> line,int start,int end)
    {
        double total=0;
        foreach(var lead in theme.notes){
            if(lead.lane!=0)continue;
            double at=lead.time/theme.beat-FirstBeat,off=at+lead.lengthBeats;
            if(at>=line[end-1].end)break;
            if(off<=line[start].at)continue;
            for(int i=start;i<end;i++){
                double overlap=Math.Min(off,line[i].end)-Math.Max(at,line[i].at);
                if(overlap<=.001)continue;
                for(int j=0;j<4;j++){
                    int gap=Math.Abs(lead.pitch-notes[j]);
                    if(gap==1 || gap==13)total+=overlap*(j==3?36:24);
                }
            }
        }
        return total/(end-start);
    }
    DropPath[] PlanDrop2(int[] ids,bool[] subs,StyleFile file,List<StyleFile.Event> line)
    {
        var result=new DropPath[ids.Length];
        // Independent streams keep the rhythm and humanization stable.
        var contour=new Random(3011+backing.variation*7907);
        var colors=new Random(6131+backing.variation*6907);
        var inversions=new Random(8053+backing.variation*4903);
        // Four-bar phrases share endpoints and can rise, fall or stay in one register.
        var anchors=new double[BarCount/4+3];
        bool high=contour.Next(2)==1;
        for(int j=0;j<anchors.Length;j++){
            anchors[j]=high?contour.Next(68,73):contour.Next(61,66);
            if(contour.Next(4)!=0)high=!high;
        }
        var starts=new List<int>();
        var paths=new List<DropPath>();
        for(int i=0;i<ids.Length;){
            starts.Add(i);
            var next=new List<DropPath>();
            int startBar=(int)(line[i].at/4);
            int after=i+1;
            // Count actual attacks, including an anticipated chord on 4&.
            while(after<ids.Length && ids[after]==ids[i] && subs[after]==subs[i]
                && (int)(line[after].at/4)<=startBar+1)after++;
            int endBar=(int)(line[after-1].at/4);
            double phrase=line[i].at/16;
            int pos=(int)phrase;
            double target=anchors[pos]+(anchors[pos+1]-anchors[pos])*(phrase-pos);
            var preference=new Dictionary<int,double>();
            foreach(var option in LineOptions(ids[i],file,subs[i],after<ids.Length)){
                var n=option.notes;
                // Draw once per pitch-class set, then once per legal inversion.
                int set=0;
                foreach(int note in n)set|=1<<(note%12);
                double color;
                if(!preference.TryGetValue(set,out color))
                    preference[set]=color=colors.NextDouble()*60;
                double local=option.cost+RegisterCost(n,ids[i],subs[i],target)+MelodyCost(n,line,i,after)
                    +color+inversions.NextDouble()*26;
                // A group repeats its voicing on every attack. Only a single
                // passing hit may expose an alteration, never two in a row.
                option.alteredTop=AlteredTop(ids[i],subs[i],n[3]);
                if(option.alteredTop){
                    option.cap=GuideAbove(ids[i],subs[i],n,file.chordHigh);
                    if(option.cap>0){
                        option.alteredTop=false;
                        local+=8+Math.Abs(option.cap-target)*2;
                    }else{
                        if(after-i>1)continue;
                        local+=50;
                    }
                }
                if(AlteredTop(ids[i],subs[i],n[0]))local+=40;
                if(paths.Count==0){
                    option.topStartBar=startBar;
                    option.cost=local;
                    next.Add(option);
                    continue;
                }
                // Keep separate histories for a fresh top note and a held one.
                // Otherwise a cheap repeated pitch can eliminate the moving line.
                var choices=new Dictionary<int,DropPath>();
                foreach(var prev in paths){
                    if(prev.alteredTop && option.alteredTop)continue;
                    if(!Resolves(prev,n))continue;
                    double cost=prev.cost+ConnectionCost(prev.notes,n)+local;
                    if(!subs[i-1] && !subs[i])cost+=GuideCost(ids[i-1],ids[i],prev.notes,n);
                    int step=Math.Abs(prev.Top-option.Top);
                    if(step>2)cost+=(step-2)*(step-2)*5;
                    if(step>4)cost+=450*(step-4);
                    int since=step==0?prev.topStartBar:startBar;
                    if(step==0)cost+=10;
                    else if(step<=2)cost-=4;
                    // Retain a fallback for custom ranges with no other legal voicing.
                    if(endBar-since>=2)cost+=10000;
                    int key=Math.Max(since,endBar-1);
                    DropPath bestAtAge;
                    if(!choices.TryGetValue(key,out bestAtAge) || cost<bestAtAge.cost)
                        choices[key]=new DropPath{notes=n,mask=option.mask,label=option.label,
                            previous=prev,cost=cost,topStartBar=since,alteredTop=option.alteredTop,cap=option.cap};
                }
                next.AddRange(choices.Values);
            }
            i=after;
            if(next.Count==0)throw new FormatException("Drop 2 连接音域不足："+symbols[ids[i]]);
            paths=next;
        }
        if(paths.Count==0)return result;
        var best=paths[0];
        foreach(var path in paths)if(path.cost<best.cost)best=path;
        int end=ids.Length;
        for(int j=starts.Count-1;j>=0;j--){
            while(end>starts[j])result[--end]=best;
            best=best.previous;
        }
        return result;
    }
    // Restore the dropped seventh in its original octave as a soft inner voice.
    // Never double the altered ninth or displace the four planned lines.
    static bool FillSeventh(int id,bool sub,int[] notes)
    {
        int inner=notes[0]+12;
        if(notes[3]-notes[2]<6 || inner-notes[2]<2 || notes[3]-inner<2)return false;
        int root=(UpperRoot(id)+(sub?1:0))%12;
        int seventh=sub?(root+10)%12:(chords[id][0]+Guide(id,7))%12;
        int degree=(seventh-root+12)%12;
        return (degree==10 || degree==11) && inner%12==seventh;
    }
    // Record chord changes only at audible attacks, before individual key delays.
    List<double> bossaChanges;
    int lastHarmony=-1,lastSet=-1;
    void BossaAttack(double at,int id,int[] pitches,float volume)
    {
        if(volume<=0 || voicing.intensity<=0)return;
        int set=0;
        foreach(int note in pitches)set|=1<<(note%12);
        if(bossaChanges==null)bossaChanges=new List<double>();
        if(id!=lastHarmony || set!=lastSet)bossaChanges.Add(at);
        lastHarmony=id;
        lastSet=set;
    }
    // Open two-hand voicings: retain the planned colors, put the guide
    // tones in the left hand and spread the remaining notes above them.
    static int[] OpenPianoChord(int id,DropPath chord,int[] previous,Random rng)
    {
        int bass=chords[id][0],root=UpperRoot(id);
        int third=(bass+Guide(id,3))%12,seventh=(bass+Guide(id,7))%12;
        var colors=new List<int>();
        foreach(int n in chord.notes){
            int pc=n%12;
            if(pc!=root && pc!=third && pc!=seventh && !colors.Contains(pc))colors.Add(pc);
        }
        int[] best=null;
        double lowest=double.PositiveInfinity;
        int target=rng.Next(76,83);
        for(int a=48;a<=61;a++){
            if(a%12!=third && a%12!=seventh)continue;
            int b=a+((a%12==third?seventh:third)-a%12+12)%12;
            if(b-a>9)continue;
            // Double a guide in the upper hand. A diminished chord has just
            // one remaining color after the root is removed.
            foreach(int guide in new[]{third,seventh}){
                int[] upper=colors.Count==1?new[]{colors[0],third,seventh}:new[]{colors[0],colors[1],guide};
                Array.Sort(upper);
                for(int c=Math.Max(60,b+3);c<=76;c++){
                    int pos=Array.IndexOf(upper,c%12);
                    if(pos<0)continue;
                    int d=c+(upper[(pos+1)%3]-c%12+12)%12;
                    int e=d+(upper[(pos+2)%3]-d%12+12)%12;
                    if(e>84 || e-a<19 || e-c>12)continue;
                    var keys=new[]{a,b,c,d,e};
                    double cost=Math.Abs(e-target)*1.4+Math.Abs(a-54)*.7+Math.Abs(c-b-7)*.65;
                    if(AlteredTop(id,false,e))cost+=16;
                    for(int k=0;k<5;k++){
                        if(k>0 && keys[k]-keys[k-1]<3)cost+=6;
                        for(int j=0;j<k;j++)if(keys[k]-keys[j]==13)cost+=45;
                        if(previous!=null){
                            int delta=Math.Abs(keys[k]-previous[k]);
                            cost+=delta*.45+Math.Max(0,delta-5)*1.2;
                            if(Array.IndexOf(previous,keys[k])>=0)cost-=1.5;
                        }
                    }
                    if(cost<lowest){lowest=cost;best=keys;}
                }
            }
        }
        if(best==null)throw new FormatException("No open voicing for "+chord.label);
        return best;
    }

    void BossaPianoChords(StyleFile file,int first)
    {
        var bars=new List<StyleFile.Event>();
        var harmony=new int[BarCount];
        for(int bar=0;bar<BarCount;bar++){
            int at=4*bar;
            harmony[bar]=form[bar][0];
            double end=Math.Min(at+4,PhraseEnd(at));
            if(strums.Exists(h=>h.early && h.at==at+3.5 && (h.sub || h.id!=harmony[bar])))
                end=Math.Min(end,at+3.5);
            bars.Add(new StyleFile.Event{at=at,end=end});
        }
        var plan=PlanDrop2(harmony,new bool[BarCount],file,bars);
        var timing=new Random(613+backing.variation*971);
        var register=new Random(407+backing.variation*937);
        int[] keys=null;
        bossaChanges=new List<double>();
        for(int bar=0;bar<BarCount;bar++){
            var chord=plan[bar];
            keys=OpenPianoChord(harmony[bar],chord,keys,register);
            var phrase=bars[bar];
            var times=new double[keys.Length];
            var levels=new float[keys.Length];
            double sum=0,weight=0;
            for(int k=0;k<keys.Length;k++){
                // Independent finger offsets in seconds, with no pitch-order sweep.
                times[k]=timing.NextDouble()*file.touchMs*.001;
                levels[k]=(float)((1-.038*k)*(1+(2*timing.NextDouble()-1)*file.touchPercent*.01));
                if(AlteredTop(harmony[bar],false,keys[k]))levels[k]*=.82f;
                sum+=times[k]*levels[k];
                weight+=levels[k];
            }
            double center=sum/weight;
            bossaChanges.Add(phrase.at);
            if(phrase.end<phrase.at+4)bossaChanges.Add(phrase.end);
            for(int k=0;k<keys.Length;k++){
                Add(Voice.Piano,first+phrase.at,keys[k],Math.Min(1.25,phrase.end-phrase.at),
                    .033f*voicing.intensity*levels[k],track:2);
                var note=sounds[sounds.Count-1];
                note.touchOffset=times[k]-center;
#if STUDIO_PREVIEW
                note.gridAt=phrase.at;
                note.pianoChord=chord.label;
                note.rule=0;
#endif
                sounds[sounds.Count-1]=note;
            }
        }
    }
    void PianoPairs(StyleFile file,Random rhythm,int first)
    {
        var harmony=new Random(38177+backing.variation*137);
        var innerTouch=new Random(4919+backing.variation*151);
        var touch=new Random(9719+backing.variation*149);
        var line=new List<StyleFile.Event>(file.Sequence(file.chords,rhythm,BeatCount,0));
        var ids=new int[line.Count];
        var subs=new bool[line.Count];
        var anticipations=new bool[line.Count];
        for(int i=0;i<line.Count;i++){
            var e=line[i];
            int bar=(int)(e.at/4);
            int current=form[bar][(int)e.at%4];
            bool early=bar%2==0 && bar+1<BarCount && Math.Abs(e.hit.at-3.5)<.00001;
            // Keep the ordinary A-bar pickup. Guitar substitutions are only
            // eligible on beat 4 of B, before resolving into the next pair.
            bool canSub=NylonComp
                ? bar%2==1 && bar+1<BarCount && Math.Abs(e.at-(bar*4+3))<.00001
                : early;
            int target=early || canSub?form[bar+1][0]:current;
            bool sub=false;
            if(canSub && UpperRoot(target)!=UpperRoot(current) && i+1<line.Count){
                double next=line[i+1].at;
                int downbeat=(bar+1)*4;
                bool resolves=next>=downbeat && next<Math.Min(downbeat+2,PhraseEnd(downbeat));
                sub=resolves && harmony.NextDouble()<file.subChance/100.0;
            }
            ids[i]=early || sub?target:current;
            subs[i]=sub;
            anticipations[i]=early || sub;
        }
        if(NylonComp){
            for(int i=0;i<line.Count;i++){
                var e=line[i];
                strums.Add(new Strum{id=ids[i],at=e.at,length=(e.end-e.at)*.93,gain=e.hit.volume,
#if STUDIO_PREVIEW
                    rule=e.rule,
#endif
                    sub=subs[i],early=anticipations[i]});
            }
            GuitarLine(file,first);
            BossaPianoChords(file,first);
            return;
        }
        var plan=PlanDrop2(ids,subs,file,line);
        for(int i=0;i<line.Count;i++){
            var e=line[i];
            int[] notes=plan[i].notes;
            BossaAttack(e.at,ids[i],notes,e.hit.volume);
            // The slider controls the entire spread within one chord.
            int firstKey=sounds.Count;
            double weighted=0,weight=0;
            int[] order={0,1,2,3};
            for(int k=3;k>0;k--){int j=touch.Next(k+1),tmp=order[k];order[k]=order[j];order[j]=tmp;}
            bool fill=plan[i].cap>0 || FillSeventh(ids[i],subs[i],notes);
            for(int k=0;k<(fill?5:4);k++){
                bool inner=k==4;
                int pitch=inner?(plan[i].cap>0?plan[i].cap:notes[0]+12):notes[order[k]];
                var rng=inner?innerTouch:touch;
                double offset=inner?rng.NextDouble():k==0?0:(k-.5+.5*rng.NextDouble())/3;
                double delay=offset*file.touchMs/1000;
                float level=(inner?.70f:1f)*(float)(1+(2*rng.NextDouble()-1)*file.touchPercent*.01);
#if STUDIO_PREVIEW
                sourceRule=e.rule;
#endif
                if(inner && plan[i].cap>0)level*=1.3f;
                if(AlteredTop(ids[i],subs[i],pitch))level*=pitch==plan[i].Top?.76f:.87f;
                Add(Backing.Instruments[backing.instrument],first+e.at,pitch,(e.end-e.at)*.93,
                    .062f*e.hit.volume*voicing.intensity*level,track:2);
                int index=sounds.Count-1;
                var s=sounds[index];
                s.touchOffset=delay;
                weighted+=delay*s.gain;
                weight+=s.gain;
#if STUDIO_PREVIEW
                s.gridAt=e.at;
                s.pianoChord=plan[i].label;
                if(anticipations[i])s.earlyChord=s.pianoChord;
#endif
                sounds[index]=s;
            }
            // Center the chord by key strength, including any extra guide tone.
            double center=weight>0?weighted/weight:0;
            for(int key=firstKey;key<sounds.Count;key++){
                var note=sounds[key];
                note.touchOffset-=center;
                sounds[key]=note;
            }
        }
#if STUDIO_PREVIEW
        sourceRule=0;
#endif
    }
    void Accompany(int first)
    {
        for(int track=0;track<2;track++){
            bool drum=track==1;
            int index=drum?backing.drums:backing.comp;
            if(drum && index==Backing.BossaDrumIndex){BossaDrums(first);continue;}
            var file=StyleFile.Get(drum?Backing.DrumFiles[index]:Backing.CompFiles[index]);
            if(drum && file.splitKit){IndependentDrums(file,first);continue;}
            var rng=new Random(1789+track*501+backing.variation*113);
            if(!drum && file.pairedComp && (NylonComp || (backing.instrument==0 && backing.voicing==Voicing.Auto))){
                PianoPairs(file,rng,first);
                continue;
            }
            var patterns=drum?file.drums:file.chords;
            var history=drum?new StyleFile.DrumHistory():null;
            for(int start=0;start<BeatCount;){
                int end=!drum && file.pairedComp?BeatCount:PhraseEnd(start);
                foreach(var e in file.Sequence(patterns,rng,end-start,start,history)){
#if STUDIO_PREVIEW
                    sourceRule=e.rule;
#endif
                    if(drum){Drum(e.hit,first+e.at);continue;}
                    int bar=(int)((e.at+.00001)/4);
                    // A's last eighth anticipates B's downbeat harmony, without moving the attack.
                    bool anticipate=file.pairedComp && bar%2==0 && bar+1<BarCount
                        && Math.Abs(e.hit.at-3.5)<.00001;
                    var chord=anticipate?Chord(bar+1,0):Chord(bar,e.at-4*bar+.00001);
                    double onset=Math.Max(0,e.at-e.push);
                    if(file.pairedComp && backing.instrument==0)
                        BossaAttack(onset,anticipate?form[bar+1][0]:form[bar][(int)e.at%4],chord,e.hit.volume);
                    if(NylonComp){
                        strums.Add(new Strum{id=Array.IndexOf(chords,chord),at=onset,length=Math.Max(.05,(e.end-onset)*.93),
#if STUDIO_PREVIEW
                            rule=e.rule,
#endif
                            gain=e.hit.volume});
                    }else Comp(first+onset,chord,e.end-onset,e.hit.volume);
                }
                start=end;
            }
            if(!drum && NylonComp)GuitarLine(file,first);
        }
    }
}
