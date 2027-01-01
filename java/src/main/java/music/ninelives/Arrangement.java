package music.ninelives;

import java.util.*;

class Arrangement {
  int sourceRule;

  static class Sound {
    public int rule, guitarString, fret, finger;
    public double writtenLength;
    public Double gridAt, scoreAt, scoreLength;
    public String earlyChord, pianoChord;
    public Voice voice;
    public int tail;
    public String drumSample;
    public int pitch, track;
    public String ornament;
    public double start, length;
    public double touchOffset, graceDelay;
    public float gain;

    Sound withRule(int v) {
      this.rule = v;
      return this;
    }

    Sound withVoice(Voice v) {
      this.voice = v;
      return this;
    }

    Sound withDrumSample(String v) {
      this.drumSample = v;
      return this;
    }

    Sound withPitch(int v) {
      this.pitch = v;
      return this;
    }

    Sound withStart(double v) {
      this.start = v;
      return this;
    }

    Sound withLength(double v) {
      this.length = v;
      return this;
    }

    Sound withGain(float v) {
      this.gain = v;
      return this;
    }

    Sound withTrack(int v) {
      this.track = v;
      return this;
    }

    Sound withOrnament(String v) {
      this.ornament = v;
      return this;
    }
  }

  public Seq<Sound> sounds = new Seq<Sound>();
  public Chart chart;
  public Chart theme;
  public Style bass;
  public int DrumReverb;
  public boolean DryVibes;

  public boolean NylonComp() {
    return Backing.Instruments[backing.instrument] == Voice.Guitar;
  }

  public int PianoReverb;

  public int FirstBeat() {
    return theme.firstBeat;
  }

  public int BarCount() {
    return theme.bars.length;
  }

  public int Variant() {
    return backing.variation;
  }

  Arrangement AnotherTake(Style lead, int variant) {
    var setup =
        new Backing()
            .withComp(backing.comp)
            .withDrums(backing.drums)
            .withInstrument(backing.instrument)
            .withVoicing(backing.voicing)
            .withPianoPedal(backing.pianoPedal)
            .withVibesPedal(backing.vibesPedal)
            .withVariation(variant);
    var a = new Arrangement(theme, lead, bass, setup, null);
    a.ConcertEnding();
    return a;
  }

  public double SongEnd;

  public int BeatCount() {
    return 4 * BarCount();
  }

  public static String[] symbols =
      ("Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 C7 Fm7 Bb7 Eb7 Bbm7 Abmaj7 Dbmaj7 G7 Cmaj7 D7b9 Gmaj7"
           + " E7#9 Am7 F#m7b5 B7 Emaj7 C7#5 Dbm7 Gb9 Bdim7 Eb9 Dm7 Fmaj7 Bm7b5 E7b9 A7b9 G9 G7b9"
           + " Cmaj9 Am9 Fdim7/C Bm7 E7 G7/F Em7b5 Dm7/G C6 Bb9 Bb6 B6 C69 Gb7 Gb7b5 Gbmaj7 Cb9"
           + " F#m7 D9 D7b5b9 C7b5b9 Dm7b5 Ebm7 Ab7")
          .split(" ");
  public static int[][] chords = {
    new int[] {36, 51, 58, 62, 67},
    new int[] {41, 51, 57, 60, 67},
    new int[] {34, 50, 57, 60, 65},
    new int[] {39, 50, 55, 57, 62},
    new int[] {33, 48, 55, 60, 63},
    new int[] {38, 48, 54, 57, 64},
    new int[] {31, 46, 53, 57, 62},
    new int[] {36, 46, 52, 57, 62},
    new int[] {41, 48, 51, 56, 63},
    new int[] {34, 50, 56, 60, 65},
    new int[] {39, 49, 55, 60, 65},
    new int[] {34, 37, 41, 44},
    new int[] {32, 36, 39, 43},
    new int[] {37, 41, 44, 48},
    new int[] {31, 35, 38, 41},
    new int[] {36, 40, 43, 47},
    new int[] {38, 42, 45, 48, 51},
    new int[] {31, 35, 38, 42},
    new int[] {40, 44, 47, 50, 55},
    new int[] {33, 36, 40, 43},
    new int[] {30, 33, 36, 40},
    new int[] {35, 39, 42, 45},
    new int[] {40, 44, 47, 51},
    new int[] {36, 40, 44, 46},
    new int[] {37, 40, 44, 47},
    new int[] {30, 34, 37, 40, 44},
    new int[] {35, 38, 41, 44},
    new int[] {39, 43, 46, 49, 53},
    new int[] {38, 53, 57, 60},
    new int[] {41, 53, 57, 60, 64},
    new int[] {35, 50, 53, 57},
    new int[] {40, 53, 56, 59, 62},
    new int[] {33, 49, 52, 55, 58},
    new int[] {31, 50, 53, 57, 59},
    new int[] {31, 50, 53, 56, 59},
    new int[] {36, 52, 55, 59, 62},
    new int[] {33, 48, 52, 55, 59},
    new int[] {36, 53, 56, 59, 62},
    new int[] {35, 50, 54, 57},
    new int[] {40, 52, 56, 59, 62},
    new int[] {41, 50, 55, 59},
    new int[] {40, 52, 55, 58, 62},
    new int[] {31, 48, 50, 53, 57},
    new int[] {36, 52, 55, 57},
    new int[] {34, 50, 53, 56, 60},
    new int[] {34, 50, 53, 55},
    new int[] {35, 51, 54, 56},
    new int[] {36, 52, 55, 57, 62},
    new int[] {30, 46, 49, 52},
    new int[] {30, 46, 48, 52},
    new int[] {30, 46, 49, 53},
    new int[] {35, 51, 54, 57, 61},
    new int[] {30, 45, 49, 52},
    new int[] {38, 54, 57, 60, 64},
    new int[] {38, 54, 56, 60, 63},
    new int[] {36, 52, 54, 58, 61},
    new int[] {38, 50, 53, 56, 60},
    new int[] {39, 54, 58, 61, 65},
    new int[] {32, 48, 51, 54, 58}
  };
  // Each bar maps its four beats to indices into symbols, chords and bassHarmony.
  public int[][] form;

  Arrangement(Chart source) {
    theme = source;
    form = Arrays.stream(source.bars).map(Arrangement::ParseBar).toArray(int[][]::new);
  }

  static int[] ParseBar(String bar) {
    var parts = bar.contains(":") ? bar.split(",") : bar.split("/");
    var result = new int[4];
    int pos = 0;
    for (String part : parts) {
      var spec = part.split(":");
      int id = Arr.indexOf(symbols, spec[0]);
      int beats = spec.length == 2 ? Integer.parseInt(spec[1]) : 4 / parts.length;
      if (id < 0 || beats < 1 || pos + beats > 4)
        throw new IllegalArgumentException("Invalid bar " + bar);
      while (beats-- > 0) result[pos++] = id;
    }
    if (pos != 4) throw new IllegalArgumentException("Incomplete bar " + bar);
    return result;
  }

  boolean ChangesOnFour(int bar) {
    return bar >= 0 && form[bar][3] != form[bar][2];
  }

  int[] Chord(int bar, double pos) {
    return chords[form[bar][Math.min(3, (int) pos)]];
  }

  void Add(
      Voice voice,
      double beat,
      int pitch,
      double length,
      float gain,
      int lane,
      boolean gold,
      int track,
      String drumSample) {
    double start = beat * chart.beat;
    sounds.add(
        new Sound()
            .withRule(sourceRule)
            .withVoice(voice)
            .withDrumSample(drumSample)
            .withPitch(pitch)
            .withStart(start)
            .withLength(length * chart.beat)
            .withGain(gain)
            .withTrack(lane >= 0 ? lane : track));
    if (lane >= 0)
      chart.notes.add(
          new Chart.Note().withTime(start).withPitch(pitch).withLane(lane).withGold(gold));
  }

  Arrangement(
      Chart source,
      Style lead,
      Style bassStyle,
      Backing setup,
      Chart previous) {
    this(source);
    bass = bassStyle;
    backing = setup;
    var compStyle = StyleFile.Get(Backing.CompFiles[backing.comp]);
    boolean swingComp = Backing.CompFiles[setup.comp].startsWith("swing");
    voicing = new Voicing(backing.voicing, compStyle);
    chart = new Chart(theme.beat, FirstBeat() + BeatCount() + 1, previous);
    for (int i = 0; i < 4; i++)
      Add(Voice.Click, i, 76, .25f, i == 0 ? .32f : .19f, -1, false, 3, null);
    var settings = Performance.Load();
    double offbeat = swingComp ? .5 + (compStyle.compSwing - .5) * settings.melodySwing / 100 : .5;
    Theme(
        StyleFile.Intensity(settings.vibesDynamics),
        offbeat,
        swingComp,
        swingComp ? settings.melodySyncopation : 0);
    if (swingComp) DecorateLead(settings, offbeat);
    PlayBass(FirstBeat());
    Accompany(FirstBeat());
    chart.notes.sortTake((a, b) -> Double.compare(a.time, b.time));
    sounds.sortTake((a, b) -> Double.compare(a.start, b.start));
    PianoReverb = settings.pianoReverb;
    DrumReverb = settings.drumReverb;
    var piano =
        swingComp
            ? new PedalTrack()
            : ((setup.pianoPedal != null ? setup.pianoPedal : Pedal(settings.pianoPedal, true)));
    var vibes = (setup.vibesPedal != null ? setup.vibesPedal : Pedal(settings.vibesPedal, false));
    DryVibes = setup.vibesPedal == null && Objects.equals(settings.vibesPedal, "off");
    KeyboardPedal = piano;
    ApplyPedals(
        piano,
        vibes,
        StyleFile.Intensity(settings.melodyIntensity),
        Objects.equals(settings.pianoPedal, "chord"));
    if (Backing.Instruments[setup.instrument] == Voice.Piano || NylonComp())
      FitPianoUnderLead(compStyle, swingComp);
    if (swingComp && Backing.Instruments[setup.instrument] == Voice.Piano)
      SwingPianoTouch(compStyle);
  }

  public PedalTrack KeyboardPedal;
  public static String[] DrumLabels = {
    "Kick · 底鼓",
    "Snare · 军鼓",
    "Rim · 边击",
    "Hat · 踩镲",
    "Ride · 叮叮镲",
    "Crash · 吊镲",
    "Brush · 轻拂",
    "Tap · 刷击",
    "Tom · 高",
    "Tom · 中",
    "Tom · 低"
  };

  static int DrumPart(Sound hit) {
    if (hit.track != 3) return -1;
    String name = (hit.drumSample != null ? hit.drumSample : "");
    if (name.startsWith("HH")) return 3;
    if (name.startsWith("BrushTap") || Objects.equals(name, "BrushAccent")) return 7;
    switch (hit.voice) {
      case Voice.Kick:
        return 0;
      case Voice.Snare:
        return 1;
      case Voice.Rim:
        return 2;
      case Voice.Hat:
        return 3;
      case Voice.Ride:
        return 4;
      case Voice.Crash:
        return 5;
      case Voice.Brush:
        return 6;
      case Voice.Tom:
        return name.startsWith("Tom2") ? 8 : name.startsWith("Tom4") ? 10 : 9;
      default:
        return -1;
    }
  }

  static class Performance {
    public int version,
        melodyIntensity,
        pianoReverb,
        drumReverb,
        vibesDynamics,
        melodySwing,
        melodySyncopation,
        melodyGrace,
        melodyGhost;
    public String pianoPedal, vibesPedal;
    public int[] drumLevels;

    static Performance Load() {
      String json = Preview.Files.get("Performance.json");
      var p = Json.read(json, Performance.class);
      if (p.version != 2) throw new IllegalArgumentException("请更新踏板配置 Performance.json");
      StyleFile.Intensity(p.melodyIntensity);
      if (p.melodyGrace < 0 || p.melodyGrace > 300 || p.melodyGhost < 0 || p.melodyGhost > 300)
        throw new IllegalArgumentException("旋律装饰音和鬼音范围 0–300%");
      if (p.melodySwing < 0 || p.melodySwing > 100)
        throw new IllegalArgumentException("旋律 Swing 范围 0–100%");
      if (p.melodySyncopation < 0 || p.melodySyncopation > 2)
        throw new IllegalArgumentException("旋律切分须为 0、1 或 2");
      if (p.drumLevels != null
          && (p.drumLevels.length != DrumLabels.length
              || Arr.Exists(p.drumLevels, n -> n < 0 || n > 200)))
        throw new IllegalArgumentException("请检查鼓件音量，范围 0–200%");
      if (p.drumReverb < 0 || p.drumReverb > 100)
        throw new IllegalArgumentException("鼓组混响范围 0–100%");
      if (p.pianoReverb < 0 || p.pianoReverb > 100)
        throw new IllegalArgumentException("钢琴混响范围 0–100%");
      return p;
    }
  }

  void BassTouch() {
    var rng = new SeedRandom(4099 + backing.variation * 6271);
    for (int i = 0; i < sounds.size(); i++) {
      var s = sounds.get(i);
      if (s.voice != Voice.Bass) continue;
      s.touchOffset = (rng.NextDouble() - rng.NextDouble()) * .005;
      s.gain *= (float) (1 + (rng.NextDouble() - rng.NextDouble()) * .06);
      sounds.set(i, s);
    }
  }

  PedalTrack Pedal(String mode, boolean piano) {
    var pedal = new PedalTrack();
    if (Objects.equals(mode, "off")) return pedal;
    int pickup = Math.min(0, 4 - FirstBeat());
    if (Objects.equals(mode, "hold")) return pedal.Hold(pickup, BeatCount());
    if (!Objects.equals(mode, "chord") && !Objects.equals(mode, "bar"))
      throw new IllegalArgumentException("踏板模式须为 off、chord、bar 或 hold");
    if (piano && Objects.equals(mode, "chord") && bossaChanges != null) {
      for (int i = 0; i < bossaChanges.size(); i++) {
        double at = bossaChanges.get(i);
        double end = i + 1 < bossaChanges.size() ? bossaChanges.get(i + 1) : BeatCount();
        pedal.Hold(at + Math.min(.02, (end - at) * .5), end);
      }
      return pedal;
    }
    if (pickup < 0) pedal.Hold(pickup, 0);
    for (int beat = 0; beat < BeatCount(); ) {
      int end = Objects.equals(mode, "chord") ? PhraseEnd(beat) : beat + 4;
      pedal.Hold(beat + (beat == pickup ? 0 : .02), end);
      beat = end;
    }
    return pedal;
  }

  // The next strike of a key caps the sustain of its preceding note.
  void ApplyPedals(PedalTrack piano, PedalTrack vibes, float melodyIntensity, boolean chordMode) {
    var next = new Dict<Integer, Double>();
    int boundary = bossaChanges == null ? 0 : bossaChanges.size();
    boolean followAttacks = bossaChanges != null && backing.pianoPedal == null && chordMode;
    for (int i = sounds.size() - 1; i >= 0; i--) {
      var s = sounds.get(i);
      if (s.voice != Voice.Bell && s.voice != Voice.Piano) continue;
      if (s.writtenLength == 0) s.writtenLength = s.length;
      if (s.track == 0) s.gain *= melodyIntensity;
      if (s.gain > 0 && s.ornament == null) {
        var pedal = s.track == 0 || s.voice == Voice.Bell ? vibes : piano;
        double off = (s.start + s.length) / chart.beat - FirstBeat();
        if (followAttacks && s.voice == Voice.Piano && s.track == 2) {
          double onset = s.start / chart.beat - FirstBeat();
          while (boundary > 0 && bossaChanges.get(boundary - 1) > onset + 1e-7) boundary--;
          double limit = boundary == bossaChanges.size() ? BeatCount() : bossaChanges.get(boundary);
          if (off > limit) {
            off = limit;
            s.length = (FirstBeat() + limit) * chart.beat - s.start;
          }
        }
        double lifted = Math.min(BeatCount(), pedal.Release(off));
        int key = 128 * s.track + s.pitch;
        if (lifted > off + 1e-7) {
          double until = (FirstBeat() + lifted) * chart.beat;
          double hit;
          if ((next.containsKey(key) && Objects.nonNull(hit = next.get(key))) && hit > s.start)
            until = Math.min(until, hit);
          s.length = Math.max(s.length, until - s.start);
        }
        next.put(key, s.start);
      }
      sounds.set(i, s);
    }
  }

