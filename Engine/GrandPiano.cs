using System;
using System.IO;
using System.Collections.Generic;

// One sample every minor third, 16 recorded velocities, plus key and string releases.
// Game and Studio use the same note renderer. No external player or plugin required.
public sealed class GrandPiano : IDisposable
{
    public const int Rate=44100;
    // Leave headroom for four note jazz voicings and overlapping releases.
    public const float Gain=.125f;
    readonly BinaryReader bank;
    readonly Dictionary<int,long> offsets=new Dictionary<int,long>();
    readonly bool nylon;
    public GrandPiano(string path,bool nylon=false)
    {
        this.nylon=nylon;
        bank=new BinaryReader(File.OpenRead(path));
        try{
            int count=nylon?48:591;
            if(bank.ReadInt32()!=(nylon?2:1) || bank.ReadInt32()!=Rate || bank.ReadInt32()!=count)
                throw new InvalidDataException("Grand piano header");
            for(int i=0;i<count;i++){
                int key=bank.ReadInt32();
                offsets.Add(key,bank.BaseStream.Position);
                int length=bank.ReadInt32();
                if(length<4 || length>Rate*16 || length%(nylon?2:4)!=0) throw new InvalidDataException("Grand piano sample");
                bank.BaseStream.Seek(length,SeekOrigin.Current);
            }
            if(bank.BaseStream.Position!=bank.BaseStream.Length) throw new InvalidDataException("Grand piano size");
        }catch{bank.Dispose();throw;}
    }
    public void Dispose(){bank.Dispose();}
    short[] Sample(int key,int frames)
    {
        bank.BaseStream.Position=offsets[key];
        int size=Math.Min(bank.ReadInt32(),frames*4);
        var data=new short[size/2];
        Buffer.BlockCopy(bank.ReadBytes(size),0,data,0,size);
        return data;
    }
    public static int Velocity(Arrangement.Sound s)
    {
        // V127 maps to a medium jazz touch. Preserve the two-note compensation.
        return Math.Max(0,Math.Min(127,(int)Math.Round(s.gain*78/.062)));
    }
    public static long Key(Arrangement.Sound s)
    {
        return ((long)Math.Round(s.length*Rate)<<16) | ((long)s.pitch<<8) | (uint)Velocity(s);
    }
    static void Mix(float[] output,short[] input,int start,int release,double step,float gain,float decay)
    {
        double position=0;
        for(int f=start;f<output.Length/2;f++,position+=step){
            int a=(int)position*2;
            if(a+3>=input.Length) break;
            float frac=(float)(position-(a>>1));
            if(f>=release) gain*=decay;
            float level=gain;
            if(start>0 && f-start<96) level*=(f-start)/96f;
            if(input.Length-a<384) level*=(input.Length-a-2)/382f;
            output[2*f]+=level*(input[a]+frac*(input[a+2]-input[a]));
            output[2*f+1]+=level*(input[a+1]+frac*(input[a+3]-input[a+1]));
        }
    }
    // FreePats nylon: one mono pluck per sampled key. Missing semitones
    // use the higher neighbour, as in the source SFZ.
    float[] Pluck(Arrangement.Sound s)
    {
        int root=Math.Max(31,Math.Min(84,s.pitch));
        while(!offsets.ContainsKey(root))root++;
        double step=Math.Pow(2,(s.pitch-root)/12.0);
        int release=(int)Math.Round(Math.Min(1.85,s.length)*Rate);
        int frames=release+Rate/7;
        var pcm=Sample(root,(int)(frames*step/2)+2);
        var output=new float[frames*2];
        double level=Velocity(s)*.062/78*17/32768.0;
        double decay=Math.Exp(-1.0/(Rate*.026));
        for(int i=0;i<frames;i++){
            double pos=i*step;
            int j=(int)pos;
            if(j+1>=pcm.Length)break;
            if(i>=release)level*=decay;
            double value=level*(pcm[j]+(pcm[j+1]-pcm[j])*(pos-j));
            output[i*2]=output[i*2+1]=(float)(value*Math.Min(1,(frames-i)/128.0));
        }
        return output;
    }
    public float[] Note(Arrangement.Sound s)
    {
        if(nylon)return Pluck(s);
        int pitch=Math.Max(21,Math.Min(108,s.pitch));
        int root=((pitch+1)/3)*3;
        double step=Math.Pow(2,(pitch-root)/12.0);
        int v=Velocity(s),layer=1+v/8;
        // The strike bank ends by 3.6 seconds. Never allocate a song-length
        // cache entry or trigger a detached release after the sample has faded.
        int off=(int)Math.Round(Math.Min(4,s.length)*Rate);
        int frames=off+Rate/2;
        var samples=new float[frames*2];
        if(v==0) return samples;
        var strike=Sample(root*100+layer,(int)(frames*step)+2);
        // Smooth differences between microphones' hot spots without flattening dynamics.
        double energy=0;
        int window=Math.Min(strike.Length,Rate/2);
        for(int i=0;i<window;i++) energy+=(double)strike[i]*strike[i];
        double rms=Math.Sqrt(energy/window)/32768;
        double target=.12*Math.Pow(v/78.0,1.2);
        float trim=(float)Math.Min(1.7,Math.Pow(target/Math.Max(.0001,rms),.65));
        float decay=(float)Math.Exp(-1/(Rate*(pitch>=89?.26:.058+.043*Math.Max(0,66-pitch)/45)));
        Mix(samples,strike,0,off,step,trim/32768,decay);
        if(pitch<89 && off*step*2<strike.Length){
            // On key-up damp the speaking string and add real release resonances.
            float strength=(float)(Math.Sqrt(v/78.0)*Math.Exp(-.55*s.length))/32768;
            Mix(samples,Sample(root*100+17,Rate*2),off,frames,step,strength*.48f,1);
            Mix(samples,Sample(pitch*100,Rate),off,frames,1,strength*.022f,1);
        }
        for(int i=0;i<256;i++){
            samples[2*i]*=i/256f;
            samples[2*i+1]*=i/256f;
        }
        for(int i=0;i<4410;i++){
            int end=samples.Length-2-2*i;
            samples[end]*=i/4410f;
            samples[end+1]*=i/4410f;
        }
        return samples;
    }
    // Stereo linked 4:1 compressor. A 6 dB knee and a smoothed gain
    // preserve the waveform, including the decay of quieter chords.
    public static void Compress(float[] mix)
    {
        double attack=Math.Exp(-1.0/(Rate*.003)), release=Math.Exp(-1.0/(Rate*.105));
        double gain=1,limit=1, recovery=Math.Exp(-1.0/(Rate*.065));
        for(int i=0;i<mix.Length;i+=2){
            double peak=Math.Max(Math.Abs(mix[i]),Math.Abs(mix[i+1]));
            double target=1;
            if(peak>.085){
                double over=20*Math.Log10(peak/.12);
                double reduction=over>=3?over:.083333333333*(over+3)*(over+3);
                target=Math.Pow(10,-.75*reduction/20);
            }
            gain=target+(gain-target)*(target<gain?attack:release);
            double cap=.42/Math.Max(.42,peak*gain);
            limit=Math.Min(cap,1-(1-limit)*recovery);
            float scale=(float)(gain*limit);
            mix[i]*=scale;
            mix[i+1]*=scale;
        }
    }
    // Stereo room send. Four mutually mixed delay lines with damped feedback.
    // Each line loses 60 dB in about 1.15 s, faster in the treble.
    static void PianoRoom(float[] mix,float send)
    {
        if(send<=0)return;
        var a=new float[1327];var b=new float[1663];
        var c=new float[1999];var d=new float[2281];
        int ia=0,ib=0,ic=0,id=0;
        float la=0,lb=0,lc=0,ld=0,low=0;
        for(int i=0;i<mix.Length;i+=2){
            float left=mix[i],right=mix[i+1];
            low+=.016f*((left+right)*.5f-low);
            float x=(left-low)*.5f,y=(right-low)*.5f;
            la+=.52f*(a[ia]-la);lb+=.52f*(b[ib]-lb);
            lc+=.52f*(c[ic]-lc);ld+=.52f*(d[id]-ld);
            float sum=la+lb,diff=la-lb,tail=lc+ld,side=lc-ld;
            a[ia]=x+.417f*(sum+tail);
            b[ib]=y+.399f*(diff+side);
            c[ic]=y+.381f*(sum-tail);
            d[id]=-x+.367f*(diff-side);
            mix[i]+=send*(diff+tail);
            mix[i+1]+=send*(sum-side);
            if(++ia==a.Length)ia=0;
            if(++ib==b.Length)ib=0;
            if(++ic==c.Length)ic=0;
            if(++id==d.Length)id=0;
        }
    }
    // Locate the first substantial transient on the actual pitched, velocity-
    // layered strike. Measure before compression and reverb, in stereo frames.
    static int AttackFrame(float[] samples)
    {
        int limit=Math.Min(samples.Length,Rate/10*2);
        float peak=0;
        for(int i=0;i<limit;i++)peak=Math.Max(peak,Math.Abs(samples[i]));
        for(int i=0;i<limit;i++)
            if(Math.Abs(samples[i])>=peak*.10f)return i/2;
        return 0;
    }
    public float[] Bus(List<Arrangement.Sound> notes,int reverb=0,List<Arrangement.Sound> layer=null,string layerPath=null)
    {
        if(reverb<0 || reverb>100)throw new ArgumentOutOfRangeException("reverb");
        double end=0;
        foreach(var n in notes) end=Math.Max(end,n.start+n.length);
        if(layer!=null)foreach(var n in layer)end=Math.Max(end,n.start+n.length);
        var mix=new float[((int)Math.Ceiling(end*Rate)+(reverb>0?Rate*2:Rate)+2)*2];
        MixInto(mix,notes);
        if(layer!=null && layer.Count>0)
            using(var piano=new GrandPiano(layerPath))piano.MixInto(mix,layer);
        PianoRoom(mix,reverb*.01f);
        Compress(mix);
        return mix;
    }
    void MixInto(float[] mix,List<Arrangement.Sound> notes)
    {
        var cache=new Dictionary<long,float[]>();
        foreach(var original in notes){
            var s=original;
            s.length=Math.Min(4,s.length);
            long key=Key(s);
            float[] x;
            if(!cache.TryGetValue(key,out x)){
                if(cache.Count>=32) cache.Clear();
                cache[key]=x=Note(s);
            }
            int offset=((int)Math.Round((s.start+s.touchOffset)*Rate)-AttackFrame(x))*2;
            // Bring the single line forward without forcing brighter strike layers.
            float gain=s.track==0 ? Gain*1.8f : Gain;
            for(int i=Math.Max(0,-offset);i<x.Length && offset+i<mix.Length;i++)
                mix[offset+i]+=gain*x[i];
        }
    }
    public byte[] Preview(List<Arrangement.Sound> notes,int reverb=0)
    {
        var mix=Bus(notes,reverb);
        using(var stream=new MemoryStream())
        using(var writer=new BinaryWriter(stream)){
            int size=mix.Length*2;
            writer.Write(0x46464952);writer.Write(36+size);writer.Write(0x45564157);
            writer.Write(0x20746d66);writer.Write(16);writer.Write(0x20001);
            writer.Write(Rate);writer.Write(4*Rate);writer.Write(0x100004);
            writer.Write(0x61746164);writer.Write(size);
            foreach(float x in mix) writer.Write((short)(Math.Max(-1f,Math.Min(1f,x))*32767));
            return stream.ToArray();
        }
    }
}
