using System;
using System.IO;
using System.Collections.Generic;

public sealed partial class Arrangement
{
    // Standard tuning, low E to high E. Frets are relative to one capo for the song.
    static readonly int[] tuning={40,45,50,55,59,64};
    sealed class Grip
    {
        public readonly int[] fret={-1,-1,-1,-1,-1,-1},finger=new int[6];
        public int position,low,high;
        public double effort;
    }
    static Dictionary<int,List<Grip>> grips;
#if STUDIO_PREVIEW
    public static string GuitarFolder;
#else
    static string GuitarFolder=>StyleFile.Folder;
#endif
    static void LoadGrips()
    {
        if(grips!=null)return;
        var table=new Dictionary<int,List<Grip>>();
        foreach(string row in File.ReadLines(Path.Combine(GuitarFolder,"Guitar","Grips.txt"))){
            var g=new Grip();
            int mask=0,min=13,max=0,last=-1,count=0;
            foreach(string entry in row.Split(' ')){
                int code=int.Parse(entry),s=code/1000-1,f=code%1000/10;
                if(s<=last || s>=6 || f>12)throw new InvalidDataException("Invalid guitar shape");
                g.fret[s]=f;g.finger[s]=code%10;
                int p=tuning[s]+f;
                if(last<0)g.low=p;
                if(last>=0 && s>last+1)g.effort+=1;
                last=s;count++;
                g.high=p;
                mask|=1<<(p%12);
                if(f>0)min=Math.Min(min,f);
                max=Math.Max(max,f);
            }
            g.position=max==0?1:min;
            g.effort+=Math.Max(0,max-g.position-1)*1.6+(count==3?2:0);
            if(!table.ContainsKey(mask))table[mask]=new List<Grip>();
            table[mask].Add(g);
        }
        grips=table;
    }
    struct Strum
    {
        public int id,rule;
        public double at,length;
        public float gain;
        public bool early,sub;
    }
    readonly List<Strum> strums=new List<Strum>();
    public int GuitarCapo {get;private set;}
    sealed class GripPath
    {
        public Grip grip;
        public GripPath prev;
        public int topBar;
        public string label;
        public double cost;
    }
    static double Move(Grip a,Grip b)
    {
        int shift=Math.Abs(a.position-b.position);
        // The highest sounding string can change even when the hand stays put.
        // A fixed capo adds the same offset to both notes.
        int step=Math.Abs(a.high-b.high),excess=Math.Max(0,step-2);
        double cost=shift*2+shift*shift+(step==0?3:step-1)+6*excess*excess;
        if(shift>3)cost+=12*(shift-3)*(shift-3);
        for(int s=0;s<6;s++){
            int x=a.fret[s],y=b.fret[s];
            if(x==y){
                if(x>=0)cost-=a.finger[s]==b.finger[s]?3:2;
            }else cost+=x<0 || y<0?2.4:Math.Abs(x-y)*1.2;
        }
        return cost;
    }
    static List<GripPath> GuitarOptions(Strum hit,int capo)
    {
        int id=hit.id,root=UpperRoot(id);
        string label=symbols[id],upper=label.Split('/')[0];
        string type=upper.Substring(upper[1]=='b'||upper[1]=='#'?2:1);
        if(hit.sub){
            root=(root+1)%12;
            label="C Db D Eb E F Gb G Ab A Bb B".Split(' ')[root]+"7b9";
            type="7b9";
        }
        var options=new List<GripPath>();
        // Guide tones are mandatory. Never put the harmonic root back in a grip.
        void Find(string name,double penalty,params int[] degrees)
        {
            int mask=0;
            foreach(int d in degrees)mask|=1<<((root+12+d-capo)%12);
            List<Grip> matches;
            if(!grips.TryGetValue(mask,out matches))return;
            foreach(var g in matches){
                // Judge the sounding top, not the fret printed relative to the capo.
                // Favor F4-G4, with room for a short step up to A4.
                int top=g.high+capo;
                if(top>69)continue;
                int below=Math.Max(0,65-top),above=Math.Max(0,top-67);
                double register=.45*below*below+1.8*above*above;
                bool pastHeel=false;
                foreach(int f in g.fret)if(f+capo>12)pastHeel=true;
                if(pastHeel)continue;
                options.Add(new GripPath{grip=g,label=name,cost=penalty+g.effort+register+
                    Math.Max(0,49-g.low-capo)+Math.Max(0,g.position+capo-8)});
            }
        }
        switch(type){
            case "m7":case "m9":
                if(type=="m7")Find(label,0,3,7,10);
                Find(label.Replace("m7","m9"),0,2,3,10);
                Find(label.Replace("m7","m9"),0,2,3,7,10);break;
            case "maj7":case "maj9":
                if(type=="maj7")Find(label,0,4,7,11);
                Find(label.Replace("maj7","maj9"),0,2,4,11);
                Find(label.Replace("maj7","maj9"),0,2,4,7,11);break;
            case "7":
                Find(label,2,4,7,10);
                Find(label.Replace("7","7b9"),0,1,4,10);
                Find(label.Replace("7","7b9"),0,1,4,7,10);break;
            case "9":case "7b9":case "7#9":
                int ninth=type=="9"?2:type=="7b9"?1:3;
                Find(label,0,ninth,4,10);Find(label,0,ninth,4,7,10);break;
            case "7b5":Find(label,0,4,6,10);break;
            case "7b5b9":Find(label,0,1,4,6,10);Find(label,6,1,4,10);break;
            case "7#5":Find(label,0,4,8,10);break;
            case "dim7":Find(label,0,3,6,9);break;
            case "m7b5":Find(label,0,3,6,10);break;
            case "6":case "69":
                if(type=="6")Find(label,0,4,7,9);
                Find(type=="6"?label+"9":label,0,2,4,9);
                Find(type=="6"?label+"9":label,0,2,4,7,9);break;
            default:throw new InvalidDataException(label);
        }
        return options;
    }
    // Score the sounding soprano across the entire substitution. A fixed
    // capo cancels in both intervals. Keep a playable fallback for leaps.
    static double SubLineCost(int before,int sub,int after)
    {
        int into=sub-before,away=after-sub;
        int a=Math.Abs(into),b=Math.Abs(away);
        double cost=110*(Math.Max(0,a-2)+Math.Max(0,b-2));
        if(into*away<0)cost+=32+12*(a+b-2);
        if(a==0)cost+=16;
        if(b==0)cost+=26;
        return cost+4*Math.Abs(a-1)+8*Math.Abs(b-1);
    }
    void GuitarLine(StyleFile file,int first)
    {
        if(strums.Count==0)return;
        LoadGrips();
        var starts=new List<int>();
        for(int i=0;i<strums.Count;i++)
            if(i==0 || strums[i].id!=strums[i-1].id || strums[i].sub!=strums[i-1].sub)starts.Add(i);
        GripPath best=null;
        for(int capo=0;capo<=5;capo++){
            var rng=new Random(1271+backing.variation*239+capo*47);
            List<GripPath> prev=null;
            for(int j=0;j<starts.Count;j++){
                int start=starts[j],end=j+1<starts.Count?starts[j+1]:strums.Count;
                int firstBar=(int)(strums[start].at/4),lastBar=(int)(strums[end-1].at/4);
                bool substitution=strums[start].sub;
                bool resolving=j>0 && strums[starts[j-1]].sub;
                var next=new List<GripPath>();
                foreach(var candidate in GuitarOptions(strums[start],capo)){
                    double local=candidate.cost+rng.NextDouble()*7;
                    if(prev==null){
                        candidate.cost=local+capo*.6;
                        candidate.topBar=firstBar;
                        next.Add(candidate);
                        continue;
                    }
                    // Keep both a fresh and a held path to the same fingering.
                    // Count the anticipated 4& in its actual bar.
                    GripPath fresh=null,held=null;
                    // At the substitute, retain each incoming top until we
                    // know the resolution, even for an identical grip.
                    var entries=substitution?new Dictionary<(int,int),GripPath>():null;
                    foreach(var old in prev){
                        int since=old.grip.high==candidate.grip.high?old.topBar:firstBar;
                        double cost=old.cost+Move(old.grip,candidate.grip)+local;
                        if(resolving && old.prev!=null)
                            cost+=SubLineCost(old.prev.grip.high,old.grip.high,candidate.grip.high);
                        if(lastBar-since>=2)cost+=90;
                        var bestAge=since==lastBar?fresh:held;
                        if(substitution)entries.TryGetValue((old.grip.high,since),out bestAge);
                        if(bestAge!=null && bestAge.cost<=cost)continue;
                        if(bestAge==null){
                            bestAge=new GripPath{grip=candidate.grip,label=candidate.label};
                            if(substitution)entries[(old.grip.high,since)]=bestAge;
                            else if(since==lastBar)fresh=bestAge;else held=bestAge;
                            next.Add(bestAge);
                        }
                        bestAge.cost=cost;
                        bestAge.prev=old;
                        bestAge.topBar=since;
                    }
                }
                prev=next;
            }
            foreach(var path in prev)
                if(best==null || path.cost<best.cost){best=path;GuitarCapo=capo;}
        }
        if(best==null)throw new InvalidDataException("No playable rootless grip");
        var plan=new GripPath[starts.Count];
        for(int i=plan.Length-1;i>=0;i--){plan[i]=best;best=best.prev;}
        var touch=new Random(857+backing.variation*149);
        int group=0;
        for(int i=0;i<strums.Count;i++){
            if(group+1<starts.Count && i==starts[group+1])group++;
            var hit=strums[i];var path=plan[group];var g=path.grip;
            int begin=sounds.Count;
            double weight=0,sum=0;
            for(int s=0;s<6;s++){
                if(g.fret[s]<0)continue;
                double span=file.pairedComp?file.touchMs:8;
                double offset=(s+touch.NextDouble())/6*span*.001;
                float strength=(float)(1+(touch.NextDouble()*2-1)*(file.pairedComp?file.touchPercent*.01:.05));
                int pitch=tuning[s]+GuitarCapo+g.fret[s];
                Add(Voice.Guitar,first+hit.at,pitch,hit.length,.067f*hit.gain*voicing.intensity*strength,track:2);
                var note=sounds[sounds.Count-1];
                note.touchOffset=offset;
                sum+=offset*strength;weight+=strength;
#if STUDIO_PREVIEW
                note.rule=hit.rule;note.gridAt=hit.at;note.pianoChord=path.label;
                note.earlyChord=hit.early?path.label:null;
                note.guitarString=6-s;note.fret=g.fret[s];note.finger=g.finger[s];
#endif
                sounds[sounds.Count-1]=note;
            }
            for(int j=begin;j<sounds.Count;j++){
                var n=sounds[j];n.touchOffset-=sum/weight;sounds[j]=n;
            }
        }
    }
}