  public Seq<Sound> leadLine = new Seq<Sound>();

  static boolean IsTripletValue(double beats) {
    double sixths = beats * 6;
    return Math.abs(sixths - Math.rint(sixths)) < 1e-5 && Math.rint(sixths) % 3 != 0;
  }

  void Theme(float depth, double offbeat, boolean swing, int mode) {
    var melody = theme.notes;
    if (melody.size() == 0) return;
    var rng = new SeedRandom(7319 + backing.variation * 3571);
    var levels = new double[melody.size()];
    double energy = 0;
    for (int start = 0; start < melody.size(); ) {
      int end = start + 1;
      while (end < melody.size()) {
        var prev = melody.get(end - 1);
        double gap = (melody.get(end).time - prev.time) / theme.beat - prev.lengthBeats;
        if (gap > .2
            || prev.lengthBeats >= 2
            || (melody.get(end).time - melody.get(start).time) / theme.beat >= 7.99999) break;
        end++;
      }
      double peak = .45 + .2 * rng.NextDouble();
      int repeats = 0;
      for (int i = start; i < end; i++) {
        var n = melody.get(i);
        double phase = (double) (i - start) / Math.max(1, end - start - 1);
        double arc = 1 - Math.abs(phase - peak) / (phase < peak ? peak : 1 - peak);
        double db = end - start < 3 ? 0 : 1.8 * arc - .85;
        if (i == start) db += 1.05;
        if (i == end - 1 && i != start) db -= .55;
        if (n.lengthBeats < .75) db -= .55;
        else if (n.lengthBeats >= 1.5) db += .7;
        if (i > start) {
          int step = n.pitch - melody.get(i - 1).pitch;
          repeats = step == 0 ? repeats + 1 : 0;
          db += step == 0 ? (repeats % 2 == 1 ? -1.35 : -.35) : Integer.signum(step) * .35;
        }
        db += (rng.NextDouble() - rng.NextDouble()) * .45;
        levels[i] = Math.pow(10, depth * Math.max(-3, Math.min(2.5, db)) / 20);
        energy += levels[i] * levels[i];
      }
      start = end;
    }
    double scale = (.062 * 90 / 78) * Math.sqrt(melody.size() / energy);
    double[] grid = melody.stream().mapToDouble(n -> n.time / theme.beat).toArray();
    boolean syncopate = mode != 0;
    var undotted = new boolean[grid.length];
    if (syncopate)
      for (int i = 0; i + 1 < grid.length; i++) {
        if (melody.get(i).lengthBeats != 1.5
            || Math.abs((melody.get(i + 1).time - melody.get(i).time) / theme.beat - 1.5) > 1e-6)
          continue;
        undotted[i] = true;
        grid[i + 1] = grid[i] + 1;
      }
    if (mode == 2)
      for (int i = 0; i < grid.length; i++) {
        double pos = grid[i] - FirstBeat();
        int tick = (int) Math.rint(pos);
        if (melody.get(i).lengthBeats < 2
            || Math.abs(pos - tick) > 1e-6
            || (tick + 4) % 4 != 3
            || ChangesOnFour((tick - 3) / 4)
            || IsTripletValue(melody.get(i).lengthBeats)
            || (i > 0 && IsTripletValue(melody.get(i - 1).lengthBeats))
            || (i + 1 < grid.length && grid[i + 1] <= grid[i] + .5 + 1e-6)) continue;
        grid[i] += .5;
      }
    if (syncopate)
      for (int i = 1; i < grid.length; i++) {
        var prev = melody.get(i - 1);
        double at = melody.get(i).time / theme.beat;
        if (IsTripletValue(prev.lengthBeats)
            || Math.abs(at - FirstBeat() - 4 * Math.rint((at - FirstBeat()) / 4)) > 1e-6
            || Math.abs(prev.time / theme.beat + prev.lengthBeats - at) > 1e-6
            || Math.abs(grid[i] - at) > 1e-6
            || at - .5 <= grid[i - 1] + 1e-6) continue;
        grid[i] = at - .5;
      }
    java.util.function.DoubleUnaryOperator Performed =
        t -> Math.abs(t - Math.floor(t) - .5) < 1e-6 ? t + (offbeat - .5) : t;
    for (int i = 0; i < melody.size(); i++) {
      var n = melody.get(i);
      double at = n.time / theme.beat, start = Performed.applyAsDouble(grid[i]);
      double duration = undotted[i] ? 1 : n.lengthBeats;
      double end = grid[i] + duration;
      if (i + 1 < grid.length) end = Math.min(end, grid[i + 1]);
      double length = Performed.applyAsDouble(end) - start;
      if (swing && duration == 1)
        length = Math.min(length, Math.abs(grid[i] - at) > 1e-6 ? .5 : 2.0 / 3);
      Add(Voice.Piano, start, n.pitch, length, (float) (scale * levels[i]), 0, n.gold, 3, null);
      var note = sounds.get(sounds.size() - 1);
      note.scoreAt = grid[i] - FirstBeat();
      note.scoreLength = end - grid[i];
      note.writtenLength = n.lengthBeats * theme.beat;
      if (start != at) note.gridAt = at - FirstBeat();
      sounds.set(sounds.size() - 1, note);
      leadLine.add(sounds.get(sounds.size() - 1));
    }
  }

  int LowerChordThird(int pitch, int pos) {
    int id = form[pos / 4][pos % 4];
    var h = bassHarmony[id];
    int pc = (pitch - chords[id][0] + 120) % 12;
    int degree = Arr.indexOf(h.degrees, pc);
    if (degree < 0 || h.degrees.length != 7) return -1;
    int lower = h.degrees[(degree + 5) % 7];
    int gap = (pc - lower + 12) % 12;
    if (gap != 3 && gap != 4) return -1;
    if (lower != 0 && lower != h.triad[0] && lower != h.triad[1] && lower != h.guide) return -1;
    return pitch - gap;
  }

  void DecorateLead(Performance settings, double offbeat) {
    double beat = theme.beat;
    var rng = new SeedRandom(314159 + Variant() * 7211);
    var played = leadLine.toArray(Sound[]::new);
    int first = sounds.size() - played.length;
    java.util.function.IntToDoubleFunction Chance =
        d -> d <= 60 ? d * .009 : .54 + (d - 60) * .0012;
    record Candidate(double rank, double at, int index, int pitch) {}
    record Chosen(double at, boolean ghost) {}
    var candidates = new Seq<Candidate>();
    double graceGap = 6 / Math.max(1, settings.melodyGrace / 100.0);
    double ghostGap = Math.max(1, 5 - .02 * Math.max(0, settings.melodyGhost - 100));
    double separation = Math.max(.55, 1.2 - .004 * Math.max(0, settings.melodyGhost - 100));
    for (int i = 1; i < played.length; i++) {
      var a = played[i - 1];
      var b = played[i];
      var prev = theme.notes.get(i - 1);
      var n = theme.notes.get(i);
      double graceRoll = rng.NextDouble(), ghostRoll = rng.NextDouble();
      double graceRank = rng.NextDouble(), ghostRank = rng.NextDouble();
      double at = b.start / beat - FirstBeat(), from = a.start / beat - FirstBeat();
      if (from < -.00001
          || at >= BeatCount()
          || IsTripletValue(prev.lengthBeats)
          || IsTripletValue(n.lengthBeats)
          || (i > 1 && IsTripletValue(theme.notes.get(i - 2).lengthBeats))
          || Math.abs(n.time - prev.time - prev.lengthBeats * beat) > 1e-5) continue;
      int pos = Math.min(BeatCount() - 1, (int) Math.floor(n.time / beat - FirstBeat() + 1e-6));
      int id = form[pos / 4][pos % 4];
      int pc = (n.pitch - chords[id][0] + 120) % 12;
      boolean third = pc == Guide(id, 3) % 12;
      boolean chordTone =
          pc == 0 || pc == Guide(id, 5) % 12 || pc == Guide(id, 7) % 12 || pc == Guide(id, 9) % 12;
      double weight = third ? 1 : n.lengthBeats >= 1.5 ? .9 : .58;
      if ((third || chordTone)
          && n.lengthBeats >= 1
          && at - from >= .49
          && a.pitch != b.pitch
          && a.pitch != b.pitch - 1
          && graceRoll < Chance.applyAsDouble(settings.melodyGrace) * weight)
        candidates.add(new Candidate(graceRank, at, i, 0));
      if (Math.abs(from - Math.rint(from)) < 1e-5
          && Math.abs(at - from - 1) < 1e-5
          && ghostRoll < Chance.applyAsDouble(settings.melodyGhost)) {
        int pitch = LowerChordThird(a.pitch, (int) Math.rint(from));
        if (pitch >= 0) candidates.add(new Candidate(ghostRank, from + offbeat, i, pitch));
      }
    }
    candidates.sortTake((x, y) -> Double.compare(x.rank, y.rank));
    var chosen = new Seq<Chosen>();
    for (var c : candidates) {
      boolean ghost = c.pitch != 0;
      if (chosen.Exists(
          x ->
              Math.abs(x.at - c.at) + 1e-6
                  < (ghost != x.ghost ? separation : ghost ? ghostGap : graceGap))) continue;
      chosen.add(new Chosen(c.at, ghost));
      int i = c.index;
      var a = played[i - 1];
      var b = played[i];
      double at = c.at, from = a.start / beat - FirstBeat();
      if (!ghost) {
        double shape = rng.NextDouble(), speed = rng.NextDouble();
        boolean pair = shape < .46 && a.pitch != b.pitch - 2 && at - from >= .64;
        double step = Math.min(beat * .11, (pair ? .031 : .038) + speed * .008);
        double inner = pair ? .49 : .52, outer = pair ? .36 : 0;
        double delay = step * (inner + 2 * outer) / (1 + inner + outer);
        for (int j = pair ? 2 : 1; j >= 1; j--) {
          var g =
              new Sound()
                  .withTrack(0)
                  .withVoice(Voice.Piano)
                  .withOrnament("grace")
                  .withStart(b.start + delay - j * step)
                  .withLength(step * .9)
                  .withPitch(b.pitch - j)
                  .withGain((float) (b.gain * (j == 2 ? outer : inner)));
          sounds.add(g);
          leadLine.add(g);
        }
        b.start += delay;
        b.length -= delay;
        b.graceDelay = delay;
        chart.notes.get(i).time = b.start;
        sounds.set(first + i, leadLine.set(i, b));
      } else {
        int pitch = c.pitch;
        var g =
            new Sound()
                .withTrack(0)
                .withVoice(Voice.Piano)
                .withOrnament("ghost")
                .withStart(a.start + offbeat * beat)
                .withLength(Math.min(.052, .105 * beat))
                .withPitch(pitch)
                .withGain(a.gain * .4f);
        g.scoreAt = from + .5;
        g.scoreLength = .5;
        sounds.add(g);
        leadLine.add(g);
      }
    }
    leadLine.sortTake((a, b) -> Double.compare(a.start, b.start));
  }

  // Extend the final attacks, preserving the alternate loop tail on the drum bus.
  void ConcertEnding() {
    if (SongEnd > 0) return;
    double beat = chart.beat;
    SongEnd = (FirstBeat() + BeatCount()) * beat;
    double finalBar = SongEnd - 4 * beat, release = SongEnd + .65;
    boolean brush =
        sounds.Exists(s -> s.drumSample != null && s.drumSample.startsWith("BrushSweep"));
    var strikes = new Dict<Voice, Double>();
    for (var s : sounds) {
      if (s.track != 2 || s.gain <= 0) continue;
      double t;
      if (!(strikes.containsKey(s.voice) && Objects.nonNull(t = strikes.get(s.voice)))
          || t < finalBar - .0001 && s.start > t) strikes.put(s.voice, s.start);
    }
    double bassAt = sounds.FindLast(s -> s.track == 1 && s.start <= finalBar + .0001).start;
    int lastLead = sounds.FindLastIndex(s -> s.track == 0);
    for (int i = 0; i < sounds.size(); i++) {
      var s = sounds.get(i);
      if (s.track == 3 && s.start >= finalBar - .0001) s.tail = 2;
      if (s.track == 1 && s.start > bassAt + .0001) s.gain = 0;
      double chordAt;
      boolean comp =
          s.track == 2
              && (strikes.containsKey(s.voice) && Objects.nonNull(chordAt = strikes.get(s.voice)));
      if (comp && s.start > strikes.get(s.voice) + .025) s.gain = 0;
      if ((i == lastLead && !theme.writtenEnd)
          || s.track == 1 && s.start == bassAt
          || comp && Math.abs(s.start - strikes.get(s.voice)) <= .025) {
        s.length = release - s.start;
        if (s.track != 0) s.writtenLength = s.length;
      }
      sounds.set(i, s);
    }
    sounds.RemoveAll(s -> s.gain == 0 && (s.track == 1 || s.track == 2));
    FitPianoUnderLead(StyleFile.Get(Backing.CompFiles[backing.comp]), false);
    chart.notes.RemoveAll(n -> n.lane == 1 && n.time > bassAt + .0001);
    int mark = sounds.size();
    Add(
        Voice.Crash,
        FirstBeat() + BeatCount() - 4,
        0,
        4.2 / beat,
        .066f,
        -1,
        false,
        3,
        "BrushSwell");
    boolean bossa = backing.drums == Backing.BossaDrumIndex;
    int origin = FirstBeat() + BeatCount();
    for (int i = 0; i < 8; i++) {
      double at = origin + i / 2 + (i % 2 == 0 ? 0 : bossa ? .5 : 2.0 / 3);
      if (bossa || i % 2 == 0 || i % 4 == 3)
        JazzKitHit(
            new StyleFile.Hit()
                .withPart("Ride_Cymbal_1")
                .withLength(.5)
                .withVolume(i % 2 == 0 ? .65f : .42f),
            at,
            brush);
      if (i == 2 || i == 6)
        Drum(new StyleFile.Hit().withPart("Pedal_Hi-Hat").withLength(.5).withVolume(.86f), at);
      if (i == 0 || bossa && (i == 3 || i == 4 || i == 7))
        Drum(
            new StyleFile.Hit()
                .withPart("Acoustic_Bass_Drum")
                .withLength(.5)
                .withVolume(i == 0 ? .82f : .56f),
            at);
    }
    String grid = bossa ? "--r---g-r--sh-l-" : "--sS--gsh-mS";
    for (int i = 0; i < grid.length(); i++) {
      char c = grid.charAt(i);
      if (c == '-') continue;
      String part =
          c == 'r'
              ? "Side_Stick"
              : c == 'h'
                  ? "Hi-Mid_Tom"
                  : c == 'm' ? "Low_Tom" : c == 'l' ? "Low_Floor_Tom" : "Acoustic_Snare";
      JazzKitHit(
          new StyleFile.Hit()
              .withPart(part)
              .withLength(.25)
              .withVolume(c == 'g' ? .18f : c == 'S' ? .85f : .62f),
          origin + 4.0 * i / grid.length(),
          brush);
    }
    for (int i = mark; i < sounds.size(); i++) {
      var hit = sounds.get(i);
      hit.tail = i == mark ? 1 : 2;
      sounds.set(i, hit);
    }
    sounds.sortTake((a, b) -> Double.compare(a.start, b.start));
  }

