using System;
using System.Collections.Generic;

public enum Voice { Lead, Bass, Piano, Ride, Brush, Kick, Click, Rim, Bell, Guitar, Rhodes, Organ, Hat, Snare, Tom, Crash }
public enum Style { Swing=0, Bossa=2 }

public sealed partial class Arrangement
{
    public struct Sound
    {
#if STUDIO_PREVIEW
        public int rule,guitarString,fret,finger;
        public double writtenLength;
        public double? gridAt,scoreAt,scoreLength;
        public string earlyChord,pianoChord;
#endif
        public Voice voice;
        public int tail; // 0 common, 1 final swell, 2 loop only
        public string drumSample;
        public int pitch,track;
        public string ornament; // Audio-only piano attacks, never game targets.
        public double start, length;
        // Expressive timing in seconds. Never moves the chart or the pedal grid.
        public double touchOffset,graceDelay;
        public float gain;
    }
    public readonly List<Sound> sounds=new List<Sound>();
    public Chart chart {get; private set;}
    readonly Chart theme;
    readonly Style bass;
    public int DrumReverb {get;private set;}
    public bool DryVibes {get;private set;}
    public bool NylonComp=>Backing.Instruments[backing.instrument]==Voice.Guitar;
    public int PianoReverb {get;private set;}
    public int FirstBeat=>theme.firstBeat;
    public int BarCount=>theme.bars.Length;
    public int Variant=>backing.variation;
    public Arrangement AnotherTake(Style lead,int variant)
    {
        var setup=new Backing{comp=backing.comp,drums=backing.drums,instrument=backing.instrument,
            voicing=backing.voicing,pianoPedal=backing.pianoPedal,vibesPedal=backing.vibesPedal,variation=variant};
        var a=new Arrangement(theme,lead,bass,setup);
        a.ConcertEnding();
        return a;
    }
    public double SongEnd {get;private set;}
    int BeatCount=>4*BarCount;
    static readonly string[] symbols=("Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 C7 Fm7 Bb7 Eb7 "+
        "Bbm7 Abmaj7 Dbmaj7 G7 Cmaj7 D7b9 Gmaj7 E7#9 Am7 F#m7b5 B7 Emaj7 C7#5 Dbm7 Gb9 Bdim7 Eb9 Dm7 Fmaj7 Bm7b5 E7b9 A7b9 G9 G7b9 Cmaj9 Am9 Fdim7/C Bm7 E7 G7/F Em7b5 Dm7/G C6 Bb9 Bb6 B6 C69 Gb7 Gb7b5 Gbmaj7 Cb9 F#m7 D9 D7b5b9 C7b5b9 Dm7b5 Ebm7 Ab7").Split(' ');
    static readonly int[][] chords={
        new[]{36,51,58,62,67},new[]{41,51,57,60,67},new[]{34,50,57,60,65},
        new[]{39,50,55,57,62},new[]{33,48,55,60,63},new[]{38,48,54,57,64},
        new[]{31,46,53,57,62},new[]{36,46,52,57,62},new[]{41,48,51,56,63},
        new[]{34,50,56,60,65},new[]{39,49,55,60,65},
        new[]{34,37,41,44},new[]{32,36,39,43},new[]{37,41,44,48},new[]{31,35,38,41},
        new[]{36,40,43,47},new[]{38,42,45,48,51},new[]{31,35,38,42},new[]{40,44,47,50,55},
        new[]{33,36,40,43},new[]{30,33,36,40},new[]{35,39,42,45},new[]{40,44,47,51},
        new[]{36,40,44,46},new[]{37,40,44,47},new[]{30,34,37,40,44},new[]{35,38,41,44},new[]{39,43,46,49,53},
        new[]{38,53,57,60},
        new[]{41,53,57,60,64},
        new[]{35,50,53,57},
        new[]{40,53,56,59,62},
        new[]{33,49,52,55,58},
        new[]{31,50,53,57,59},
        new[]{31,50,53,56,59},
        new[]{36,52,55,59,62},
        new[]{33,48,52,55,59},
        new[]{36,53,56,59,62},
        new[]{35,50,54,57},
        new[]{40,52,56,59,62},
        new[]{41,50,55,59},
        new[]{40,52,55,58,62},
        new[]{31,48,50,53,57},
        new[]{36,52,55,57},
        new[]{34,50,53,56,60},
        new[]{34,50,53,55},
        new[]{35,51,54,56},
        new[]{36,52,55,57,62},
        new[]{30,46,49,52},new[]{30,46,48,52},new[]{30,46,49,53},
        new[]{35,51,54,57,61},new[]{30,45,49,52},new[]{38,54,57,60,64},
        new[]{38,54,56,60,63},new[]{36,52,54,58,61},
        new[]{38,50,53,56,60},new[]{39,54,58,61,65},new[]{32,48,51,54,58}
    };
    readonly int[][] form;
    Arrangement(Chart source)
    {
        theme=source;
        form=Array.ConvertAll(source.bars,ParseBar);
    }
    // Legacy charts separate equal halves with /. Explicit durations allow slash chords.
    static int[] ParseBar(string bar)
    {
        var parts=bar.Contains(":")?bar.Split(','):bar.Split('/');
        var result=new int[4];
        int pos=0;
        foreach(string part in parts){
            var spec=part.Split(':');
            int id=Array.IndexOf(symbols,spec[0]);
            int beats=spec.Length==2?int.Parse(spec[1]):4/parts.Length;
            if(id<0 || beats<1 || pos+beats>4)throw new FormatException("Invalid bar "+bar);
            while(beats-->0)result[pos++]=id;
        }
        if(pos!=4)throw new FormatException("Incomplete bar "+bar);
        return result;
    }
    public bool ChangesOnFour(int bar)=>bar>=0 && form[bar][3]!=form[bar][2];
    int[] Chord(int bar,double pos)
    {
        return chords[form[bar][Math.Min(3,(int)pos)]];
    }
    void Add(Voice voice,double beat,int pitch,double length,float gain,int lane=-1,bool gold=false,int track=3,string drumSample=null)
    {
        double start=beat*chart.beat;
        sounds.Add(new Sound{
#if STUDIO_PREVIEW
            rule=sourceRule,
#endif
            voice=voice,drumSample=drumSample,pitch=pitch,start=start,length=length*chart.beat,gain=gain,track=lane>=0?lane:track});
        if(lane>=0) chart.notes.Add(new Chart.Note{time=start,pitch=pitch,lane=lane,gold=gold});
    }
    public Arrangement(Chart source,Style lead,Style bassStyle,Backing setup,Chart previous=null
    ):this(source)
    {
        bass=bassStyle;
        backing=setup;
        var compStyle=StyleFile.Get(Backing.CompFiles[backing.comp]);
        bool swingComp=Backing.CompFiles[setup.comp].StartsWith("swing",StringComparison.Ordinal);
        voicing=new Voicing(backing.voicing,compStyle);
        chart=new Chart(theme.beat,FirstBeat+BeatCount+1,previous);
        for(int i=0;i<4;i++) Add(Voice.Click,i,76,.25f,i==0?.32f:.19f);
        var settings=Performance.Load();
        double offbeat=swingComp ? .5+(compStyle.compSwing-.5)*settings.melodySwing/100 : .5;
        Theme(StyleFile.Intensity(settings.vibesDynamics),offbeat,swingComp,swingComp ? settings.melodySyncopation : 0);
        if(swingComp)DecorateLead(settings,offbeat);
        PlayBass(FirstBeat);
        Accompany(FirstBeat);
        chart.notes.Sort((a,b)=>a.time.CompareTo(b.time));
        sounds.Sort((a,b)=>a.start.CompareTo(b.start));
#if !STUDIO_PREVIEW
        BassTouch();
#endif
        PianoReverb=settings.pianoReverb;
        DrumReverb=settings.drumReverb;
#if !STUDIO_PREVIEW
        // Studio applies these same levels on live buses so edits don't restart playback.
        if(settings.drumLevels!=null)for(int i=0;i<sounds.Count;i++){
            var hit=sounds[i];
            int part=DrumPart(hit);
            if(part<0)continue;
            hit.gain*=settings.drumLevels[part]*.01f;
            sounds[i]=hit;
        }
#endif
        var piano=swingComp?new PedalTrack():(setup.pianoPedal??Pedal(settings.pianoPedal,true));
        var vibes=setup.vibesPedal??Pedal(settings.vibesPedal);
        DryVibes=setup.vibesPedal==null && settings.vibesPedal=="off";
#if STUDIO_PREVIEW
        KeyboardPedal=piano;
#endif
        ApplyPedals(piano,vibes,StyleFile.Intensity(settings.melodyIntensity),settings.pianoPedal=="chord");
        if(Backing.Instruments[setup.instrument]==Voice.Piano || NylonComp)
            FitPianoUnderLead(compStyle,swingComp);
        if(swingComp && Backing.Instruments[setup.instrument]==Voice.Piano)
            SwingPianoTouch(compStyle);
    }
#if STUDIO_PREVIEW
    public PedalTrack KeyboardPedal {get;private set;}
#endif
    // Stable order in Performance.json. Append new channels at the end.
    public static readonly string[] DrumLabels={"Kick · 底鼓","Snare · 军鼓","Rim · 边击","Hat · 踩镲",
        "Ride · 叮叮镲","Crash · 吊镲","Brush · 轻拂","Tap · 刷击","Tom · 高","Tom · 中","Tom · 低"};
    public static int DrumPart(Sound hit)
    {
        if(hit.track!=3)return -1;
        string name=hit.drumSample??"";
        if(name.StartsWith("HH"))return 3;
        if(name.StartsWith("BrushTap") || name=="BrushAccent")return 7;
        switch(hit.voice){
            case Voice.Kick:return 0;
            case Voice.Snare:return 1;
            case Voice.Rim:return 2;
            case Voice.Hat:return 3;
            case Voice.Ride:return 4;
            case Voice.Crash:return 5;
            case Voice.Brush:return 6;
            case Voice.Tom:return name.StartsWith("Tom2")?8:name.StartsWith("Tom4")?10:9;
            default:return -1;
        }
    }
    [Serializable] public sealed class Performance
    {
        public int version,melodyIntensity,pianoReverb,drumReverb,vibesDynamics,melodySwing,melodySyncopation,melodyGrace,melodyGhost;
        public string pianoPedal,vibesPedal;
        public int[] drumLevels;
        public static Performance Load()
        {
#if STUDIO_PREVIEW
            string json=Preview.Files["Performance.json"];
#else
            string json=System.IO.File.ReadAllText(System.IO.Path.Combine(StyleFile.Folder,"Performance.json"));
#endif
            var p=StyleFile.Read<Performance>(json);
            if(p.version!=2)throw new FormatException("请更新踏板配置 Performance.json");
            StyleFile.Intensity(p.melodyIntensity);
            if(p.melodyGrace<0 || p.melodyGrace>300 || p.melodyGhost<0 || p.melodyGhost>300)
                throw new FormatException("旋律装饰音和鬼音范围 0–300%");
            if(p.melodySwing<0 || p.melodySwing>100)throw new FormatException("旋律 Swing 范围 0–100%");
            if(p.melodySyncopation<0 || p.melodySyncopation>2)throw new FormatException("旋律切分须为 0、1 或 2");
            if(p.drumLevels!=null && (p.drumLevels.Length!=DrumLabels.Length ||
                Array.Exists(p.drumLevels,n=>n<0 || n>200)))
                throw new FormatException("请检查鼓件音量，范围 0–200%");
            if(p.drumReverb<0 || p.drumReverb>100)throw new FormatException("鼓组混响范围 0–100%");
            if(p.pianoReverb<0 || p.pianoReverb>100)throw new FormatException("钢琴混响范围 0–100%");
            return p;
        }
    }
    // Studio calls this after its optional walking-bass replacement.
    public void BassTouch()
    {
        var rng=new Random(4099+backing.variation*6271);
        for(int i=0;i<sounds.Count;i++){
            var s=sounds[i];
            if(s.voice!=Voice.Bass)continue;
            // Triangular distributions keep most attacks close to the beat.
            s.touchOffset=(rng.NextDouble()-rng.NextDouble())*.005;
            s.gain*=(float)(1+(rng.NextDouble()-rng.NextDouble())*.06);
            sounds[i]=s;
        }
    }
    PedalTrack Pedal(string mode,bool piano=false)
    {
        var pedal=new PedalTrack();
        if(mode=="off")return pedal;
        int pickup=Math.Min(0,4-FirstBeat);
        if(mode=="hold")return pedal.Hold(pickup,BeatCount);
        if(mode!="chord" && mode!="bar")throw new FormatException("踏板模式须为 off、chord、bar 或 hold");
        if(piano && mode=="chord" && bossaChanges!=null){
            for(int i=0;i<bossaChanges.Count;i++){
                double at=bossaChanges[i];
                double end=i+1<bossaChanges.Count?bossaChanges[i+1]:BeatCount;
                pedal.Hold(at+Math.Min(.02,(end-at)*.5),end);
            }
            return pedal;
        }
        if(pickup<0)pedal.Hold(pickup,0);
        for(int beat=0;beat<BeatCount;){
            int end=mode=="chord"?PhraseEnd(beat):beat+4;
            // Clear the old harmony before re-engaging just after the new downbeat.
            pedal.Hold(beat+(beat==pickup?0:.02),end);
            beat=end;
        }
        return pedal;
    }
    void ApplyPedals(PedalTrack piano,PedalTrack vibes,float melodyIntensity,bool chordMode)
    {
        var next=new Dictionary<int,double>();
        int boundary=bossaChanges==null?0:bossaChanges.Count;
        bool followAttacks=bossaChanges!=null && backing.pianoPedal==null && chordMode;
        for(int i=sounds.Count-1;i>=0;i--){
            var s=sounds[i];
            if(s.voice!=Voice.Bell && s.voice!=Voice.Piano)continue;
#if STUDIO_PREVIEW
            if(s.writtenLength==0)s.writtenLength=s.length;
#endif
            if(s.track==0)s.gain*=melodyIntensity;
            if(s.gain>0 && s.ornament==null){
                var pedal=s.track==0 || s.voice==Voice.Bell?vibes:piano;
                double off=(s.start+s.length)/chart.beat-FirstBeat;
                // A delayed key release must never get caught by the next chord's pedal.
                if(followAttacks && s.voice==Voice.Piano && s.track==2){
                    double onset=s.start/chart.beat-FirstBeat;
                    while(boundary>0 && bossaChanges[boundary-1]>onset+1e-7)boundary--;
                    double limit=boundary==bossaChanges.Count?BeatCount:bossaChanges[boundary];
                    if(off>limit){
                        off=limit;
                        s.length=(FirstBeat+limit)*chart.beat-s.start;
                    }
                }
                double lifted=Math.Min(BeatCount,pedal.Release(off));
                int key=128*s.track+s.pitch;
                if(lifted>off+1e-7){
                    double until=(FirstBeat+lifted)*chart.beat;
                    double hit;
                    if(next.TryGetValue(key,out hit) && hit>s.start)until=Math.Min(until,hit);
                    s.length=Math.Max(s.length,until-s.start);
                }
                next[key]=s.start;
            }
            sounds[i]=s;
        }
    }
    // The performed lead is also the reference for register and attack spacing.
    readonly List<Sound> leadLine=new List<Sound>();
    // Use written durations, never the 2/3-beat Swing key release.
    public static bool IsTripletValue(double beats)
    {
        double sixths=beats*6;
        return Math.Abs(sixths-Math.Round(sixths))<1e-5 && Math.Round(sixths)%3!=0;
    }
    void Theme(float depth,double offbeat,bool swing,int mode)
    {
        var melody=theme.notes;
        if(melody.Count==0)return;
        var rng=new Random(7319+backing.variation*3571);
        var levels=new double[melody.Count];
        double energy=0;
        // Group connected notes up to a rest, a long sustain or two bars.
        for(int start=0;start<melody.Count;){
            int end=start+1;
            while(end<melody.Count){
                var prev=melody[end-1];
                double gap=(melody[end].time-prev.time)/theme.beat-prev.lengthBeats;
                if(gap>.2 || prev.lengthBeats>=2 ||
                   (melody[end].time-melody[start].time)/theme.beat>=7.99999)break;
                end++;
            }
            double peak=.45+.2*rng.NextDouble();
            int repeats=0;
            for(int i=start;i<end;i++){
                var n=melody[i];
                double phase=(double)(i-start)/Math.Max(1,end-start-1);
                double arc=1-Math.Abs(phase-peak)/(phase<peak?peak:1-peak);
                double db=end-start<3?0:1.8*arc-.85;
                if(i==start)db+=1.05;
                if(i==end-1 && i!=start)db-=.55;
                if(n.lengthBeats<.75)db-=.55;
                else if(n.lengthBeats>=1.5)db+=.7;
                if(i>start){
                    int step=n.pitch-melody[i-1].pitch;
                    repeats=step==0?repeats+1:0;
                    db+=step==0?(repeats%2==1?-1.35:-.35):Math.Sign(step)*.35;
                }
                db+=(rng.NextDouble()-rng.NextDouble())*.45;
                levels[i]=Math.Pow(10,depth*Math.Max(-3,Math.Min(2.5,db))/20);
                energy+=levels[i]*levels[i];
            }
            start=end;
        }
        // Preserve the original RMS of the strike gains, independently of the mixer.
        // Target a middle-forte C5 strike (velocity 90) before mixer gain.
        double scale=(.062*90/78)*Math.Sqrt(melody.Count/energy);
        // Remove dots on the straight grid first. Consecutive dotted quarters
        // each take one beat. A rest or the next unrelated attack resets the shift.
        double[] grid=melody.ConvertAll(n=>n.time/theme.beat).ToArray();
        bool syncopate=mode!=0;
        var undotted=new bool[grid.Length];
        if(syncopate)for(int i=0;i+1<grid.Length;i++){
            if(melody[i].lengthBeats!=1.5 ||
               Math.Abs((melody[i+1].time-melody[i].time)/theme.beat-1.5)>1e-6)continue;
            undotted[i]=true;
            grid[i+1]=grid[i]+1;
        }
        // Only sustained notes on beat four after dot removal move to the offbeat.
        if(mode==2)for(int i=0;i<grid.Length;i++){
            double pos=grid[i]-FirstBeat;
            int tick=(int)Math.Round(pos);
            if(melody[i].lengthBeats<2 || Math.Abs(pos-tick)>1e-6 || (tick+4)%4!=3 ||
               ChangesOnFour((tick-3)/4) ||
               IsTripletValue(melody[i].lengthBeats) ||
               (i>0 && IsTripletValue(melody[i-1].lengthBeats)) ||
               (i+1<grid.Length && grid[i+1]<=grid[i]+.5+1e-6))continue;
            grid[i]+=.5;
        }
        // Anticipate connected barlines only. A written rest
        // starts a new phrase. Do not move a de-dotted target a second time.
        if(syncopate)for(int i=1;i<grid.Length;i++){
            var prev=melody[i-1];
            double at=melody[i].time/theme.beat;
            if(IsTripletValue(prev.lengthBeats) || Math.Abs(at-FirstBeat-4*Math.Round((at-FirstBeat)/4))>1e-6 ||
               Math.Abs(prev.time/theme.beat+prev.lengthBeats-at)>1e-6 ||
               Math.Abs(grid[i]-at)>1e-6 || at-.5<=grid[i-1]+1e-6)continue;
            grid[i]=at-.5;
        }
        double Performed(double t)=>Math.Abs(t-Math.Floor(t)-.5)<1e-6 ? t+(offbeat-.5) : t;
        for(int i=0;i<melody.Count;i++){
            var n=melody[i];
            double at=n.time/theme.beat,start=Performed(grid[i]);
            double duration=undotted[i]?1:n.lengthBeats;
            double end=grid[i]+duration;
            if(i+1<grid.Length)end=Math.Min(end,grid[i+1]);
            double length=Performed(end)-start;
            // Articulation changes key-up only. The notation keeps the full value.
            if(swing && duration==1)
                length=Math.Min(length,Math.Abs(grid[i]-at)>1e-6 ? .5 : 2.0/3);
            Add(Voice.Piano,start,n.pitch,length,(float)(scale*levels[i]),0,n.gold);

#if STUDIO_PREVIEW
            var note=sounds[sounds.Count-1];
            note.scoreAt=grid[i]-FirstBeat;
            note.scoreLength=end-grid[i];
            note.writtenLength=n.lengthBeats*theme.beat;
            if(start!=at)note.gridAt=at-FirstBeat;
            sounds[sounds.Count-1]=note;
#endif
            leadLine.Add(sounds[sounds.Count-1]);
        }
    }
    int LowerChordThird(int pitch,int pos)
    {
        int id=form[pos/4][pos%4];
        var h=bassHarmony[id];
        int pc=(pitch-chords[id][0]+120)%12;
        int degree=Array.IndexOf(h.degrees,pc);
        if(degree<0 || h.degrees.Length!=7)return -1;
        int lower=h.degrees[(degree+5)%7];
        int gap=(pc-lower+12)%12;
        if(gap!=3 && gap!=4)return -1;
        if(lower!=0 && lower!=h.triad[0] && lower!=h.triad[1] && lower!=h.guide)return -1;
        return pitch-gap;
    }
    void DecorateLead(Performance settings,double offbeat)
    {
        double beat=theme.beat;
        var rng=new Random(314159+Variant*7211);
        var played=leadLine.ToArray();
        int first=sounds.Count-played.Length;
        // Density controls both spacing and probability, never forcing every eligible attack.
        double Chance(int d)=>d<=60 ? d*.009 : .54+(d-60)*.0012;
        var candidates=new List<(double rank,double at,int index,int pitch)>();
        double graceGap=6/Math.Max(1,settings.melodyGrace/100.0);
        double ghostGap=Math.Max(1,5-.02*Math.Max(0,settings.melodyGhost-100));
        double separation=Math.Max(.55,1.2-.004*Math.Max(0,settings.melodyGhost-100));
        for(int i=1;i<played.Length;i++){
            var a=played[i-1];
            var b=played[i];
            var prev=theme.notes[i-1];
            var n=theme.notes[i];
            double graceRoll=rng.NextDouble(),ghostRoll=rng.NextDouble();
            double graceRank=rng.NextDouble(),ghostRank=rng.NextDouble();
            double at=b.start/beat-FirstBeat,from=a.start/beat-FirstBeat;
            if(from<-.00001 || at>=BeatCount || IsTripletValue(prev.lengthBeats) ||
               IsTripletValue(n.lengthBeats) || (i>1 && IsTripletValue(theme.notes[i-2].lengthBeats)) ||
               Math.Abs(n.time-prev.time-prev.lengthBeats*beat)>1e-5)continue;
            int pos=Math.Min(BeatCount-1,(int)Math.Floor(n.time/beat-FirstBeat+1e-6));
            int id=form[pos/4][pos%4];
            int pc=(n.pitch-chords[id][0]+120)%12;
            bool third=pc==Guide(id,3)%12;
            bool chordTone=pc==0 || pc==Guide(id,5)%12 || pc==Guide(id,7)%12 || pc==Guide(id,9)%12;
            double weight=third ? 1 : n.lengthBeats>=1.5 ? .9 : .58;
            if((third || chordTone) && n.lengthBeats>=1 && at-from>=.49 &&
               a.pitch!=b.pitch && a.pitch!=b.pitch-1 && graceRoll<Chance(settings.melodyGrace)*weight)
                candidates.Add((graceRank,at,i,0));
            if(Math.Abs(from-Math.Round(from))<1e-5 && Math.Abs(at-from-1)<1e-5 &&
               ghostRoll<Chance(settings.melodyGhost)){
                int pitch=LowerChordThird(a.pitch,(int)Math.Round(from));
                if(pitch>=0)candidates.Add((ghostRank,from+offbeat,i,pitch));
            }
        }
        // Resolve conflicts in shuffled order, so early notes do not always win.
        candidates.Sort((x,y)=>x.rank.CompareTo(y.rank));
        var chosen=new List<(double at,bool ghost)>();
        foreach(var c in candidates){
            bool ghost=c.pitch!=0;
            if(chosen.Exists(x=>Math.Abs(x.at-c.at)+1e-6 <
               (ghost!=x.ghost ? separation : ghost ? ghostGap : graceGap)))continue;
            chosen.Add((c.at,ghost));
            int i=c.index;
            var a=played[i-1];
            var b=played[i];
            double at=c.at,from=a.start/beat-FirstBeat;
            if(!ghost){
                double shape=rng.NextDouble(),speed=rng.NextDouble();
                bool pair=shape<.46 && a.pitch!=b.pitch-2 && at-from>=.64;
                double step=Math.Min(beat*.11,(pair ? .031 : .038)+speed*.008);
                // Keep the gain-weighted attack centre on the performed Swing grid.
                double inner=pair ? .49 : .52,outer=pair ? .36 : 0;
                double delay=step*(inner+2*outer)/(1+inner+outer);

                for(int j=pair?2:1;j>=1;j--){
                    var g=new Sound{track=0,voice=Voice.Piano,ornament="grace",
                        start=b.start+delay-j*step,length=step*.9,pitch=b.pitch-j,
                        gain=(float)(b.gain*(j==2?outer:inner))};
                    sounds.Add(g);
                    leadLine.Add(g);
                }
                b.start+=delay;
                b.length-=delay;
                b.graceDelay=delay;
                chart.notes[i].time=b.start;
                sounds[first+i]=leadLine[i]=b;
            }else{
                int pitch=c.pitch;
                var g=new Sound{track=0,voice=Voice.Piano,ornament="ghost",
                    start=a.start+offbeat*beat,length=Math.Min(.052,.105*beat),
                    pitch=pitch,gain=a.gain*.4f};

#if STUDIO_PREVIEW
                g.scoreAt=from+.5;
                g.scoreLength=.5;
#endif
                sounds.Add(g);
                leadLine.Add(g);
            }
        }
        leadLine.Sort((a,b)=>a.start.CompareTo(b.start));
    }
    // Prepare both endings so the player can choose at the last bar without rerendering.
    public void ConcertEnding()
    {
        if(SongEnd>0)return;
        double beat=chart.beat;
        SongEnd=(FirstBeat+BeatCount)*beat;
        double finalBar=SongEnd-4*beat,release=SongEnd+.65;
        bool brush=sounds.Exists(s=>s.drumSample!=null && s.drumSample.StartsWith("BrushSweep"));
        var strikes=new Dictionary<Voice,double>();
        foreach(var s in sounds){
            if(s.track!=2 || s.gain<=0)continue;
            double t;
            if(!strikes.TryGetValue(s.voice,out t) || t<finalBar-.0001 && s.start>t)
                strikes[s.voice]=s.start;
        }
        double bassAt=sounds.FindLast(s=>s.track==1 && s.start<=finalBar+.0001).start;
        int lastLead=sounds.FindLastIndex(s=>s.track==0);
        for(int i=0;i<sounds.Count;i++){
            var s=sounds[i];
            if(s.track==3 && s.start>=finalBar-.0001)s.tail=2;
            if(s.track==1 && s.start>bassAt+.0001)s.gain=0;
            double chordAt;
            bool comp=s.track==2 && strikes.TryGetValue(s.voice,out chordAt);
            if(comp && s.start>strikes[s.voice]+.025)s.gain=0;
            if((i==lastLead && !theme.writtenEnd) || s.track==1 && s.start==bassAt ||
                comp && Math.Abs(s.start-strikes[s.voice])<=.025){
                s.length=release-s.start;
#if STUDIO_PREVIEW
                if(s.track!=0)s.writtenLength=s.length;
#endif
            }
            sounds[i]=s;
        }
        sounds.RemoveAll(s=>s.gain==0 && (s.track==1 || s.track==2));
        // Holding the last melody over the coda can change the remaining space.
        FitPianoUnderLead(StyleFile.Get(Backing.CompFiles[backing.comp]));
        chart.notes.RemoveAll(n=>n.lane==1 && n.time>bassAt+.0001);
        int mark=sounds.Count;
        Add(Voice.Crash,FirstBeat+BeatCount-4,0,4.2/beat,.066f,drumSample:"BrushSwell");
        bool bossa=backing.drums==Backing.BossaDrumIndex;
        int origin=FirstBeat+BeatCount;
        for(int i=0;i<8;i++){
            double at=origin+i/2+(i%2==0?0:bossa?.5:2.0/3);
            if(bossa || i%2==0 || i%4==3)
                JazzKitHit(new StyleFile.Hit{part="Ride_Cymbal_1",length=.5,volume=i%2==0?.65f:.42f},at,brush);
            if(i==2 || i==6)Drum(new StyleFile.Hit{part="Pedal_Hi-Hat",length=.5,volume=.86f},at);
            if(i==0 || bossa && (i==3 || i==4 || i==7))
                Drum(new StyleFile.Hit{part="Acoustic_Bass_Drum",length=.5,volume=i==0?.82f:.56f},at);
        }
        string grid=bossa?"--r---g-r--sh-l-":"--sS--gsh-mS";
        for(int i=0;i<grid.Length;i++){
            char c=grid[i];
            if(c=='-')continue;
            string part=c=='r'?"Side_Stick":c=='h'?"Hi-Mid_Tom":c=='m'?"Low_Tom":c=='l'?"Low_Floor_Tom":"Acoustic_Snare";
            JazzKitHit(new StyleFile.Hit{part=part,length=.25,volume=c=='g'?.18f:c=='S'?.85f:.62f},
                origin+4.0*i/grid.Length,brush);
        }
#if !STUDIO_PREVIEW
        var levels=Performance.Load().drumLevels;
#endif
        for(int i=mark;i<sounds.Count;i++){
            var hit=sounds[i];
            hit.tail=i==mark?1:2;
#if !STUDIO_PREVIEW
            if(levels!=null)hit.gain*=levels[DrumPart(hit)]*.01f;
#endif
            sounds[i]=hit;
        }
        sounds.Sort((a,b)=>a.start.CompareTo(b.start));
    }
    // Retain a half-open window and give audio and chart the same four-beat lead-in.
    public static Arrangement Practice(Chart theme,bool intro,Style lead,Style bass,
        int firstBar,int lastBar,Backing setup)
    {
        var a=new Arrangement(theme,lead,bass,setup);
        int from=firstBar==1?4:a.FirstBeat+4*(firstBar-1);
        int to=intro?a.FirstBeat:a.FirstBeat+4*lastBar;
        if(intro) from=4;
        double beat=a.chart.beat;
        double lo=from*beat-.00001,hi=to*beat-.00001,shift=(from-4)*beat;
        var clip=new Chart(beat,to-from+5,null);
        foreach(var n in a.chart.notes)
            if(n.time>=lo && n.time<hi){
                n.time-=shift;
                clip.notes.Add(n);
            }
        a.chart=clip;
        a.sounds.RemoveAll(s=>s.voice!=Voice.Click && (s.start<lo || s.start>=hi));
        for(int i=0;i<a.sounds.Count;i++){
            var s=a.sounds[i];
            if(s.voice==Voice.Click) continue;
            s.start-=shift;
            s.length=Math.Min(s.length,clip.duration-s.start-.12);
            a.sounds[i]=s;
        }
        return a;
    }
    // Reuse the opening two bars of this performance under the choice menu.
    public void LoopBacking()
    {
        double lo=FirstBeat*chart.beat,hi=lo+8*chart.beat;
        sounds.RemoveAll(s=>s.track==0 || s.voice==Voice.Click || s.start<lo || s.start>=hi);
        for(int i=0;i<sounds.Count;i++){
            var s=sounds[i];
            s.length=Math.Min(s.length,hi-s.start);
            s.start-=lo;
            sounds[i]=s;
        }
        chart=new Chart(chart.beat,8,null);
    }
}
