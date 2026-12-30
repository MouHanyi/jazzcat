using System;
using System.Collections.Generic;
using System.IO;

public sealed partial class Arrangement
{
    [Serializable] public class BossaKit
    {
        [Serializable] public class Pair {
            public string name,first,second;
            public int intensity;
            public double weight;
        }
        public string top;
        public int topIntensity,rimIntensity,hatIntensity,kickIntensity;
        public int fill4,fill8,fillIntensity;
        public string[] shortFills,longFills;
        public Pair[] pairs;
        [NonSerialized] public double total;

        static bool Valid(string cells){
            if(string.IsNullOrEmpty(cells))return false;
            char last='0';
            foreach(char c in cells){
                if(c<=last || c>'8')return false;
                last=c;
            }
            return true;
        }
        static void CheckFills(int chance,string[] grids,int size){
            if(chance<0 || chance>100)throw new FormatException("过门概率范围 0–100%");
            if(chance==0)return;
            if(grids==null || grids.Length==0 || Array.Exists(grids,s=>s==null || s.Length!=size ||
                s.Trim('-').Length==0 || !System.Text.RegularExpressions.Regex.IsMatch(s,"^[rgsShml-]+$")))
                throw new FormatException("Bossa 过门需要 "+size+" 个十六分格，使用 r g s S h m l 或 -");
        }
        public static BossaKit Parse(string json){
            var kit=StyleFile.Read<BossaKit>(json);
            if(kit.top!="Ride" && kit.top!="Brush")throw new FormatException("上声部请选择 Ride 或 Brush");
            CheckFills(kit.fill4,kit.shortFills,4);
            CheckFills(kit.fill8,kit.longFills,8);
            foreach(int n in new[]{kit.topIntensity,kit.rimIntensity,kit.hatIntensity,kit.kickIntensity,kit.fillIntensity})
                if(n<0 || n>150)throw new FormatException("鼓组力度范围 0–150%");
            if(kit.pairs==null)throw new FormatException("缺少两小节组合");
            foreach(var p in kit.pairs){
                if(p==null || !Valid(p.first) || !Valid(p.second))
                    throw new FormatException("每小节填写 1–8 的递增格号，例如 147");
                if(p.intensity<0 || p.intensity>150 || p.weight<0 || p.weight>100000)
                    throw new FormatException("检查组合力度及权重");
                kit.total+=p.weight;
            }
            if(kit.total<=0)throw new FormatException("至少启用一个两小节组合");
            return kit;
        }
        public int Pick(Random rng){
            double draw=rng.NextDouble()*total;
            for(int i=0;i<pairs.Length;i++)if((draw-=pairs[i].weight)<0)return i;
            throw new FormatException("检查两小节权重");
        }
    }

    void BossaDrums(int first)
    {
#if STUDIO_PREVIEW
        var kit=BossaKit.Parse(Preview.Files["bossaDrums.json"]);
        var stats=Preview.Stats["drums"]=new Dictionary<int,double>();
        var groups=Preview.Groups["drums"]=new Dictionary<int,int>();
        for(int i=0;i<kit.pairs.Length;i++){
            groups[i]=8;
            stats[i]=kit.pairs[i].weight/kit.total;
        }
#else
        var kit=BossaKit.Parse(File.ReadAllText(Path.Combine(StyleFile.Folder,"Drums","bossaDrums.json")));
#endif
        bool brush=kit.top=="Brush";
        PhraseCrashes(first,brush);
        var rng=new Random(31847+backing.variation*113);
        var fillRng=new Random(41851+backing.variation*113);
        int[] last={-1,-1};
        // Count straight eighths from the barline, independently of chord changes.
        for(int bar=0;bar<BarCount;bar+=2){
            int index=kit.Pick(rng);
            var pair=kit.pairs[index];
#if STUDIO_PREVIEW
            if(bar==0)Preview.Picks["drums"]=index;
            sourceRule=index+1;
            Preview.DrumRules.Add((4*bar,sourceRule,"bossa"));
#endif
            for(int half=0;half<2 && bar+half<BarCount;half++){
                string rim=half==0?pair.first:pair.second;
                int number=bar+half+1;
                double down=first+4*(number-1);
                float level=pair.intensity*.01f;
                string fill="";
                if(number%4==0 && number<BarCount && kit.fillIntensity>0 && level>0){
                    int kind=number%8==0?1:0;
                    if(fillRng.Next(100)<(kind==1?kit.fill8:kit.fill4)){
                        var grids=kind==1?kit.longFills:kit.shortFills;
                        int pick=fillRng.Next(grids.Length);
                        if(pick==last[kind] && grids.Length>1)pick=(pick+1+fillRng.Next(grids.Length-1))%grids.Length;
                        last[kind]=pick;
                        fill=grids[pick];
                    }
                }
                // Replace only the left hand. The existing kick on the next 1 is the landing.
                for(int cell=1;cell<=8;cell++){
                    double at=down+(cell-1)*.5;
                    float top=level*kit.topIntensity*.01f*(cell%2==1?.83f:.61f);
                    JazzKitHit(new StyleFile.Hit{part="Ride_Cymbal_1",length=.5,volume=top},at,brush);
                    if((cell-1)*2<16-fill.Length && rim.IndexOf((char)('0'+cell))>=0)
                        JazzKitHit(new StyleFile.Hit{part="Side_Stick",length=.5,volume=level*kit.rimIntensity*.01f},at,brush);
                    if(cell==3 || cell==7)
                        Drum(new StyleFile.Hit{part="Pedal_Hi-Hat",length=.5,volume=level*kit.hatIntensity*.01f},at);
                    if(cell==1 || cell==4 || cell==5 || cell==8)
                        Drum(new StyleFile.Hit{part="Acoustic_Bass_Drum",length=.5,volume=level*kit.kickIntensity*.01f*(cell%2==1?1f:.74f)},at);
                }
                if(fill.Length==0)continue;
#if STUDIO_PREVIEW
                sourceRule=fill.Length==4?-8:-9;
#endif
                for(int j=0;j<fill.Length;j++){
                    char c=fill[j];
                    if(c=='-')continue;
                    string part=c=='r'?"Side_Stick":c=='h'?"Hi-Mid_Tom":c=='m'?"Low_Tom":
                        c=='l'?"Low_Floor_Tom":"Acoustic_Snare";
                    float strength=c=='g'?.18f:c=='r'?.83f:c=='s'?.70f:c=='S'?1f:.84f;
                    JazzKitHit(new StyleFile.Hit{part=part,length=.25,volume=level*strength*kit.fillIntensity*.01f},
                        down+4-(fill.Length-j)*.25,brush);
                }
#if STUDIO_PREVIEW
                sourceRule=index+1;
#endif
            }
        }
#if STUDIO_PREVIEW
        sourceRule=0;
#endif
    }
}