  static Arrangement Practice(
      Chart theme,
      boolean intro,
      Style lead,
      Style bass,
      int firstBar,
      int lastBar,
      Backing setup) {
    var a = new Arrangement(theme, lead, bass, setup, null);
    int from = firstBar == 1 ? 4 : a.FirstBeat() + 4 * (firstBar - 1);
    int to = intro ? a.FirstBeat() : a.FirstBeat() + 4 * lastBar;
    if (intro) from = 4;
    double beat = a.chart.beat;
    double lo = from * beat - .00001, hi = to * beat - .00001, shift = (from - 4) * beat;
    var clip = new Chart(beat, to - from + 5, null);
    for (var n : a.chart.notes)
      if (n.time >= lo && n.time < hi) {
        n.time -= shift;
        clip.notes.add(n);
      }
    a.chart = clip;
    a.sounds.RemoveAll(s -> s.voice != Voice.Click && (s.start < lo || s.start >= hi));
    for (int i = 0; i < a.sounds.size(); i++) {
      var s = a.sounds.get(i);
      if (s.voice == Voice.Click) continue;
      s.start -= shift;
      s.length = Math.min(s.length, clip.duration - s.start - .12);
      a.sounds.set(i, s);
    }
    return a;
  }

  void LoopBacking() {
    double lo = FirstBeat() * chart.beat, hi = lo + 8 * chart.beat;
    sounds.RemoveAll(s -> s.track == 0 || s.voice == Voice.Click || s.start < lo || s.start >= hi);
    for (int i = 0; i < sounds.size(); i++) {
      var s = sounds.get(i);
      s.length = Math.min(s.length, hi - s.start);
      s.start -= lo;
      sounds.set(i, s);
    }
    chart = new Chart(chart.beat, 8, null);
  }

  public Backing backing;
  public Voicing voicing;

  int PhraseEnd(int start) {
    int[] chord = Chord(start / 4, start % 4);
    int end = start + 1;
    while (end < BeatCount() && Chord(end / 4, end % 4) == chord) end++;
    return end;
  }

  static class BassHarmony {
    public int[] triad, scale, degrees;
    public int guide, ninth;

    BassHarmony(int third, int fifth, int guide, int ninth, int[] scale, int[] degrees) {
      triad = new int[] {third, fifth};
      this.guide = guide;
      this.ninth = ninth;
      this.scale = scale;
      this.degrees = (degrees != null ? degrees : scale);
    }

    int Tone(int degree) {
      switch (degree) {
        case 1:
          return 0;
        case 3:
          return triad[0];
        case 5:
          return triad[1];
        case 7:
          return guide;
        case 9:
          return ninth;
        default:
          return degrees[(degree - 1) % 7];
      }
    }
  }

  public static BassHarmony
      minor7 = new BassHarmony(3, 7, 10, 2, new int[] {0, 2, 3, 5, 7, 9, 10}, null),
      dominant7 = new BassHarmony(4, 7, 10, 2, new int[] {0, 2, 4, 5, 7, 9, 10}, null),
      major7 = new BassHarmony(4, 7, 11, 2, new int[] {0, 2, 4, 5, 7, 9, 11}, null),
      lydian = new BassHarmony(4, 7, 11, 2, new int[] {0, 2, 4, 6, 7, 9, 11}, null),
      halfDim = new BassHarmony(3, 6, 10, 2, new int[] {0, 2, 3, 5, 6, 8, 10}, null),
      flatNine = new BassHarmony(4, 7, 10, 1, new int[] {0, 1, 4, 5, 7, 8, 10}, null),
      alteredFive = new BassHarmony(4, 6, 10, 1, new int[] {0, 1, 3, 4, 6, 8, 10}, null),
      sharpNine =
          new BassHarmony(
              4, 7, 10, 3, new int[] {0, 1, 3, 4, 6, 7, 9, 10}, new int[] {0, 3, 4, 6, 7, 9, 10}),
      augmented = new BassHarmony(4, 8, 10, 2, new int[] {0, 2, 4, 5, 8, 9, 10}, null),
      sixth = new BassHarmony(4, 7, 9, 2, new int[] {0, 2, 4, 5, 7, 9, 11}, null),
      fdimC =
          new BassHarmony(
              8,
              11,
              2,
              7,
              new int[] {0, 1, 2, 4, 5, 7, 8, 10, 11},
              new int[] {0, 2, 4, 5, 7, 8, 11}),
      gOverF = new BassHarmony(6, 9, 0, 4, new int[] {0, 2, 4, 6, 7, 9, 11}, null),
      dOverG = new BassHarmony(10, 2, 5, 9, new int[] {0, 2, 4, 5, 7, 9, 10}, null),
      diminished =
          new BassHarmony(
              3, 6, 9, 2, new int[] {0, 2, 3, 5, 6, 8, 9, 11}, new int[] {0, 2, 3, 5, 6, 8, 9});
  public static BassHarmony[] bassHarmony = {
    minor7,
    dominant7,
    major7,
    lydian,
    halfDim,
    dominant7,
    minor7,
    dominant7,
    minor7,
    dominant7,
    dominant7,
    minor7,
    major7,
    major7,
    dominant7,
    major7,
    flatNine,
    major7,
    sharpNine,
    minor7,
    halfDim,
    dominant7,
    major7,
    augmented,
    minor7,
    dominant7,
    diminished,
    dominant7,
    minor7,
    major7,
    halfDim,
    flatNine,
    flatNine,
    dominant7,
    flatNine,
    major7,
    minor7,
    fdimC,
    minor7,
    dominant7,
    gOverF,
    halfDim,
    dOverG,
    sixth,
    dominant7,
    sixth,
    sixth,
    sixth,
    dominant7,
    alteredFive,
    major7,
    dominant7,
    minor7,
    dominant7,
    alteredFive,
    alteredFive,
    halfDim,
    minor7,
    dominant7
  };

  static int Guide(int id, int degree) {
    return bassHarmony[id].Tone(degree);
  }

  static boolean PlainDiminished(int id) {
    return bassHarmony[id] == halfDim || bassHarmony[id] == diminished || bassHarmony[id] == fdimC;
  }

  static boolean BossaFlatNine(int id) {
    String upper = symbols[id].split("/")[0];
    return (bassHarmony[id] == dominant7 && upper.endsWith("7"))
        || bassHarmony[id] == gOverF
        || bassHarmony[id] == augmented;
  }

  static int PianoColor(int id) {
    return BossaFlatNine(id) ? (UpperRoot(id) + 1) % 12 : (chords[id][0] + Guide(id, 9)) % 12;
  }

  static int[] UpperTones(int id) {
    int bass = chords[id][0] % 12;
    return new int[] {
      PlainDiminished(id) ? UpperRoot(id) : PianoColor(id),
      (bass + Guide(id, 3)) % 12,
      (bass + Guide(id, 5)) % 12,
      (bass + Guide(id, 7)) % 12
    };
  }

  static void ValidateHarmony() {
    if (symbols.length != chords.length || symbols.length != bassHarmony.length)
      throw new IllegalArgumentException("Chord table length");
    for (int i = 0; i < symbols.length; i++) {
      String name = symbols[i], upper = name.split("/")[0];
      int root = UpperRoot(i), bass = chords[i][0] % 12;
      String quality = upper.substring(upper.charAt(1) == 'b' || upper.charAt(1) == '#' ? 2 : 1);
      int[] expected;
      switch (quality) {
        case "m7":
        case "m9":
          expected = new int[] {2, 3, 7, 10};
          break;
        case "maj7":
        case "maj9":
          expected = new int[] {2, 4, 7, 11};
          break;
        case "7":
          expected = new int[] {1, 4, 7, 10};
          break;
        case "9":
          expected = new int[] {2, 4, 7, 10};
          break;
        case "7b9":
          expected = new int[] {1, 4, 7, 10};
          break;
        case "7#9":
          expected = new int[] {3, 4, 7, 10};
          break;
        case "7b5":
        case "7b5b9":
          expected = new int[] {1, 4, 6, 10};
          break;
        case "7#5":
          expected = new int[] {1, 4, 8, 10};
          break;
        case "m7b5":
          expected = new int[] {0, 3, 6, 10};
          break;
        case "dim7":
          expected = new int[] {0, 3, 6, 9};
          break;
        case "6":
        case "69":
          expected = new int[] {2, 4, 7, 9};
          break;
        default:
          throw new IllegalArgumentException("Unknown quality " + name);
      }
      int[] tones = UpperTones(i), scale = bassHarmony[i].scale;
      int last = -1;
      for (int n : scale) {
        if (n <= last || n >= 12) throw new IllegalArgumentException("Scale order " + name);
        last = n;
      }
      for (int j = 0; j < 4; j++)
        if (tones[j] != (root + expected[j]) % 12
            || (!(j == 0 && BossaFlatNine(i))
                && Arr.indexOf(scale, (tones[j] + 12 - bass) % 12) < 0))
          throw new IllegalArgumentException("Chord tone " + name + " index " + j);
      for (int n : chords[i])
        if (Arr.indexOf(scale, (n + 12 - bass) % 12) < 0)
          throw new IllegalArgumentException("Outside scale " + name);
    }
  }

  static class BassStep {
    public StyleFile.Event rhythm;
    public int chordId, target;

    BassStep withRhythm(StyleFile.Event v) {
      this.rhythm = v;
      return this;
    }

    BassStep withChordId(int v) {
      this.chordId = v;
      return this;
    }

    BassStep withTarget(int v) {
      this.target = v;
      return this;
    }
  }

  // Select pitch classes separately from the register and transition costs.
  static class BassPicker {
    public SeedRandom notes, octaves;
    public StyleFile file;
    public int[] pool = new int[4];
    public static final int HighRegisterThreshold = 40;
    public static int[] steps = {-1, 1, 2};
    public static int[] approaches = {1, -1};

    BassPicker(StyleFile file, int variation) {
      this.file = file;
      var seeds = new SeedRandom(17431 + variation * 7919);
      notes = new SeedRandom(seeds.Next());
      octaves = new SeedRandom(seeds.Next());
    }

    int Candidates(BassStep stepInfo, int previous) {
      var hit = stepInfo.rhythm.hit;
      String action = hit.action;
      int chordId = stepInfo.chordId, target = stepInfo.target;
      if (Objects.equals(action, "=")) {
        pool[0] = previous;
        return 1;
      }
      if (action.startsWith("X") && action.length() > 1) {
        String code = action.substring(1);
        int degree = Integer.parseInt(code.replaceAll("^[b#]+", "")) - 1;
        if (degree < 0 || degree > 12) throw new IllegalArgumentException("贝斯级数须为 1–13");
        int interval = major7.scale[degree % 7];
        if (code.startsWith("b")) interval--;
        else if (code.startsWith("#")) interval++;
        else interval = Guide(chordId, degree + 1);
        pool[0] = chords[chordId][0] + interval;
        return 1;
      }
      if (!Objects.equals(action, "S")
          && !Objects.equals(action, "C")
          && !Objects.equals(action, "A")) {
        pool[0] = 36 + chords[chordId][0] % 12;
        return 1;
      }
      var harmony = bassHarmony[chordId];
      int root = chords[chordId][0] % 12;
      int origin = 36 + root - ((root == 3 || root == 5 || root == 10) ? 12 : 0);
      int count = 0;
      if (Objects.equals(action, "S") && harmony.scale.length > 0) {
        var scale = harmony.scale;
        int index = Arr.indexOf(scale, (previous % 12 - root + 12) % 12);
        for (int step : steps)
          pool[count++] = origin + scale[(index + step + scale.length) % scale.length];
      } else {
        boolean approach = Objects.equals(action, "A");
        if (approach) origin = 36 + target % 12;
        for (int interval : approach ? approaches : harmony.triad)
          pool[count++] = origin + interval;
      }
      int valid = 0;
      for (int i = 0; i < count; i++)
        if (count == 1 || (pool[i] - previous) % 12 != 0) pool[valid++] = pool[i];
      return valid;
    }

    int[] StudioCandidates(BassStep step, int previous) {
      int count = Candidates(step, previous);
      var result = new int[count];
      Arr.Copy(pool, result, count);
      return result;
    }

    public static final int MaxLeap = 7;
    double cost;

    int Connect(
        int raw,
        int previous,
        double[][] future,
        int next,
        boolean resolve,
        double ignored,
        int preferred) {
      int low = next == 1 ? file.bassLow : Math.max(file.bassLow, previous - MaxLeap);
      int high = next == 1 ? file.bassHigh : Math.min(file.bassHigh, previous + MaxLeap);
      int best = -1;
      cost = Double.POSITIVE_INFINITY;
      for (int p = low + ((raw - low) % 12 + 12) % 12; p <= high; p += 12) {
        int distance = Math.abs(p - previous);
        if (resolve && distance != 1) continue;
        int excess = Math.max(0, p - HighRegisterThreshold);
        double movement = distance + 2 * Math.max(0, distance - 4);
        double pressure = .45 * excess;
        if (previous > HighRegisterThreshold && p > previous) pressure += 1 + .35 * excess;
        double score = movement + pressure + .75 * future[next][p - file.bassLow];
        if (preferred >= 0 && p != preferred) score += 2;
        if (score < cost) {
          best = p;
          cost = score;
        }
      }
      return best;
    }

    int[] Plan(Seq<BassStep> line) {
      int width = file.bassHigh - file.bassLow + 1;
      var future = new double[line.size() + 1][width];
      var resolve = new boolean[line.size()];
      for (int i = 1; i < line.size(); i++)
        resolve[i] =
            Objects.equals(line.get(i - 1).rhythm.hit.action, "A")
                && Objects.equals(line.get(i).rhythm.hit.action, "B")
                && line.get(i - 1).target % 12 == chords[line.get(i).chordId][0] % 12;
      for (int i = line.size() - 1; i >= 1; i--) {
        for (int j = 0; j < width; j++) {
          int prev = file.bassLow + j;
          int count = Candidates(line.get(i), prev);
          double best = Double.POSITIVE_INFINITY;
          for (int k = 0; k < count; k++) {
            Connect(pool[k], prev, future, i + 1, resolve[i], cost, -1);
            best = Math.min(best, cost);
          }
          future[i][j] = best;
        }
      }
      int previous = file.bassBase;
      var pitches = new int[line.size()];
      var candidate = new int[pool.length];
      var costs = new double[pool.length];
      int direction = 0;
      for (int i = 0; i < line.size(); i++) {
        var hit = line.get(i).rhythm.hit;
        boolean approach = i + 1 < line.size() && resolve[i + 1];
        int count = Candidates(line.get(i), previous), valid = 0;
        double best = Double.POSITIVE_INFINITY;
        for (int k = 0; k < count; k++) {
          int raw = pool[k];
          int preferred =
              approach
                  ? -1
                  : resolve[i] || Objects.equals(hit.action, "=")
                      ? previous
                      : hit.action.length() > 1
                          ? file.BassRegister(raw, previous, hit.direction)
                          : Place(raw, previous);
          int p = Connect(raw, previous, future, i + 1, resolve[i], cost, preferred);
          if (p < 0) continue;
          candidate[valid] = p;
          costs[valid++] = cost;
          best = Math.min(best, cost);
        }
        if (valid == 0)
          throw new IllegalArgumentException(
              file.name + " 贝斯第 " + (i + 1) + " 音无法在纯五度内连接，请拓宽音域或调整规则");
        int pitch = candidate[0];
        if (valid > 1) {
          double total = 0;
          int excess = Math.max(0, previous - HighRegisterThreshold);
          for (int k = 0; k < valid; k++) {
            int delta = candidate[k] - previous;
            int sign = Integer.signum(delta);
            double w;
            if (approach) {
              w = costs[k] == best ? 1 : 0;
            } else {
              w = Math.abs(delta) <= 2 ? 2.0 : Math.abs(delta) <= 4 ? 1.0 : .35;
              if (excess > 0) {
                double bias = 2 + .6 * excess;
                if (sign < 0) w *= bias * (direction < 0 ? 4 : 1);
                if (sign > 0) w /= bias;
              } else if (direction != 0 && sign != 0) {
                w *= sign == direction ? 4.0 : .25;
              }
              w *= Math.exp(-.22 * (costs[k] - best));
            }
            costs[k] = w;
            total += w;
          }
          double draw = notes.NextDouble() * total;
          for (int k = 0; k < valid; k++) {
            draw -= costs[k];
            if (draw < 0) {
              pitch = candidate[k];
              break;
            }
          }
        }
        if (i > 0 && pitch != previous) direction = Integer.signum(pitch - previous);
        previous = pitches[i] = pitch;
      }
      return pitches;
    }

