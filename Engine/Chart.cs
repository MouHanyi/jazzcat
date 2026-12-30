using System;
using System.Collections.Generic;
using System.Globalization;

public sealed class Chart
{
    public class Note
    {
        public double time, lengthBeats;
        public int lane, pitch;
        public bool gold, done;
    }
    public readonly List<Note> notes = new List<Note>();
    public readonly double beat;
    public readonly double duration;
    public readonly bool writtenEnd;
    public readonly int firstBeat=8;
    public readonly string[] bars;
    public Chart(string text,int bpm=0)
    {
        string[] lines = text.Trim().Split('\n');
        string[] header = lines[0].Trim().Split(' ');
        beat = 60.0/(bpm>0?bpm:int.Parse(header[0]));
        duration = beat*int.Parse(header[1]);
        bool hasForm=header.Length>2;
        writtenEnd=Array.IndexOf(header,"written-end")>=0;
        if(hasForm) firstBeat=int.Parse(header[2]);
        bars=(hasForm?lines[1].Trim():
            "Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 Gm7 Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 Gm7 "+
            "Am7b5 D7 Gm7 Gm7 Cm7 F7 Bbmaj7 Bbmaj7 Am7b5 D7 Gm7/C7 Fm7/Bb7 Eb7 Am7b5/D7 Gm7 Gm7").Split(' ');
        if(int.Parse(header[1])!=firstBeat+4*bars.Length+1) throw new FormatException("Chart length");
        for(int i=hasForm?2:1;i<lines.Length;i++)
        {
            var p = lines[i].Split(' ');
            notes.Add(new Note {time=double.Parse(p[0], CultureInfo.InvariantCulture)*beat,
                lane=int.Parse(p[1]), gold=p[2]=="1", pitch=int.Parse(p[3]),
                lengthBeats=double.Parse(p[4], CultureInfo.InvariantCulture)});
        }
    }
    public Chart(double secondsPerBeat, int beats, Chart previous)
    {
        beat=secondsPerBeat;
        duration=beat*beats;

    }
}