    int Place(int pitch, int previous) {
      while (pitch > previous + 11) pitch -= 12;
      while (pitch < previous - 11) pitch += 12;
      int low = file.bassLow, high = file.bassHigh;
      int center = low + 12 - (high - low) % 12;
      int excess = Math.abs(pitch - center) - 6;
      if (excess > 0) {
        int margin = pitch > center ? high - center - 6 : center - 6 - low;
        double ratio = (double) excess / margin;
        if (octaves.NextDouble() < ratio * ratio * ratio * ratio)
          pitch += pitch > center ? -12 : 12;
      }
      return pitch < low || pitch > high ? file.BassRegister(pitch, pitch, "") : pitch;
    }
  }

  void PlayBass(int first) {
    if (bass == Style.Bossa) {
      PlayBossa(first);
      return;
    }
    var file = StyleFile.Get(Backing.BassFiles[bass.ordinal()]);
    var rng = new SeedRandom(9001 + backing.variation * 73);
    var picker = new BassPicker(file, backing.variation);
    final float gain = .29f;
    var line = new Seq<BassStep>();
    for (int start = 0; start < BeatCount(); ) {
      int end = PhraseEnd(start);
      var c = Chord(start / 4, start % 4);
      int chordId = Arr.indexOf(chords, c);
      int next = end < BeatCount() ? Chord(end / 4, end % 4)[0] : c[0];
      for (var e : file.Sequence(file.bass, rng, end - start, start, null))
        line.add(
            new BassStep()
                .withRhythm(e)
                .withChordId(chordId)
                .withTarget(e.lastInPhrase ? next : c[0]));
      start = end;
    }
    int[] pitches = picker.Plan(line);
    int lastBar = -1;
    for (int i = 0; i < line.size(); i++) {
      var e = line.get(i).rhythm;
      sourceRule = e.rule;
      int bar = (int) ((e.at + .00001) / 4);
      boolean gold = bar == lastBar;
      Add(
          Voice.Bass,
          first + e.at,
          pitches[i],
          (e.end - e.at) * .9,
          gain * e.hit.volume,
          1,
          gold,
          3,
          null);
      lastBar = bar;
    }
  }

  int PianoCeiling(double start, double end) {
    int limit = 127;
    for (var n : leadLine) {
      if (n.start >= end + .025) break;
      if (n.start + n.length > start - .025) limit = Math.min(limit, n.pitch - 3);
    }
    return limit;
  }

  void FitPianoUnderLead(StyleFile file, boolean reserveTouch) {
    leadLine.clear();
    var groups = new Seq<Seq<Integer>>();
    for (int i = 0; i < sounds.size(); i++) {
      var n = sounds.get(i);
      if (n.track == 0) leadLine.add(n);
      if (n.track != 2 || n.voice != Voice.Piano) continue;
      if (groups.size() == 0 || sounds.get(groups.get(groups.size() - 1).get(0)).start != n.start)
        groups.add(new Seq<Integer>());
      groups.get(groups.size() - 1).add(i);
    }
    var omit = new HashSet<Integer>();
    for (var group : groups) {
      var first = sounds.get(group.get(0));
      double end = first.start;
      for (int i : group)
        end =
            Math.max(
                end,
                first.start
                    + sounds.get(i).touchOffset
                    + sounds.get(i).length * (reserveTouch ? 1.08 : 1));
      int limit = PianoCeiling(first.start, end);
      if (!group.Exists(i -> sounds.get(i).pitch > limit)) continue;
      group.sortTake((a, b) -> Double.compare(sounds.get(a).pitch, sounds.get(b).pitch));
      var used = new Seq<Integer>();
      double center = 0, weight = 0;
      for (int i : group) {
        var key = sounds.get(i);
        if (key.pitch > limit) {
          int p = key.pitch;
          while (p > limit) p -= 12;
          int folded = p;
          if (p < file.chordLow || used.Exists(q -> Math.abs(q - folded) < 3)) {
            omit.add(i);
            continue;
          }
          key.pitch = p;
          sounds.set(i, key);
        }
        used.add(key.pitch);
        center += key.touchOffset * key.gain;
        weight += key.gain;
      }
      if (weight > 0)
        for (int i : group) {
          var key = sounds.get(i);
          key.touchOffset -= center / weight;
          sounds.set(i, key);
        }
    }
    for (int i = sounds.size() - 1; i >= 0; i--) if (omit.contains(i)) sounds.remove(i);
  }

  void Comp(double b, int[] c, double length, float volume) {
    var instrument = Backing.Instruments[backing.instrument];
    int ceiling =
        instrument == Voice.Piano ? PianoCeiling(b * chart.beat, (b + length) * chart.beat) : 127;
    int[] pitches = voicing.Next(Arr.indexOf(chords, c), c, ceiling);
    float gain =
        (instrument == Voice.Organ ? .039f : instrument == Voice.Guitar ? .078f : .062f) * volume;
    for (int p : pitches)
      Add(
          instrument,
          b,
          p,
          Math.max(.05, length * .93),
          gain * (pitches.length == 2 ? 1.27f : 1) * voicing.intensity,
          -1,
          false,
          2,
          null);
  }

  void SwingPianoTouch(StyleFile file) {
    double depth = file.pianoExpression * .01;
    if (depth == 0 && file.pianoSpace == 0) return;
    double beat = chart.beat;
    java.util.function.DoubleToIntFunction Bar =
        time -> (int) Math.floor((time / beat - FirstBeat() + 1e-6) / 4);
    java.util.function.Predicate<Sound> Key = s -> s.track == 2 && s.voice == Voice.Piano;
    if (file.pianoSpace > 0) {
      var busy = new int[BarCount()];
      var played = new boolean[BarCount()];
      for (var s : sounds) {
        int b = Bar.applyAsInt(s.start);
        if (b < 0 || b >= BarCount()) continue;
        if (Key.test(s) && s.gain > 0) played[b] = true;
        if (s.track == 0 || s.voice == Voice.Snare) busy[b]++;
      }
      var rest = new SeedRandom(2131 + Variant() * 3433);
      var omit = new boolean[BarCount()];
      for (int b = 1; b < BarCount() - 2; b++) {
        if (b % 4 == 0
            || !played[b - 1]
            || !played[b]
            || !played[b + 1]
            || omit[b - 1]
            || busy[b] < 5
            || PhraseEnd(4 * b) < 4 * b + 4) continue;
        omit[b] = rest.Next(100) < file.pianoSpace;
      }
      sounds.RemoveAll(s -> Key.test(s) && omit[Bar.applyAsInt(s.start)]);
    }
    if (depth == 0) return;
    var chordsByTime = new Seq<Seq<Integer>>();
    for (int i = 0; i < sounds.size(); i++) {
      var s = sounds.get(i);
      if (!Key.test(s) || s.gain <= 0) continue;
      int last = chordsByTime.size() - 1;
      if (last < 0 || sounds.get(chordsByTime.get(last).get(0)).start != s.start)
        chordsByTime.add(new Seq<Integer>());
      chordsByTime.get(chordsByTime.size() - 1).add(i);
    }
    var touch = new SeedRandom(4967 + Variant() * 1277);
    int lead = 0;
    double lastAccent = Double.NEGATIVE_INFINITY;
    for (int i = 0; i < chordsByTime.size(); i++) {
      var keys = chordsByTime.get(i);
      keys.sortTake((a, b) -> Double.compare(sounds.get(a).pitch, sounds.get(b).pitch));
      var chord = sounds.get(keys.get(0));
      double at = chord.start / beat - FirstBeat();
      double next =
          i + 1 < chordsByTime.size()
              ? sounds.get(chordsByTime.get(i + 1).get(0)).start
              : (FirstBeat() + BeatCount()) * beat;
      double gap = next - chord.start;
      while (lead < leadLine.size() && leadLine.get(lead).start < chord.start - .16 * beat) lead++;
      boolean together =
          lead < leadLine.size() && leadLine.get(lead).start <= chord.start + .16 * beat;
      boolean answer =
          !together && (lead == leadLine.size() || leadLine.get(lead).start > chord.start + beat);
      boolean shortHit = chord.length < .8 * beat || gap < .8 * beat;
      boolean offbeat = Math.abs(at - Math.rint(at)) > .15;
      boolean echo = shortHit && at - lastAccent <= 2.01;
      if (shortHit && offbeat && !echo && !together) lastAccent = at;
      else if (!shortHit) lastAccent = Double.NEGATIVE_INFINITY;
      double arc = Math.abs(Math.sin(Math.PI * at / 16));
      double db =
          (arc - .63) * 2.1
              + (together ? -1.8 : answer ? 1.1 : 0)
              + (echo ? -1.45 : shortHit && offbeat ? .55 : 0)
              + (touch.NextDouble() - .5) * 1.2;
      double gate = together ? .67 : echo ? .73 : shortHit ? .89 : answer ? 1.03 : .91;
      gate += (touch.NextDouble() - .5) * (shortHit ? .18 : .10);
      double hold = chord.length * (1 + depth * (gate - 1));
      double spread =
          depth * file.touchMs * .001 * (.5 + .5 * touch.NextDouble()) * (shortHit ? .7 : 1);
      spread = Math.min(spread, .1 * Math.min(gap, chord.length));
      if (i > 0)
        spread =
            Math.min(spread, .1 * (chord.start - sounds.get(chordsByTime.get(i - 1).get(0)).start));
      int n = keys.size();
      int focus =
          n > 2 && (together || !answer && touch.NextDouble() < .35) ? touch.Next(1, n - 1) : n - 1;
      double level = Math.pow(10, depth * db / 20);
      double weight = 0, center = 0;
      boolean reverse = touch.Next(2) == 0;
      for (int k = 0; k < n; k++) {
        var s = sounds.get(keys.get(k));
        double pos = k == 0 ? 0 : k == n - 1 ? 1 : .12 + .76 * touch.NextDouble();
        s.touchOffset = spread * (reverse ? 1 - pos : pos);
        double accent = k == focus ? n - 1 : -1;
        s.gain *= (float) (level * (1 + depth * .16 * accent / n));
        weight += s.gain;
        center += s.touchOffset * s.gain;
        sounds.set(keys.get(k), s);
      }
      center /= weight;
      for (int index : keys) {
        var s = sounds.get(index);
        s.touchOffset -= center;
        s.length = Math.min(hold, gap - Math.min(.021, gap * .2)) - s.touchOffset;
        sounds.set(index, s);
      }
    }
  }

  static String DrumSample(String part, float volume) {
    String name;
    switch (part) {
      case "Ride_Cymbal_1":
        name = "Ride";
        break;
      case "Crash_Cymbal_1":
        name = "Crash";
        break;
      case "Closed_Hi-Hat":
        name = "HHClosed";
        break;
      case "Open_Hi-Hat":
        name = "HHOpen";
        break;
      case "Pedal_Hi-Hat":
        name = "HHPedal";
        break;
      case "Acoustic_Bass_Drum":
        name = "Kick1";
        break;
      case "Acoustic_Snare":
        name = "SnareHit";
        break;
      case "Side_Stick":
        name = "SnareSide";
        break;
      case "Hi-Mid_Tom":
        name = "Tom2";
        break;
      case "Low_Tom":
        name = "Tom3";
        break;
      case "Low_Floor_Tom":
        name = "Tom4";
        break;
      default:
        return null;
    }
    return name + (volume < .45f ? "2" : volume < .8f ? "5" : "7");
  }

  void Drum(StyleFile.Hit h, double b) {
    String part = h.part;
    Voice v = Voice.Hat;
    float g = .034f;
    if (part.contains("Bass_Drum")) {
      v = Voice.Kick;
      g = .124f;
    } else if (part.contains("Snare")) {
      v =
          Objects.equals(Backing.DrumFiles[backing.drums], "rock-brushes")
              ? Voice.Brush
              : Voice.Snare;
      g = .095f;
    } else if (part.contains("Claves") || part.contains("Stick")) {
      v = Voice.Rim;
      g = .069f;
    } else if (part.contains("Tom") || part.contains("Conga")) {
      v = Voice.Tom;
      g = .077f;
    } else if (part.contains("Cymbal")) {
      v = Voice.Ride;
      g = .052f;
    }
    if (backing.drums == 1) {
      v = Voice.Brush;
      g = part.contains("Hi-Hat") ? .082f : .044f;
    }
    int pitch = v == Voice.Tom ? (part.contains("Low") ? 43 : 52) : v == Voice.Snare ? 50 : 0;
    if (v == Voice.Hat && (backing.drums == 0 || backing.drums == Backing.BossaDrumIndex))
      g *= 1.30f;
    Add(
        v,
        b,
        pitch,
        Math.min(h.length, .84),
        g * h.volume,
        -1,
        false,
        3,
        DrumSample(part, h.volume));
  }

  public int sweepIndex, tapIndex;

  void JazzKitHit(StyleFile.Hit h, double at, boolean brush) {
    if (brush && Objects.equals(h.part, "Ride_Cymbal_1")) {
      Add(
          Voice.Brush,
          at,
          0,
          .5,
          .040f * h.volume,
          -1,
          false,
          3,
          "BrushSweep" + (1 + (sweepIndex++ % 4)));
    } else if (brush
        && (Objects.equals(h.part, "Side_Stick") || Objects.equals(h.part, "Acoustic_Snare"))) {
      int stroke = tapIndex++;
      boolean accent = h.volume >= .8f && stroke % 5 == 3;
      Add(
          Voice.Snare,
          at,
          50,
          .5,
          .078f * h.volume,
          -1,
          false,
          3,
          accent ? "BrushAccent" : "BrushTap" + (1 + (stroke % 4)));
    } else Drum(h, at);
  }

  void PhraseCrashes(int first, boolean brush, boolean[] landings) {
    for (int bar = 0; bar < BarCount(); bar += 8) {
      if (landings != null && landings[bar * 4]) continue;
      Add(
          Voice.Crash,
          first + 4 * bar,
          0,
          2,
          brush ? .050f : .023f,
          -1,
          false,
          3,
          brush ? "BrushCrash" : "Crash2");
    }
  }

  void IndependentDrums(StyleFile file, int first) {
    int seed = backing.variation * 113;
    var ride = new SeedRandom(2290 + seed);
    var snare = new SeedRandom(3929 + seed);
    var kick = new SeedRandom(7283 + seed);
    var responding = new boolean[BeatCount()];
    var landings = new boolean[BeatCount()];
    if (file.responseGain > 0) {
      for (int start = 0; start < BeatCount(); ) {
        int end = PhraseEnd(start);
        if (end - start <= 2) for (int i = start; i < end; i++) responding[i] = true;
        start = end;
      }
      for (int i = 1; i < BeatCount(); i++) landings[i] = responding[i - 1] && !responding[i];
    }
    var responseRng = new SeedRandom(4391 + seed);
    var previousResponse = new int[] {-1, -1, -1};
    int run = 0;
    var fillRng = new SeedRandom(9103 + seed);
    var fills = new String[BarCount()];
    int previousShort = -1, previousLong = -1;
    for (int bar = 3; bar + 1 < BarCount() && file.fillGain > 0; bar += 4) {
      boolean longer = bar % 8 == 7;
      if (fillRng.Next(100) >= (longer ? file.fill8 : file.fill4)) continue;
      var choices = longer ? file.longFills : file.shortFills;
      int previous = longer ? previousLong : previousShort;
      int index = fillRng.Next(choices.length);
      if (index == previous && choices.length > 1)
        index = (index + 1 + fillRng.Next(choices.length - 1)) % choices.length;
      int last = 4 * bar + 3;
      if (responding[last] || (longer && responding[last - 1])) continue;
      if (longer) previousLong = index;
      else previousShort = index;
      fills[bar] = choices[index];
    }
    java.util.function.DoublePredicate InFill =
        at -> {
          String grid = fills[(int) at / 4];
          return grid != null && at % 4 >= 4 - grid.length() / 3;
        };
    var snareTimes = new ArrayList<Seq<Double>>(BarCount());
    for (int bar = 0; bar < BarCount(); bar++) snareTimes.add(new Seq<>());
    var history = new StyleFile.DrumHistory();
    for (int start = 0; start < BeatCount(); ) {
      int end = PhraseEnd(start);
      for (var e : file.Sequence(file.drums, ride, end - start, start, history)) {
        sourceRule = e.rule;
        JazzKitHit(e.hit, first + e.at, file.brushMode);
      }
      for (var e : file.Sequence(file.snare, snare, end - start, start, null)) {
        if (responding[start] || InFill.test(e.at) || e.hit.volume <= 0) continue;
        snareTimes.get((int) e.at / 4).add(e.at);
        sourceRule = e.rule;
        JazzKitHit(e.hit, first + e.at, file.brushMode);
      }
      if (responding[start]) {
        int beats = end - start;
        var options = beats == 1 ? file.oneBeatResponses : file.twoBeatResponses;
        int pick = responseRng.Next(options.length);
        if (pick == previousResponse[beats] && options.length > 1)
          pick = (pick + 1 + responseRng.Next(options.length - 1)) % options.length;
        previousResponse[beats] = pick;
        String grid = options[pick];
        sourceRule = beats == 1 ? -5 : -6;
        for (int i = 0; i < grid.length(); i++) {
          char c = grid.charAt(i);
          if (c == '-') continue;
          double at = start + i / 3 + (i % 3 == 2 ? file.drumSwing : i % 3 == 1 ? 1.0 / 3 : 0);
          String part =
              c == 'h'
                  ? "Hi-Mid_Tom"
                  : c == 'm' ? "Low_Tom" : c == 'l' ? "Low_Floor_Tom" : "Acoustic_Snare";
          if (Objects.equals(part, "Acoustic_Snare")) snareTimes.get((int) at / 4).add(at);
          float level = c == 'g' ? .17f : c == 's' ? .49f : c == 'S' ? .89f : .68f;
          float lift = .84f + .065f * Math.min(run, 3) + .11f * i / (grid.length() - 1);
          JazzKitHit(
              new StyleFile.Hit()
                  .withPart(part)
                  .withLength(.25)
                  .withVolume(level * file.responseGain * lift),
              first + at,
              file.brushMode);
        }
        run++;
      } else run = 0;
      if (landings[start]) {
        sourceRule = -7;
        Add(
            Voice.Crash,
            first + start,
            0,
            2,
            (file.brushMode ? .055f : .026f) * file.responseGain,
            -1,
            false,
            3,
            file.brushMode ? "BrushCrash" : "Crash2");
        Drum(
            new StyleFile.Hit()
                .withPart("Acoustic_Bass_Drum")
                .withLength(.5)
                .withVolume(.78f * file.kickGain * file.responseGain),
            first + start);
      }
      start = end;
    }
    sourceRule = 0;
    for (int bar = 3; bar < BarCount(); bar += 4) {
      String grid = fills[bar];
      if (grid == null) continue;
      sourceRule = -1;
      for (int i = 0; i < grid.length(); i++) {
        char c = grid.charAt(i);
        if (c == '-') continue;
        double at = 4 * (bar + 1) - (grid.length() - i) / 3.0;
        String part =
            c == 'h'
                ? "Hi-Mid_Tom"
                : c == 'm' ? "Low_Tom" : c == 'l' ? "Low_Floor_Tom" : "Acoustic_Snare";
        float level = c == 'g' ? .16f : c == 's' ? .42f : c == 'S' ? .93f : .76f;
        if (Objects.equals(part, "Acoustic_Snare")) snareTimes.get(bar).add(at);
        JazzKitHit(
            new StyleFile.Hit()
                .withPart(part)
                .withLength(1.0 / 3)
                .withVolume(level * file.fillGain),
            first + at,
            file.brushMode);
      }
      sourceRule = -4;
      Drum(
          new StyleFile.Hit()
              .withPart("Acoustic_Bass_Drum")
              .withLength(.5)
              .withVolume(.72f * file.kickGain),
          first + 4 * (bar + 1));
    }
    var anchor = new SeedRandom(6107 + seed);
    var ghosts = new SeedRandom(8123 + seed);
    for (int bar = 0; bar < BarCount(); bar++) {
      var times = snareTimes.get(bar);
      var free = new Seq<Double>();
      for (int beat = 0; beat < 4; beat++) {
        double at = 4 * bar + beat + file.drumSwing;
        if (!responding[(int) at] && !InFill.test(at) && !times.Exists(t -> Math.abs(t - at) < .22))
          free.add(at);
      }
      if (times.size() == 0 && free.size() > 0) {
        int pick = anchor.Next(free.size());
        sourceRule = -2;
        JazzKitHit(
            new StyleFile.Hit().withPart("Acoustic_Snare").withLength(.25).withVolume(.43f),
            first + free.get(pick),
            file.brushMode);
        free.remove(pick);
      }
      if (file.snareGhostGain <= 0) continue;
      int added = 0;
      while (free.size() > 0 && added < 2) {
        int pick = ghosts.Next(free.size());
        double at = free.get(pick);
        free.remove(pick);
        if (ghosts.Next(100) >= file.snareGhostChance) continue;
        sourceRule = -3;
        float level = (.13f + .07f * (float) ghosts.NextDouble()) * file.snareGhostGain;
        JazzKitHit(
            new StyleFile.Hit().withPart("Acoustic_Snare").withLength(.18).withVolume(level),
            first + at,
            file.brushMode);
        added++;
      }
    }
    sourceRule = 0;
    PhraseCrashes(first, file.brushMode, landings);
    for (int beat = 1; beat < BeatCount(); beat += 2)
      Drum(
          new StyleFile.Hit().withPart("Closed_Hi-Hat").withLength(1).withVolume(file.hatGain),
          first + beat);
    for (int bar = 0; bar < BarCount(); bar++)
      if (kick.NextDouble() < file.kickChance && !responding[4 * bar + 3])
        Drum(
            new StyleFile.Hit()
                .withPart("Acoustic_Bass_Drum")
                .withLength(.5)
                .withVolume(file.kickGain),
            first + 4 * bar + 3 + file.drumSwing);
  }

  static int UpperRoot(int id) {
    String s = symbols[id];
    return (12
            + "C D EF G A B".indexOf(s.charAt(0))
            + (s.charAt(1) == 'b' ? 11 : s.charAt(1) == '#' ? 1 : 0))
        % 12;
  }

  static Seq<int[]> DropOptions(int id, StyleFile file, boolean substitute, int[] colors) {
    int[] pcs = (colors != null ? colors : UpperTones(id));
    if (substitute) {
      int root = (UpperRoot(id) + 1) % 12;
      pcs = new int[] {(root + 1) % 12, (root + 4) % 12, (root + 7) % 12, (root + 10) % 12};
    }
    Arrays.sort(pcs);
    var options = new Seq<int[]>();
    for (int n = file.chordLow; n <= file.chordHigh; n++) {
      int pos = Arr.indexOf(pcs, n % 12);
      if (pos < 0) continue;
      int[] notes = new int[4];
      for (int i = 0; i < 4; i++) {
        int k = pos + i;
        notes[i] = n + pcs[k % 4] - pcs[pos] + 12 * (k / 4);
      }
      int dropped = notes[2] - 12;
      notes[2] = notes[1];
      notes[1] = notes[0];
      notes[0] = dropped;
      if (dropped < file.chordLow || notes[3] > file.chordHigh) continue;
      options.add(notes);
    }
    if (colors == null && options.size() == 0)
      throw new IllegalArgumentException("Drop 2 音域不足：" + symbols[id] + "，请扩大钢琴音域");
    return options;
  }

  static class DropPath {
    public int[] notes;
    public int mask;
    public String label;
    public DropPath previous;
    public int topStartBar;
    public boolean alteredTop;
    public int cap;

    public int Top() {
      return cap > 0 ? cap : notes[3];
    }

    public double cost;

    DropPath withNotes(int[] v) {
      this.notes = v;
      return this;
    }

    DropPath withLabel(String v) {
      this.label = v;
      return this;
    }

    DropPath withCost(double v) {
      this.cost = v;
      return this;
    }

    DropPath withMask(int v) {
      this.mask = v;
      return this;
    }

    DropPath withCap(int v) {
      this.cap = v;
      return this;
    }

    DropPath withPrevious(DropPath v) {
      this.previous = v;
      return this;
    }

    DropPath withTopStartBar(int v) {
      this.topStartBar = v;
      return this;
    }

    DropPath withAlteredTop(boolean v) {
      this.alteredTop = v;
      return this;
    }
  }

  static Seq<DropPath> ColorOptions(int id, StyleFile file, boolean sub, boolean hasNext) {
    var yielded = new Seq<DropPath>();
    {
      boolean flexible = !sub && BossaFlatNine(id) && bassHarmony[id] != augmented;
      int root = UpperRoot(id);
      if (!flexible) {
        if (!sub && bassHarmony[id] == major7 && symbols[id].endsWith("maj7")) {
          var tones = UpperTones(id);
          tones[0] = (root + 9) % 12;
          for (var notes : DropOptions(id, file, false, tones))
            yielded.add(
                new DropPath()
                    .withNotes(notes)
                    .withLabel(symbols[id].replace("maj7", "maj13"))
                    .withCost(35));
        }
        if (!sub && bassHarmony[id] == minor7) {
          var tones = UpperTones(id);
          tones[2] = (root + 5) % 12;
          for (var notes : DropOptions(id, file, false, tones))
            yielded.add(
                new DropPath()
                    .withNotes(notes)
                    .withLabel(symbols[id].replace("m7", "m11").replace("m9", "m11"))
                    .withCost(28));
        }
        for (var notes : DropOptions(id, file, sub, null))
          yielded.add(
              new DropPath()
                  .withNotes(notes)
                  .withLabel(
                      sub
                          ? "C Db D Eb E F Gb G Ab A Bb B".split(" ")[(root + 1) % 12] + "7b9"
                          : BossaFlatNine(id) ? symbols[id].replace("7", "7b9") : symbols[id]));
        return yielded;
      }
      for (int ninth : new int[] {1, 3, 9}) {
        if (!hasNext && ninth != 9) continue;
        for (int fifth : new int[] {7, 8}) {
          if (ninth == 9 && fifth == 8) continue;
          int[] pcs = {(root + ninth) % 12, (root + 4) % 12, (root + fifth) % 12, (root + 10) % 12};
          String suffix =
              ninth == 9 ? "13" : (ninth == 1 ? "7b9" : "7#9") + (fifth == 8 ? "b13" : "");
          for (var notes : DropOptions(id, file, false, pcs)) {
            int mask = 0;
            for (int j = 0; j < 4; j++) {
              int interval = (notes[j] - root + 12) % 12;
              if (interval == 1 || interval == 3 || interval == 8) mask |= 1 << j;
            }
            yielded.add(
                new DropPath()
                    .withNotes(notes)
                    .withMask(mask)
                    .withLabel(symbols[id].replace("7", suffix))
                    .withCost(
                        (ninth == 9 ? 21 : ninth == 3 ? 2 : 0)
                            + (fifth == 8 ? -3 : 0)
                            + (notes[0] % 12 == (root + ninth) % 12
                                    || (fifth == 8 && notes[0] % 12 == (root + 8) % 12)
                                ? 14
                                : 0)));
          }
        }
      }
    }
    return yielded;
  }

  static Seq<DropPath> LineOptions(int id, StyleFile file, boolean sub, boolean hasNext) {
    var yielded = new Seq<DropPath>();
    {
      for (var option : ColorOptions(id, file, sub, hasNext)) {
        double baseCost = option.cost;
        yielded.add(option);
        if (sub
            || AlteredTop(id, false, option.notes[3])
            || (bassHarmony[id] != minor7
                && bassHarmony[id] != major7
                && bassHarmony[id] != dominant7
                && bassHarmony[id] != flatNine)) continue;
        var n = option.notes;
        for (int j = 1; j <= 2; j++) {
          int cap = n[j] + 12, degree = (cap - UpperRoot(id)) % 12;
          if (cap > file.chordHigh || cap - n[3] < 2 || cap - n[3] > 5 || cap - n[0] == 13)
            continue;
          if (degree != 4
              && degree != 7
              && degree != 10
              && degree != 11
              && !(degree == 3 && bassHarmony[id] == minor7)) continue;
          yielded.add(
              new DropPath()
                  .withNotes(n)
                  .withLabel(option.label)
                  .withMask(option.mask)
                  .withCap(cap)
                  .withCost(baseCost + 46));
        }
      }
    }
    return yielded;
  }

  static boolean AlteredTop(int id, boolean sub, int pitch) {
    var quality = bassHarmony[id];
    if (!sub
        && quality != dominant7
        && quality != flatNine
        && quality != sharpNine
        && quality != augmented
        && quality != gOverF) return false;
    int degree = (pitch - UpperRoot(id) - (sub ? 1 : 0) + 12) % 12;
    return degree == 1 || degree == 3 || degree == 8;
  }

  static int GuideAbove(int id, boolean sub, int[] n, int ceiling) {
    int pitch = n[1] + 12;
    int degree = (pitch - UpperRoot(id) - (sub ? 1 : 0)) % 12;
    if (degree == 4 && pitch - n[3] == 1 && (n[2] - UpperRoot(id) - (sub ? 1 : 0)) % 12 == 7)
      pitch = n[2] + 12;
    else if (degree != 4 && degree != 10) return 0;
    if (pitch > ceiling || pitch - n[3] < 2 || pitch - n[3] > 5) return 0;
    for (int note : n) if (pitch - note == 13) return 0;
    return pitch;
  }

  static boolean Resolves(DropPath from, int[] to) {
    for (int j = 0; j < 4; j++)
      if ((from.mask & (1 << j)) != 0 && Math.abs(from.notes[j] - to[j]) != 1) return false;
    return true;
  }

  static double RegisterCost(int[] n, int id, boolean substitute, double target) {
    double cost = .24 * Math.abs(n[0] - 52) + 2.1 * (n[3] - target) * (n[3] - target);
    int color =
        substitute
            ? (UpperRoot(id) + 2) % 12
            : PlainDiminished(id) || (BossaFlatNine(id) && bassHarmony[id] != augmented)
                ? -1
                : PianoColor(id);
    if (n[0] % 12 == color) cost += 14;
    if (n[1] - n[0] < 5) cost += 5 - n[1] + n[0];
    for (int i = 0; i < 3; i++) for (int j = i + 1; j < 4; j++) if (n[j] - n[i] == 13) cost += 3500;
    return cost;
  }

  static double ConnectionCost(int[] from, int[] to) {
    double cost = 0;
    for (int j = 0; j < 4; j++) {
      if (Arr.indexOf(from, to[j]) < 0) cost += 16;
      int move = Math.abs(from[j] - to[j]), excess = Math.max(0, move - 4);
      cost += move + .15 * move * move + 450 * excess * excess;
      if (j == 3 && move > 2) cost += 3 * (move - 2);
    }
    return cost;
  }

  static double GuideCost(int id, int target, int[] from, int[] to) {
    var quality = bassHarmony[id];
    if (quality != dominant7
        && quality != gOverF
        && quality != flatNine
        && quality != sharpNine
        && quality != augmented) return 0;
    if ((UpperRoot(id) + 5) % 12 != UpperRoot(target)) return 0;
    int seventh = (UpperRoot(id) + 10) % 12;
    int third = (chords[target][0] + Guide(target, 3)) % 12;
    for (int j = 0; j < 4; j++)
      if (from[j] % 12 == seventh
          && to[j] % 12 == third
          && from[j] - to[j] > 0
          && from[j] - to[j] <= 2) return 0;
    return 2400;
  }

  double MelodyCost(int[] notes, Seq<StyleFile.Event> line, int start, int end) {
    double total = 0;
    for (var lead : theme.notes) {
      if (lead.lane != 0) continue;
      double at = lead.time / theme.beat - FirstBeat(), off = at + lead.lengthBeats;
      if (at >= line.get(end - 1).end) break;
      if (off <= line.get(start).at) continue;
      for (int i = start; i < end; i++) {
        double overlap = Math.min(off, line.get(i).end) - Math.max(at, line.get(i).at);
        if (overlap <= .001) continue;
        for (int j = 0; j < 4; j++) {
          int gap = Math.abs(lead.pitch - notes[j]);
          if (gap == 1 || gap == 13) total += overlap * (j == 3 ? 36 : 24);
        }
      }
    }
    return total / (end - start);
  }

  DropPath[] PlanDrop2(int[] ids, boolean[] subs, StyleFile file, Seq<StyleFile.Event> line) {
    var result = new DropPath[ids.length];
    var contour = new SeedRandom(3011 + backing.variation * 7907);
    var colors = new SeedRandom(6131 + backing.variation * 6907);
    var inversions = new SeedRandom(8053 + backing.variation * 4903);
    var anchors = new double[BarCount() / 4 + 3];
    boolean high = contour.Next(2) == 1;
    for (int j = 0; j < anchors.length; j++) {
      anchors[j] = high ? contour.Next(68, 73) : contour.Next(61, 66);
      if (contour.Next(4) != 0) high = !high;
    }
    var starts = new Seq<Integer>();
    var paths = new Seq<DropPath>();
    for (int i = 0; i < ids.length; ) {
      starts.add(i);
      var next = new Seq<DropPath>();
      int startBar = (int) (line.get(i).at / 4);
      int after = i + 1;
      while (after < ids.length
          && ids[after] == ids[i]
          && subs[after] == subs[i]
          && (int) (line.get(after).at / 4) <= startBar + 1) after++;
      int endBar = (int) (line.get(after - 1).at / 4);
      double phrase = line.get(i).at / 16;
      int pos = (int) phrase;
      double target = anchors[pos] + (anchors[pos + 1] - anchors[pos]) * (phrase - pos);
      var preference = new Dict<Integer, Double>();
      for (var option : LineOptions(ids[i], file, subs[i], after < ids.length)) {
        var n = option.notes;
        int set = 0;
        for (int note : n) set |= 1 << (note % 12);
        double color;
        if (!(preference.containsKey(set) && Objects.nonNull(color = preference.get(set))))
          preference.put(set, color = colors.NextDouble() * 60);
        double local =
            option.cost
                + RegisterCost(n, ids[i], subs[i], target)
                + MelodyCost(n, line, i, after)
                + color
                + inversions.NextDouble() * 26;
        option.alteredTop = AlteredTop(ids[i], subs[i], n[3]);
        if (option.alteredTop) {
          option.cap = GuideAbove(ids[i], subs[i], n, file.chordHigh);
          if (option.cap > 0) {
            option.alteredTop = false;
            local += 8 + Math.abs(option.cap - target) * 2;
          } else {
            if (after - i > 1) continue;
            local += 50;
          }
        }
        if (AlteredTop(ids[i], subs[i], n[0])) local += 40;
        if (paths.size() == 0) {
          option.topStartBar = startBar;
          option.cost = local;
          next.add(option);
          continue;
        }
        var choices = new Dict<Integer, DropPath>();
        for (var prev : paths) {
          if (prev.alteredTop && option.alteredTop) continue;
          if (!Resolves(prev, n)) continue;
          double cost = prev.cost + ConnectionCost(prev.notes, n) + local;
          if (!subs[i - 1] && !subs[i]) cost += GuideCost(ids[i - 1], ids[i], prev.notes, n);
          int step = Math.abs(prev.Top() - option.Top());
          if (step > 2) cost += (step - 2) * (step - 2) * 5;
          if (step > 4) cost += 450 * (step - 4);
          int since = step == 0 ? prev.topStartBar : startBar;
          if (step == 0) cost += 10;
          else if (step <= 2) cost -= 4;
          if (endBar - since >= 2) cost += 10000;
          int key = Math.max(since, endBar - 1);
          DropPath bestAtAge;
          if (!(choices.containsKey(key) && Objects.nonNull(bestAtAge = choices.get(key)))
              || cost < bestAtAge.cost)
            choices.put(
                key,
                new DropPath()
                    .withNotes(n)
                    .withMask(option.mask)
                    .withLabel(option.label)
                    .withPrevious(prev)
                    .withCost(cost)
                    .withTopStartBar(since)
                    .withAlteredTop(option.alteredTop)
                    .withCap(option.cap));
        }
        next.addAll(choices.values());
      }
      i = after;
      if (next.size() == 0) throw new IllegalArgumentException("Drop 2 连接音域不足：" + symbols[ids[i]]);
      paths = next;
    }
    if (paths.size() == 0) return result;
    var best = paths.get(0);
    for (var path : paths) if (path.cost < best.cost) best = path;
    int end = ids.length;
    for (int j = starts.size() - 1; j >= 0; j--) {
      while (end > starts.get(j)) result[--end] = best;
      best = best.previous;
    }
    return result;
  }

  static boolean FillSeventh(int id, boolean sub, int[] notes) {
    int inner = notes[0] + 12;
    if (notes[3] - notes[2] < 6 || inner - notes[2] < 2 || notes[3] - inner < 2) return false;
    int root = (UpperRoot(id) + (sub ? 1 : 0)) % 12;
    int seventh = sub ? (root + 10) % 12 : (chords[id][0] + Guide(id, 7)) % 12;
    int degree = (seventh - root + 12) % 12;
    return (degree == 10 || degree == 11) && inner % 12 == seventh;
  }

  public // Record chord changes only at audible attacks, before individual key delays.
  Seq<Double> bossaChanges;
  public int lastHarmony = -1, lastSet = -1;

  void BossaAttack(double at, int id, int[] pitches, float volume) {
    if (volume <= 0 || voicing.intensity <= 0) return;
    int set = 0;
    for (int note : pitches) set |= 1 << (note % 12);
    if (bossaChanges == null) bossaChanges = new Seq<Double>();
    if (id != lastHarmony || set != lastSet) bossaChanges.add(at);
    lastHarmony = id;
    lastSet = set;
  }

  static int[] OpenPianoChord(int id, DropPath chord, int[] previous, SeedRandom rng) {
    int bass = chords[id][0], root = UpperRoot(id);
    int third = (bass + Guide(id, 3)) % 12, seventh = (bass + Guide(id, 7)) % 12;
    var colors = new Seq<Integer>();
    for (int n : chord.notes) {
      int pc = n % 12;
      if (pc != root && pc != third && pc != seventh && !colors.contains(pc)) colors.add(pc);
    }
    int[] best = null;
    double lowest = Double.POSITIVE_INFINITY;
    int target = rng.Next(76, 83);
    for (int a = 48; a <= 61; a++) {
      if (a % 12 != third && a % 12 != seventh) continue;
      int b = a + ((a % 12 == third ? seventh : third) - a % 12 + 12) % 12;
      if (b - a > 9) continue;
      for (int guide : new int[] {third, seventh}) {
        int[] upper =
            colors.size() == 1
                ? new int[] {colors.get(0), third, seventh}
                : new int[] {colors.get(0), colors.get(1), guide};
        Arrays.sort(upper);
        for (int c = Math.max(60, b + 3); c <= 76; c++) {
          int pos = Arr.indexOf(upper, c % 12);
          if (pos < 0) continue;
          int d = c + (upper[(pos + 1) % 3] - c % 12 + 12) % 12;
          int e = d + (upper[(pos + 2) % 3] - d % 12 + 12) % 12;
          if (e > 84 || e - a < 19 || e - c > 12) continue;
          var keys = new int[] {a, b, c, d, e};
          double cost =
              Math.abs(e - target) * 1.4 + Math.abs(a - 54) * .7 + Math.abs(c - b - 7) * .65;
          if (AlteredTop(id, false, e)) cost += 16;
          for (int k = 0; k < 5; k++) {
            if (k > 0 && keys[k] - keys[k - 1] < 3) cost += 6;
            for (int j = 0; j < k; j++) if (keys[k] - keys[j] == 13) cost += 45;
            if (previous != null) {
              int delta = Math.abs(keys[k] - previous[k]);
              cost += delta * .45 + Math.max(0, delta - 5) * 1.2;
              if (Arr.indexOf(previous, keys[k]) >= 0) cost -= 1.5;
            }
          }
          if (cost < lowest) {
            lowest = cost;
            best = keys;
          }
        }
      }
    }
    if (best == null) throw new IllegalArgumentException("No open voicing for " + chord.label);
    return best;
  }

  void BossaPianoChords(StyleFile file, int first) {
    var bars = new Seq<StyleFile.Event>();
    var harmony = new int[BarCount()];
    for (int bar = 0; bar < BarCount(); bar++) {
      int at = 4 * bar;
      harmony[bar] = form[bar][0];
      double end = Math.min(at + 4, PhraseEnd(at));
      if (strums.Exists(h -> h.early && h.at == at + 3.5 && (h.sub || h.id != harmony[at / 4])))
        end = Math.min(end, at + 3.5);
      bars.add(new StyleFile.Event().withAt(at).withEnd(end));
    }
    var plan = PlanDrop2(harmony, new boolean[BarCount()], file, bars);
    var timing = new SeedRandom(613 + backing.variation * 971);
    var register = new SeedRandom(407 + backing.variation * 937);
    int[] keys = null;
    bossaChanges = new Seq<Double>();
    for (int bar = 0; bar < BarCount(); bar++) {
      var chord = plan[bar];
      keys = OpenPianoChord(harmony[bar], chord, keys, register);
      var phrase = bars.get(bar);
      var times = new double[keys.length];
      var levels = new float[keys.length];
      double sum = 0, weight = 0;
      for (int k = 0; k < keys.length; k++) {
        times[k] = timing.NextDouble() * file.touchMs * .001;
        levels[k] =
            (float)
                ((1 - .038 * k) * (1 + (2 * timing.NextDouble() - 1) * file.touchPercent * .01));
        if (AlteredTop(harmony[bar], false, keys[k])) levels[k] *= .82f;
        sum += times[k] * levels[k];
        weight += levels[k];
      }
      double center = sum / weight;
      bossaChanges.add(phrase.at);
      if (phrase.end < phrase.at + 4) bossaChanges.add(phrase.end);
      for (int k = 0; k < keys.length; k++) {
        Add(
            Voice.Piano,
            first + phrase.at,
            keys[k],
            Math.min(1.25, phrase.end - phrase.at),
            .033f * voicing.intensity * levels[k],
            -1,
            false,
            2,
            null);
        var note = sounds.get(sounds.size() - 1);
        note.touchOffset = times[k] - center;
        note.gridAt = phrase.at;
        note.pianoChord = chord.label;
        note.rule = 0;
        sounds.set(sounds.size() - 1, note);
      }
    }
  }

  // Generator substitutions fall on beat 4 of B. Studio retains the A-bar pickup.
  void PianoPairs(StyleFile file, SeedRandom rhythm, int first) {
    var harmony = new SeedRandom(38177 + backing.variation * 137);
    var innerTouch = new SeedRandom(4919 + backing.variation * 151);
    var touch = new SeedRandom(9719 + backing.variation * 149);
    var line = new Seq<StyleFile.Event>(file.Sequence(file.chords, rhythm, BeatCount(), 0, null));
    var ids = new int[line.size()];
    var subs = new boolean[line.size()];
    var anticipations = new boolean[line.size()];
    for (int i = 0; i < line.size(); i++) {
      var e = line.get(i);
      int bar = (int) (e.at / 4);
      int current = form[bar][(int) e.at % 4];
      boolean early = bar % 2 == 0 && bar + 1 < BarCount() && Math.abs(e.hit.at - 3.5) < .00001;
      boolean canSub =
          Preview.generator && NylonComp()
              ? bar % 2 == 1 && bar + 1 < BarCount() && Math.abs(e.at - (bar * 4 + 3)) < .00001
              : early;
      int id = early || canSub ? form[bar + 1][0] : current;
      boolean sub = false;
      if (canSub && UpperRoot(id) != UpperRoot(current) && i + 1 < line.size()) {
        double next = line.get(i + 1).at;
        int downbeat = (bar + 1) * 4;
        boolean resolves = next >= downbeat && next < Math.min(downbeat + 2, PhraseEnd(downbeat));
        sub = resolves && harmony.NextDouble() < file.subChance / 100.0;
      }
      ids[i] = early || sub ? id : current;
      subs[i] = sub;
      anticipations[i] = early || sub;
    }
    if (NylonComp()) {
      for (int i = 0; i < line.size(); i++) {
        var e = line.get(i);
        strums.add(
            new Strum()
                .withId(ids[i])
                .withAt(e.at)
                .withLength((e.end - e.at) * .93)
                .withGain(e.hit.volume)
                .withRule(e.rule)
                .withSub(subs[i])
                .withEarly(anticipations[i]));
      }
      GuitarLine(file, first);
      BossaPianoChords(file, first);
      return;
    }
    var plan = PlanDrop2(ids, subs, file, line);
    for (int i = 0; i < line.size(); i++) {
      var e = line.get(i);
      int[] notes = plan[i].notes;
      BossaAttack(e.at, ids[i], notes, e.hit.volume);
      int firstKey = sounds.size();
      double weighted = 0, weight = 0;
      int[] order = {0, 1, 2, 3};
      for (int k = 3; k > 0; k--) {
        int j = touch.Next(k + 1), tmp = order[k];
        order[k] = order[j];
        order[j] = tmp;
      }
      boolean fill = plan[i].cap > 0 || FillSeventh(ids[i], subs[i], notes);
      for (int k = 0; k < (fill ? 5 : 4); k++) {
        boolean inner = k == 4;
        int pitch = inner ? (plan[i].cap > 0 ? plan[i].cap : notes[0] + 12) : notes[order[k]];
        var rng = inner ? innerTouch : touch;
        double offset =
            inner ? rng.NextDouble() : k == 0 ? 0 : (k - .5 + .5 * rng.NextDouble()) / 3;
        double delay = offset * file.touchMs / 1000;
        float level =
            (inner ? .70f : 1f)
                * (float) (1 + (2 * rng.NextDouble() - 1) * file.touchPercent * .01);
        sourceRule = e.rule;
        if (inner && plan[i].cap > 0) level *= 1.3f;
        if (AlteredTop(ids[i], subs[i], pitch)) level *= pitch == plan[i].Top() ? .76f : .87f;
        Add(
            Backing.Instruments[backing.instrument],
            first + e.at,
            pitch,
            (e.end - e.at) * .93,
            .062f * e.hit.volume * voicing.intensity * level,
            -1,
            false,
            2,
            null);
        int index = sounds.size() - 1;
        var s = sounds.get(index);
        s.touchOffset = delay;
        weighted += delay * s.gain;
        weight += s.gain;
        s.gridAt = e.at;
        s.pianoChord = plan[i].label;
        if (anticipations[i]) s.earlyChord = s.pianoChord;
        sounds.set(index, s);
      }
      double center = weight > 0 ? weighted / weight : 0;
      for (int key = firstKey; key < sounds.size(); key++) {
        var note = sounds.get(key);
        note.touchOffset -= center;
        sounds.set(key, note);
      }
    }
    sourceRule = 0;
  }

  void Accompany(int first) {
    for (int track = 0; track < 2; track++) {
      boolean drum = track == 1;
      int index = drum ? backing.drums : backing.comp;
      if (drum && index == Backing.BossaDrumIndex) {
        BossaDrums(first);
        continue;
      }
      var file = StyleFile.Get(drum ? Backing.DrumFiles[index] : Backing.CompFiles[index]);
      if (drum && file.splitKit) {
        IndependentDrums(file, first);
        continue;
      }
      var rng = new SeedRandom(1789 + track * 501 + backing.variation * 113);
      if (!drum
          && file.pairedComp
          && (NylonComp() || (backing.instrument == 0 && backing.voicing == Voicing.Auto))) {
        PianoPairs(file, rng, first);
        continue;
      }
      var patterns = drum ? file.drums : file.chords;
      var history = drum ? new StyleFile.DrumHistory() : null;
      for (int start = 0; start < BeatCount(); ) {
        int end = !drum && file.pairedComp ? BeatCount() : PhraseEnd(start);
        for (var e : file.Sequence(patterns, rng, end - start, start, history)) {
          sourceRule = e.rule;
          if (drum) {
            Drum(e.hit, first + e.at);
            continue;
          }
          int bar = (int) ((e.at + .00001) / 4);
          boolean anticipate =
              file.pairedComp
                  && bar % 2 == 0
                  && bar + 1 < BarCount()
                  && Math.abs(e.hit.at - 3.5) < .00001;
          var chord = anticipate ? Chord(bar + 1, 0) : Chord(bar, e.at - 4 * bar + .00001);
          double onset = Math.max(0, e.at - e.push);
          if (file.pairedComp && backing.instrument == 0)
            BossaAttack(
                onset,
                anticipate ? form[bar + 1][0] : form[bar][(int) e.at % 4],
                chord,
                e.hit.volume);
          if (NylonComp()) {
            strums.add(
                new Strum()
                    .withId(Arr.indexOf(chords, chord))
                    .withAt(onset)
                    .withLength(Math.max(.05, (e.end - onset) * .93))
                    .withRule(e.rule)
                    .withGain(e.hit.volume));
          } else Comp(first + onset, chord, e.end - onset, e.hit.volume);
        }
        start = end;
      }
      if (!drum && NylonComp()) GuitarLine(file, first);
    }
  }

  static class BossaRules {
    static class Range {
      public int 最低音, 最高音, 回落阈值, 最大跳进;
    }

    static class Weights {
      public int 根音, 五音, 三音, 七音;

      public int Total() {
        return 根音 + 五音 + 三音 + 七音;
      }

      int Draw(SeedRandom rng) {
        int n = rng.Next(Total());
        if (n < 根音) return 1;
        if (n < 根音 + 五音) return 5;
        return n < 根音 + 五音 + 三音 ? 3 : 7;
      }
    }

    static class Fill {
      public Weights 二拍后, 四拍后;
    }

    static class Pattern {
      public int 编号, intensity;
      public double 权重;
      public StyleFile.Step[] steps;
    }

    static class Group {
      public Pattern[] 音型;
      public double total;

      Pattern Pick(SeedRandom rng) {
        double draw = rng.NextDouble() * total;
        for (var p : 音型) if ((draw -= p.权重) < 0) return p;
        throw new IllegalArgumentException("Bossa Nova 权重错误");
      }
    }

    public Range 演奏限制;
    public Fill 反拍;
    public Group 四拍和弦, 两拍和弦, 一拍和弦;
    public float 基础力度;
    public double 时值比例, 换根趋近概率, 下行趋近概率;

    Group For(int beats) {
      return beats == 4 ? 四拍和弦 : beats == 2 ? 两拍和弦 : 一拍和弦;
    }

    static BossaRules Parse(String json) {
      var d = Json.read(json, BossaRules.class);
      var r = d.演奏限制;
      if (r == null
          || r.最低音 < 0
          || r.最高音 > 127
          || r.最高音 - r.最低音 < 11
          || r.回落阈值 < r.最低音
          || r.回落阈值 > r.最高音
          || r.最大跳进 < 1
          || r.最大跳进 > 7
          || d.基础力度 <= 0
          || d.基础力度 > 1
          || d.时值比例 <= 0
          || d.时值比例 > 1
          || d.换根趋近概率 < 0
          || d.换根趋近概率 > 1
          || d.下行趋近概率 < 0
          || d.下行趋近概率 > 1) throw new IllegalArgumentException("检查 Bossa 音域、力度、时值比例及趋近概率");
      var b = d.反拍;
      for (var w : new Weights[] {b.二拍后, b.四拍后})
        if (w == null || w.Total() <= 0 || w.根音 < 0 || w.五音 < 0 || w.三音 < 0 || w.七音 < 0)
          throw new IllegalArgumentException("每组落音权重须非负且不能全为零");
      int number = 0;
      for (int beats : new int[] {4, 2, 1}) {
        var g = d.For(beats);
        if (g.音型 == null) throw new IllegalArgumentException("缺少 Bossa 音型");
        for (var p : g.音型) {
          if (p.编号 != ++number
              || p.权重 < 0
              || p.intensity < 0
              || p.intensity > 150
              || p.steps == null) throw new IllegalArgumentException("检查 Bossa 编号、权重及力度");
          double t = 0;
          for (var s : p.steps) {
            double end = t + StyleFile.Duration(s.duration);
            boolean fill = t == 1.5 || t == 3.5;
            double boundary = t < 2 ? Math.min(beats, 2) : 4;
            if (s.velocity < 1
                || s.velocity > 127
                || t >= beats
                || !Objects.equals(s.action, (fill ? "F" : t == 0 ? "B" : "P"))
                || (end != boundary && (fill || beats == 1 || end != boundary - .5)))
              throw new IllegalArgumentException(
                  "Bossa #" + number + " 仅允许首拍 B、第三拍 P、2& 和 4& 补音 F");
            t = end;
          }
          if (t != beats)
            throw new IllegalArgumentException("Bossa #" + number + " 应为 " + beats + " 拍");
          if (beats == 4 && p.权重 > 0 && p.steps.length != 4)
            throw new IllegalArgumentException("四拍贝斯必须包含 1、2&、3、4&，请使用 B4. F8 P4. F8");
          g.total += p.权重;
        }
        if (g.total <= 0) throw new IllegalArgumentException(beats + " 拍权重不能全为零");
      }
      return d;
    }
  }

  static class BossaNote {
    public int fallback, pc, rule;
    public boolean approach, bridge;
    public float gain;
    public double at, length;

    BossaNote withAt(double v) {
      this.at = v;
      return this;
    }

    BossaNote withLength(double v) {
      this.length = v;
      return this;
    }

    BossaNote withFallback(int v) {
      this.fallback = v;
      return this;
    }

    BossaNote withPc(int v) {
      this.pc = v;
      return this;
    }

    BossaNote withApproach(boolean v) {
      this.approach = v;
      return this;
    }

    BossaNote withBridge(boolean v) {
      this.bridge = v;
      return this;
    }

    BossaNote withRule(int v) {
      this.rule = v;
      return this;
    }

    BossaNote withGain(float v) {
      this.gain = v;
      return this;
    }
  }

  void PlayBossa(int first) {
    var d = BossaRules.Parse(Preview.Files.get("bossanova.json"));
    var stats = Preview.Stats.assign("bass", new Dict<Integer, Double>());
    var groups = Preview.Groups.assign("bass", new Dict<Integer, Integer>());
    for (int beats : new int[] {4, 2, 1})
      for (var p : d.For(beats).音型) {
        stats.put(p.编号 - 1, p.权重 / d.For(beats).total);
        groups.put(p.编号 - 1, beats);
      }
    var rhythm = new SeedRandom(13291 + backing.variation * 73);
    var rng = new SeedRandom(17837 + backing.variation * 109);
    var notes = new Seq<BossaNote>();
    for (int start = 0; start < BeatCount(); ) {
      int end = PhraseEnd(start);
      var chord = Chord(start / 4, start % 4);
      int id = Arr.indexOf(chords, chord), root = chord[0] % 12;
      int next = end < BeatCount() ? Chord(end / 4, end % 4)[0] % 12 : root;
      while (start < end) {
        int beats = StyleFile.BeatBlock(Math.min(end - start, 4 - start % 4));
        var p = d.For(beats).Pick(rhythm);
        double at = start;
        for (var step : p.steps) {
          double len = StyleFile.Duration(step.duration);
          int degree = 1;
          boolean x = false;
          if (Objects.equals(step.action, "P")) degree = 5;
          if (Objects.equals(step.action, "F")) {
            degree =
                beats == 4 ? (at % 4 < 2 ? 1 : 5) : (at % 4 < 2 ? d.反拍.二拍后 : d.反拍.四拍后).Draw(rng);
            x = beats == 2 && at + len == end && root != next && rng.NextDouble() < d.换根趋近概率;
          }
          int pc = (root + Guide(id, degree)) % 12;
          int fallback = beats == 4 ? pc : root;
          if (x) {
            int delta = rng.NextDouble() < d.下行趋近概率 ? 1 : -1;
            pc = (next + delta + 12) % 12;
            if (pc == root) pc = (next - delta + 12) % 12;
          }
          notes.add(
              new BossaNote()
                  .withAt(at)
                  .withLength(len * d.时值比例)
                  .withFallback(fallback)
                  .withPc(pc)
                  .withApproach(x)
                  .withBridge(beats == 4 && at % 4 == 3.5)
                  .withRule(p.编号)
                  .withGain(d.基础力度 * p.intensity / 100f * step.velocity / 127f));
          at += len;
        }
        start += beats;
      }
    }
    Preview.Picks.put("bass", notes.get(0).rule - 1);
    var pitches = BossaOctaves(notes, d.演奏限制);
    for (int i = 1; i + 1 < notes.size(); i++) {
      if (!notes.get(i).bridge) continue;
      int fifth = pitches[i - 1], target = pitches[i + 1];
      int gap = Math.abs(target - fifth);
      if (gap >= 2 && gap <= 4)
        pitches[i] = target - Integer.signum(target - fifth) * (gap == 4 ? 2 : 1);
    }
    for (int i = 0; i < notes.size(); i++) {
      var n = notes.get(i);
      sourceRule = n.rule;
      Add(Voice.Bass, first + n.at, pitches[i], n.length, n.gain, 1, n.at % 2 != 0, 3, null);
    }
  }

  static int[] BossaOctaves(Seq<BossaNote> notes, BossaRules.Range range) {
    int lo = range.最低音, hi = range.最高音, leap = range.最大跳进;
    var parent = new int[notes.size()][hi + 1];
    var prev = new double[hi + 1];
    var cost = new double[hi + 1];
    for (int i = 0; i < notes.size(); i++) {
      var n = notes.get(i);
      for (int p = lo; p <= hi; p++) {
        cost[p] = Double.POSITIVE_INFINITY;
        if (p % 12 != n.pc && p % 12 != n.fallback) continue;
        double local = Math.max(0, p - range.回落阈值) * 2 + (p - lo) * .08;
        if (p % 12 != n.pc) local += 100000;
        if (i == 0) {
          cost[p] = local;
          continue;
        }
        var last = notes.get(i - 1);
        for (int q = Math.max(lo, p - leap); q <= Math.min(hi, p + leap); q++) {
          int distance = Math.abs(p - q);
          if (last.approach && q % 12 == last.pc && distance != 1) continue;
          double value = prev[q] + local + distance;
          if (value < cost[p]) {
            cost[p] = value;
            parent[i][p] = q;
          }
        }
      }
      var temp = cost;
      cost = prev;
      prev = temp;
    }
    int best = lo;
    for (int p = lo + 1; p <= hi; p++) if (prev[p] < prev[best]) best = p;
    if (Double.isInfinite(prev[best])) throw new IllegalArgumentException("Bossa 音域或最大跳进过窄，无法连接根音");
    var result = new int[notes.size()];
    for (int i = notes.size() - 1; i >= 0; i--) {
      result[i] = best;
      best = parent[i][best];
    }
    return result;
  }

  static class BossaKit {
    static class Pair {
      public String name, first, second;
      public int intensity;
      public double weight;
    }

    public String top;
    public int topIntensity, rimIntensity, hatIntensity, kickIntensity;
    public int fill4, fill8, fillIntensity;
    public String[] shortFills, longFills;
    public Pair[] pairs;
    public double total;

    static boolean Valid(String cells) {
      if (Json.empty(cells)) return false;
      char last = '0';
      for (char c : cells.toCharArray()) {
        if (c <= last || c > '8') return false;
        last = c;
      }
      return true;
    }

    static void CheckFills(int chance, String[] grids, int size) {
      if (chance < 0 || chance > 100) throw new IllegalArgumentException("过门概率范围 0–100%");
      if (chance == 0) return;
      if (grids == null
          || grids.length == 0
          || Arr.Exists(
              grids,
              s ->
                  (s == null)
                      || s.length() != size
                      || s.replace("-", "").length() == 0
                      || !Regex.IsMatch(s, "^[rgsShml-]+$")))
        throw new IllegalArgumentException("Bossa 过门需要 " + size + " 个十六分格，使用 r g s S h m l 或 -");
    }

    static BossaKit Parse(String json) {
      var kit = Json.read(json, BossaKit.class);
      if (!Objects.equals(kit.top, "Ride") && !Objects.equals(kit.top, "Brush"))
        throw new IllegalArgumentException("上声部请选择 Ride 或 Brush");
      CheckFills(kit.fill4, kit.shortFills, 4);
      CheckFills(kit.fill8, kit.longFills, 8);
      for (int n :
          new int[] {
            kit.topIntensity,
            kit.rimIntensity,
            kit.hatIntensity,
            kit.kickIntensity,
            kit.fillIntensity
          }) if (n < 0 || n > 150) throw new IllegalArgumentException("鼓组力度范围 0–150%");
      if (kit.pairs == null) throw new IllegalArgumentException("缺少两小节组合");
      for (var p : kit.pairs) {
        if (p == null || !Valid(p.first) || !Valid(p.second))
          throw new IllegalArgumentException("每小节填写 1–8 的递增格号，例如 147");
        if (p.intensity < 0 || p.intensity > 150 || p.weight < 0 || p.weight > 100000)
          throw new IllegalArgumentException("检查组合力度及权重");
        kit.total += p.weight;
      }
      if (kit.total <= 0) throw new IllegalArgumentException("至少启用一个两小节组合");
      return kit;
    }

    int Pick(SeedRandom rng) {
      double draw = rng.NextDouble() * total;
      for (int i = 0; i < pairs.length; i++) if ((draw -= pairs[i].weight) < 0) return i;
      throw new IllegalArgumentException("检查两小节权重");
    }
  }

  void BossaDrums(int first) {
    var kit = BossaKit.Parse(Preview.Files.get("bossaDrums.json"));
    var stats = Preview.Stats.assign("drums", new Dict<Integer, Double>());
    var groups = Preview.Groups.assign("drums", new Dict<Integer, Integer>());
    for (int i = 0; i < kit.pairs.length; i++) {
      groups.put(i, 8);
      stats.put(i, kit.pairs[i].weight / kit.total);
    }
    boolean brush = Objects.equals(kit.top, "Brush");
    PhraseCrashes(first, brush, null);
    var rng = new SeedRandom(31847 + backing.variation * 113);
    var fillRng = new SeedRandom(41851 + backing.variation * 113);
    int[] last = {-1, -1};
    for (int bar = 0; bar < BarCount(); bar += 2) {
      int index = kit.Pick(rng);
      var pair = kit.pairs[index];
      if (bar == 0) Preview.Picks.put("drums", index);
      sourceRule = index + 1;
      Preview.DrumRules.add(new Marker(4 * bar, sourceRule, "bossa"));
      for (int half = 0; half < 2 && bar + half < BarCount(); half++) {
        String rim = half == 0 ? pair.first : pair.second;
        int number = bar + half + 1;
        double down = first + 4 * (number - 1);
        float level = pair.intensity * .01f;
        String fill = "";
        if (number % 4 == 0 && number < BarCount() && kit.fillIntensity > 0 && level > 0) {
          int kind = number % 8 == 0 ? 1 : 0;
          if (fillRng.Next(100) < (kind == 1 ? kit.fill8 : kit.fill4)) {
            var grids = kind == 1 ? kit.longFills : kit.shortFills;
            int pick = fillRng.Next(grids.length);
            if (pick == last[kind] && grids.length > 1)
              pick = (pick + 1 + fillRng.Next(grids.length - 1)) % grids.length;
            last[kind] = pick;
            fill = grids[pick];
          }
        }
        for (int cell = 1; cell <= 8; cell++) {
          double at = down + (cell - 1) * .5;
          float top = level * kit.topIntensity * .01f * (cell % 2 == 1 ? .83f : .61f);
          JazzKitHit(
              new StyleFile.Hit().withPart("Ride_Cymbal_1").withLength(.5).withVolume(top),
              at,
              brush);
          if ((cell - 1) * 2 < 16 - fill.length() && rim.indexOf((char) ('0' + cell)) >= 0)
            JazzKitHit(
                new StyleFile.Hit()
                    .withPart("Side_Stick")
                    .withLength(.5)
                    .withVolume(level * kit.rimIntensity * .01f),
                at,
                brush);
          if (cell == 3 || cell == 7)
            Drum(
                new StyleFile.Hit()
                    .withPart("Pedal_Hi-Hat")
                    .withLength(.5)
                    .withVolume(level * kit.hatIntensity * .01f),
                at);
          if (cell == 1 || cell == 4 || cell == 5 || cell == 8)
            Drum(
                new StyleFile.Hit()
                    .withPart("Acoustic_Bass_Drum")
                    .withLength(.5)
                    .withVolume(level * kit.kickIntensity * .01f * (cell % 2 == 1 ? 1f : .74f)),
                at);
        }
        if (fill.length() == 0) continue;
        sourceRule = fill.length() == 4 ? -8 : -9;
        for (int j = 0; j < fill.length(); j++) {
          char c = fill.charAt(j);
          if (c == '-') continue;
          String part =
              c == 'r'
                  ? "Side_Stick"
                  : c == 'h'
                      ? "Hi-Mid_Tom"
                      : c == 'm' ? "Low_Tom" : c == 'l' ? "Low_Floor_Tom" : "Acoustic_Snare";
          float strength =
              c == 'g' ? .18f : c == 'r' ? .83f : c == 's' ? .70f : c == 'S' ? 1f : .84f;
          JazzKitHit(
              new StyleFile.Hit()
                  .withPart(part)
                  .withLength(.25)
                  .withVolume(level * strength * kit.fillIntensity * .01f),
              down + 4 - (fill.length() - j) * .25,
              brush);
        }
        sourceRule = index + 1;
      }
    }
    sourceRule = 0;
  }

  public static int[] tuning = {40, 45, 50, 55, 59, 64};

  static class Grip {
    public int[] fret = {-1, -1, -1, -1, -1, -1}, finger = new int[6];
    public int position, low, high;
    public double effort;
  }

  public static Dict<Integer, Seq<Grip>> grips;
  public static String GuitarFolder;

  static void LoadGrips() {
    if (grips != null) return;
    var table = new Dict<Integer, Seq<Grip>>();
    for (String row :
        Json.text(java.nio.file.Path.of(GuitarFolder, "Guitar", "Grips.txt")).lines().toList()) {
      var g = new Grip();
      int mask = 0, min = 13, max = 0, last = -1, count = 0;
      for (String entry : row.split(" ")) {
        int code = Integer.parseInt(entry), s = code / 1000 - 1, f = code % 1000 / 10;
        if (s <= last || s >= 6 || f > 12)
          throw new IllegalArgumentException("Invalid guitar shape");
        g.fret[s] = f;
        g.finger[s] = code % 10;
        int p = tuning[s] + f;
        if (last < 0) g.low = p;
        if (last >= 0 && s > last + 1) g.effort += 1;
        last = s;
        count++;
        g.high = p;
        mask |= 1 << (p % 12);
        if (f > 0) min = Math.min(min, f);
        max = Math.max(max, f);
      }
      g.position = max == 0 ? 1 : min;
      g.effort += Math.max(0, max - g.position - 1) * 1.6 + (count == 3 ? 2 : 0);
      if (!table.containsKey(mask)) table.put(mask, new Seq<Grip>());
      table.get(mask).add(g);
    }
    grips = table;
  }

  static class Strum {
    public int id, rule;
    public double at, length;
    public float gain;
    public boolean early, sub;

    Strum withId(int v) {
      this.id = v;
      return this;
    }

    Strum withAt(double v) {
      this.at = v;
      return this;
    }

    Strum withLength(double v) {
      this.length = v;
      return this;
    }

    Strum withGain(float v) {
      this.gain = v;
      return this;
    }

    Strum withRule(int v) {
      this.rule = v;
      return this;
    }

    Strum withSub(boolean v) {
      this.sub = v;
      return this;
    }

    Strum withEarly(boolean v) {
      this.early = v;
      return this;
    }
  }

  public Seq<Strum> strums = new Seq<Strum>();
  public int GuitarCapo;

  static class GripPath {
    public Grip grip;
    public GripPath prev;
    public int topBar;
    public String label;
    public double cost;

    GripPath withGrip(Grip v) {
      this.grip = v;
      return this;
    }

    GripPath withLabel(String v) {
      this.label = v;
      return this;
    }

    GripPath withCost(double v) {
      this.cost = v;
      return this;
    }
  }

  static double Move(Grip a, Grip b) {
    int shift = Math.abs(a.position - b.position);
    int step = Math.abs(a.high - b.high), excess = Math.max(0, step - 2);
    double cost = shift * 2 + shift * shift + (step == 0 ? 3 : step - 1) + 6 * excess * excess;
    if (shift > 3) cost += 12 * (shift - 3) * (shift - 3);
    for (int s = 0; s < 6; s++) {
      int x = a.fret[s], y = b.fret[s];
      if (x == y) {
        if (x >= 0) cost -= a.finger[s] == b.finger[s] ? 3 : 2;
      } else cost += x < 0 || y < 0 ? 2.4 : Math.abs(x - y) * 1.2;
    }
    return cost;
  }

  static Seq<GripPath> GuitarOptions(Strum hit, int capo) {
    int id = hit.id, root = UpperRoot(id);
    String label = symbols[id], upper = label.split("/")[0];
    String type = upper.substring(upper.charAt(1) == 'b' || upper.charAt(1) == '#' ? 2 : 1);
    if (hit.sub) {
      root = (root + 1) % 12;
      label = "C Db D Eb E F Gb G Ab A Bb B".split(" ")[root] + "7b9";
      type = "7b9";
    }
    var options = new Seq<GripPath>();
    int gripRoot = root;
    class Finder {
      void Find(String name, double penalty, int... degrees) {
        int mask = 0;
        for (int d : degrees) mask |= 1 << ((gripRoot + 12 + d - capo) % 12);
        Seq<Grip> matches;
        if (!(grips.containsKey(mask) && Objects.nonNull(matches = grips.get(mask)))) return;
        for (var g : matches) {
          int top = g.high + capo;
          if (top > 69) continue;
          int below = Math.max(0, 65 - top), above = Math.max(0, top - 67);
          double register = .45 * below * below + 1.8 * above * above;
          boolean pastHeel = false;
          for (int f : g.fret) if (f + capo > 12) pastHeel = true;
          if (pastHeel) continue;
          options.add(
              new GripPath()
                  .withGrip(g)
                  .withLabel(name)
                  .withCost(
                      penalty
                          + g.effort
                          + register
                          + Math.max(0, 49 - g.low - capo)
                          + Math.max(0, g.position + capo - 8)));
        }
      }
    }
    var finder = new Finder();
    switch (type) {
      case "m7":
      case "m9":
        if (Objects.equals(type, "m7")) finder.Find(label, 0, 3, 7, 10);
        finder.Find(label.replace("m7", "m9"), 0, 2, 3, 10);
        finder.Find(label.replace("m7", "m9"), 0, 2, 3, 7, 10);
        break;
      case "maj7":
      case "maj9":
        if (Objects.equals(type, "maj7")) finder.Find(label, 0, 4, 7, 11);
        finder.Find(label.replace("maj7", "maj9"), 0, 2, 4, 11);
        finder.Find(label.replace("maj7", "maj9"), 0, 2, 4, 7, 11);
        break;
      case "7":
        finder.Find(label, 2, 4, 7, 10);
        finder.Find(label.replace("7", "7b9"), 0, 1, 4, 10);
        finder.Find(label.replace("7", "7b9"), 0, 1, 4, 7, 10);
        break;
      case "9":
      case "7b9":
      case "7#9":
        int ninth = Objects.equals(type, "9") ? 2 : Objects.equals(type, "7b9") ? 1 : 3;
        finder.Find(label, 0, ninth, 4, 10);
        finder.Find(label, 0, ninth, 4, 7, 10);
        break;
      case "7b5":
        finder.Find(label, 0, 4, 6, 10);
        break;
      case "7b5b9":
        finder.Find(label, 0, 1, 4, 6, 10);
        finder.Find(label, 6, 1, 4, 10);
        break;
      case "7#5":
        finder.Find(label, 0, 4, 8, 10);
        break;
      case "dim7":
        finder.Find(label, 0, 3, 6, 9);
        break;
      case "m7b5":
        finder.Find(label, 0, 3, 6, 10);
        break;
      case "6":
      case "69":
        if (Objects.equals(type, "6")) finder.Find(label, 0, 4, 7, 9);
        finder.Find(Objects.equals(type, "6") ? label + "9" : label, 0, 2, 4, 9);
        finder.Find(Objects.equals(type, "6") ? label + "9" : label, 0, 2, 4, 7, 9);
        break;
      default:
        throw new IllegalArgumentException(label);
    }
    return options;
  }

  void GuitarLine(StyleFile file, int first) {
    if (strums.size() == 0) return;
    LoadGrips();
    var starts = new Seq<Integer>();
    for (int i = 0; i < strums.size(); i++)
      if (i == 0
          || strums.get(i).id != strums.get(i - 1).id
          || strums.get(i).sub != strums.get(i - 1).sub) starts.add(i);
    GripPath best = null;
    for (int capo = 0; capo <= 5; capo++) {
      var rng = new SeedRandom(1271 + backing.variation * 239 + capo * 47);
      Seq<GripPath> prev = null;
      for (int j = 0; j < starts.size(); j++) {
        int start = starts.get(j), end = j + 1 < starts.size() ? starts.get(j + 1) : strums.size();
        int firstBar = (int) (strums.get(start).at / 4),
            lastBar = (int) (strums.get(end - 1).at / 4);
        boolean substitution = Preview.generator && strums.get(start).sub;
        boolean resolving = Preview.generator && j > 0 && strums.get(starts.get(j - 1)).sub;
        var next = new Seq<GripPath>();
        for (var candidate : GuitarOptions(strums.get(start), capo)) {
          double local = candidate.cost + rng.NextDouble() * 7;
          if (prev == null) {
            candidate.cost = local + capo * .6;
            candidate.topBar = firstBar;
            next.add(candidate);
            continue;
          }
          GripPath fresh = null, held = null;
          var entries = new HashMap<Integer, GripPath>();
          for (var old : prev) {
            int since = old.grip.high == candidate.grip.high ? old.topBar : firstBar;
            double cost = old.cost + Move(old.grip, candidate.grip) + local;
            if (resolving && old.prev != null) {
              int into = old.grip.high - old.prev.grip.high,
                  away = candidate.grip.high - old.grip.high;
              int a = Math.abs(into), b = Math.abs(away);
              cost +=
                  110 * (Math.max(0, a - 2) + Math.max(0, b - 2))
                      + (into * away < 0 ? 32 + 12 * (a + b - 2) : 0)
                      + (a == 0 ? 16 : 0)
                      + (b == 0 ? 26 : 0)
                      + 4 * Math.abs(a - 1)
                      + 8 * Math.abs(b - 1);
            }
            if (lastBar - since >= 2) cost += 90;
            int entryKey = old.grip.high * 1024 + since;
            var bestAge = substitution ? entries.get(entryKey) : since == lastBar ? fresh : held;
            if (bestAge != null && bestAge.cost <= cost) continue;
            if (bestAge == null) {
              bestAge = new GripPath().withGrip(candidate.grip).withLabel(candidate.label);
              if (substitution) entries.put(entryKey, bestAge);
              else if (since == lastBar) fresh = bestAge;
              else held = bestAge;
              next.add(bestAge);
            }
            bestAge.cost = cost;
            bestAge.prev = old;
            bestAge.topBar = since;
          }
        }
        prev = next;
      }
      for (var path : prev)
        if (best == null || path.cost < best.cost) {
          best = path;
          GuitarCapo = capo;
        }
    }
    if (best == null) throw new IllegalArgumentException("No playable rootless grip");
    var plan = new GripPath[starts.size()];
    for (int i = plan.length - 1; i >= 0; i--) {
      plan[i] = best;
      best = best.prev;
    }
    var touch = new SeedRandom(857 + backing.variation * 149);
    int group = 0;
    for (int i = 0; i < strums.size(); i++) {
      if (group + 1 < starts.size() && i == starts.get(group + 1)) group++;
      var hit = strums.get(i);
      var path = plan[group];
      var g = path.grip;
      int begin = sounds.size();
      double weight = 0, sum = 0;
      for (int s = 0; s < 6; s++) {
        if (g.fret[s] < 0) continue;
        double span = file.pairedComp ? file.touchMs : 8;
        double offset = (s + touch.NextDouble()) / 6 * span * .001;
        float strength =
            (float)
                (1
                    + (touch.NextDouble() * 2 - 1)
                        * (file.pairedComp ? file.touchPercent * .01 : .05));
        int pitch = tuning[s] + GuitarCapo + g.fret[s];
        Add(
            Voice.Guitar,
            first + hit.at,
            pitch,
            hit.length,
            .067f * hit.gain * voicing.intensity * strength,
            -1,
            false,
            2,
            null);
        var note = sounds.get(sounds.size() - 1);
        note.touchOffset = offset;
        sum += offset * strength;
        weight += strength;
        note.rule = hit.rule;
        note.gridAt = hit.at;
        note.pianoChord = path.label;
        note.earlyChord = hit.early ? path.label : null;
        note.guitarString = 6 - s;
        note.fret = g.fret[s];
        note.finger = g.finger[s];
        sounds.set(sounds.size() - 1, note);
      }
      for (int j = begin; j < sounds.size(); j++) {
        var n = sounds.get(j);
        n.touchOffset -= sum / weight;
        sounds.set(j, n);
      }
    }
  }
}
