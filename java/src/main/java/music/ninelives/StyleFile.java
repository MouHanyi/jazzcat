package music.ninelives;

import java.util.*;

class StyleFile {
  static class Hit {
    public String part, action, direction;
    public double at, length;
    public float volume;

    Hit withPart(String v) {
      this.part = v;
      return this;
    }

    Hit withLength(double v) {
      this.length = v;
      return this;
    }

    Hit withVolume(float v) {
      this.volume = v;
      return this;
    }

    Hit withAction(String v) {
      this.action = v;
      return this;
    }

    Hit withDirection(String v) {
      this.direction = v;
      return this;
    }

    Hit withAt(double v) {
      this.at = v;
      return this;
    }
  }

  static class Pattern {
    public int number;
    public Seq<Hit> hits = new Seq<Hit>();
    public double beats, weight = 1, push;
    public boolean paired;
    public int rideMask;

    Pattern withWeight(double v) {
      this.weight = v;
      return this;
    }

    Pattern withPush(double v) {
      this.push = v;
      return this;
    }

    Pattern withBeats(double v) {
      this.beats = v;
      return this;
    }

    Pattern withPaired(boolean v) {
      this.paired = v;
      return this;
    }
  }

  public Seq<Pattern> bass = new Seq<Pattern>(),
      drums = new Seq<Pattern>(),
      snare = new Seq<Pattern>(),
      chords = new Seq<Pattern>();
  public double swing, compSwing, drumSwing, rideContinuity, kickChance;
  public boolean splitKit, pairedComp, brushMode;
  public double subChance, touchMs, touchPercent;
  public int pianoExpression, pianoSpace;
  public float hatGain, kickGain;
  public int fill4, fill8;
  public float fillGain, snareGhostGain;
  public int snareGhostChance;
  public String[] shortFills, longFills;
  public String[] oneBeatResponses, twoBeatResponses;
  public float responseGain;
  public int bassLow = 31, bassHigh = 48, bassBase = 40, chordLow = 36, chordHigh = 84;
  public String name = "", comments = "", voicingType = "open", voicingName = "";

  static int Pitch(String value) {
    var m = Regex.Match(value, "^([a-g])([#b]?)(\\+*|-*)$");
    if (!m.matches()) throw new IllegalArgumentException("音高格式无效 " + value + "，例如 g--、d-、c、f#+");
    int n = 60 + new int[] {9, 11, 0, 2, 4, 5, 7}[value.charAt(0) - 'a'];
    String accidental = m.group(2), oct = m.group(3);
    n +=
        (Objects.equals(accidental, "#") ? 1 : Objects.equals(accidental, "b") ? -1 : 0)
            + oct.length() * (oct.startsWith("-") ? -12 : 12);
    if (n < 0 || n > 127) throw new IllegalArgumentException("音高超出 MIDI 范围 " + value);
    return n;
  }

  int BassRegister(int pitch, int reference, String direction) {
    int best = -1, cost = Integer.MAX_VALUE;
    for (int n = bassLow; n <= bassHigh; n++) {
      if ((n - pitch) % 12 != 0) continue;
      int d = Math.abs(n - reference);
      if ((Objects.equals(direction, "U") && n <= reference)
          || (Objects.equals(direction, "D") && n >= reference)) d += 128;
      if (d < cost) {
        best = n;
        cost = d;
      }
    }
    if (best < 0) throw new IllegalArgumentException(name + " 贝斯音域不含所需音级，请拓宽音域");
    return best;
  }

  public static Dict<String, StyleFile> cache = new Dict<String, StyleFile>();

  static void Reset() {
    cache.clear();
  }

  static StyleFile Get(String name) {
    StyleFile result;
    if (!(cache.containsKey(name) && Objects.nonNull(result = cache.get(name)))) {
      result = new StyleFile(Preview.Files.get(name + ".json"));
      cache.add(name, result);
    }
    return result;
  }

  StyleFile(double ratio) {
    swing = compSwing = ratio;
  }

  static class Step {
    public String action, duration, direction;
    public int velocity;
  }

  static class Lane {
    public int intensity;
    public String part;
    public Step[] steps;

    Lane withPart(String v) {
      this.part = v;
      return this;
    }

    Lane withIntensity(int v) {
      this.intensity = v;
      return this;
    }

    Lane withSteps(Step[] v) {
      this.steps = v;
      return this;
    }
  }

  static class Rule {
    public int intensity;
    public double weight;
    public String push;
    public Lane[] tracks;

    Rule withWeight(double v) {
      this.weight = v;
      return this;
    }

    Rule withIntensity(int v) {
      this.intensity = v;
      return this;
    }

    Rule withTracks(Lane[] v) {
      this.tracks = v;
      return this;
    }
  }

  static class DrumRule {
    public int intensity;
    public double weight;
    public Step[] steps;
  }

  static class Definition {
    public boolean splitKit, pianoOnly;
    public double subChance, touchMs, touchPercent;
    public int pianoExpression, pianoSpace;
    public int hatIntensity, kickIntensity;
    public int fill4, fill8, fillIntensity;
    public int snareGhostChance, snareGhostIntensity;
    public String[] shortFills, longFills;
    public String[] oneBeatResponses, twoBeatResponses;
    public int responseIntensity;
    public double kickChance;
    public DrumRule[] ride, snare;
    public int version;
    public String top,
        name,
        comments,
        bassLow,
        bassHigh,
        bassBase,
        chordLow,
        chordHigh,
        voicingType,
        voicingName;
    public double swing, compSwing, drumSwing, rideContinuity;
    public Rule[] bass, piano, drums;
    public Arrangement.BossaKit.Pair[] pairs;
  }

  public static Regex time =
      new Regex(
          "^(?:1|2|4|8|16|32|64|120|480)(?:/3)?\\.?(?:\\+(?:1|2|4|8|16|32|64|120|480)(?:/3)?\\.?)*$");

  static double Num(String s) {
    return Double.parseDouble(s);
  }

  static double Duration(String token) {
    if (!time.IsMatch(token)) throw new IllegalArgumentException("无效时值 " + token);
    double sum = 0;
    for (String item : token.split("\\+")) {
      var parts = item.replace(".", "").split("/");
      double value = 4 / Num(parts[0]);
      if (parts.length > 1) value *= (Num(parts[1]) - 1) / Num(parts[1]);
      if (item.endsWith(".")) value *= 1.5;
      sum += value;
    }
    if (sum <= 0 || Double.isInfinite(sum)) throw new IllegalArgumentException(token);
    return sum;
  }

  static float Intensity(int percent) {
    if (percent < 0 || percent > 150) throw new IllegalArgumentException("力度需要在 0–150% 之间");
    return percent / 100f;
  }

  static void Track(Pattern pattern, String part, Step[] steps, float intensity) {
    if (steps == null || steps.length == 0) throw new IllegalArgumentException("空声部 " + part);
    double pos = 0;
    for (var step : steps) {
      if (!Regex.IsMatch(
              (step.action != null ? step.action : ""),
              Json.empty(part) ? "^([BCAS=XR]|X[b#]?[1-9]\\d?)$" : "^[XR]$")
          || step.velocity < 0
          || step.velocity > 127
          || !Regex.IsMatch((step.direction != null ? step.direction : ""), "^[UD]?$"))
        throw new IllegalArgumentException("无效音符或力度 " + part + " " + step.action);
      double length = Duration(step.duration);
      if (!Objects.equals(step.action, "R"))
        pattern.hits.add(
            new Hit()
                .withPart(part)
                .withAction(step.action)
                .withDirection((step.direction != null ? step.direction : ""))
                .withAt(pos)
                .withLength(length)
                .withVolume(step.velocity / 127f * intensity));
      pos += length;
    }
    pattern.beats = Math.max(pattern.beats, pos);
  }

  void CompilePart(DrumRule[] rules, Seq<Pattern> target, String part) {
    if (rules == null || rules.length == 0)
      throw new IllegalArgumentException("缺少 " + part + " 规则");
    Compile(
        Arrays.stream(rules)
            .map(
                r ->
                    new Rule()
                        .withWeight(r.weight)
                        .withIntensity(r.intensity)
                        .withTracks(
                            new Lane[] {
                              new Lane().withPart(part).withIntensity(100).withSteps(r.steps)
                            }))
            .toArray(Rule[]::new),
        target);
    for (int size : new int[] {1, 2, 4})
      if (!target.Exists(p -> BeatGroup(p) == size))
        throw new IllegalArgumentException(part + " 缺少 " + size + " 拍规则");
  }

  void Compile(Rule[] rules, Seq<Pattern> target) {
    if (rules == null) throw new IllegalArgumentException(name + " 缺少规则列表");
    for (int i = 0; i < rules.length; i++) {
      var rule = rules[i];
      var p =
          new Pattern()
              .withWeight(rule.weight)
              .withPush(Json.empty(rule.push) ? 0 : Duration(rule.push));
      if (!(p.weight >= 0 && p.weight <= 10000 && p.push <= 1)
          || rule.tracks == null
          || rule.tracks.length == 0)
        throw new IllegalArgumentException(name + " 规则 " + (i + 1) + " 权重、提前量或声部无效");
      p.number = i;
      for (var lane : rule.tracks) {
        if ((target == drums || target == snare) == Json.empty(lane.part))
          throw new IllegalArgumentException(name + " 鼓件名称无效");
        Track(
            p,
            lane.part,
            lane.steps,
            Intensity(rule.intensity) * (target == drums ? Intensity(lane.intensity) : 1f));
      }
      if (target == drums && BeatGroup(p) == 4)
        for (var h : p.hits)
          if (Objects.equals(h.part, "Ride_Cymbal_1") && Math.abs(h.at % 1 - .5) < .00001)
            p.rideMask |= 1 << (int) h.at;
      if (p.weight > 0) target.add(p);
    }
  }

  StyleFile(String text) {
    var d = Json.read(text, Definition.class);
    if (d.version != 2) throw new IllegalArgumentException("风格版本不支持");
    name = d.name;
    comments = d.comments;
    swing = d.pianoOnly ? .5 : d.swing;
    compSwing = d.compSwing;
    drumSwing = d.drumSwing == 0 ? compSwing : d.drumSwing;
    rideContinuity = d.rideContinuity;
    if (!(drumSwing >= .5 && drumSwing <= .75 && rideContinuity >= 0 && rideContinuity <= 1))
      throw new IllegalArgumentException(name + " 鼓 Swing 范围 0.5–0.75，Ride 延续概率范围 0–1");
    if (!(swing >= .5 && swing <= .75 && compSwing >= .5 && compSwing <= .75))
      throw new IllegalArgumentException(name + " Swing 须在 0.5–0.75 之间");
    if (!d.pianoOnly) {
      bassLow = Pitch(d.bassLow);
      bassHigh = Pitch(d.bassHigh);
      bassBase = Pitch(d.bassBase);
    }
    chordLow = Pitch(d.chordLow);
    chordHigh = Pitch(d.chordHigh);
    voicingName = d.voicingName;
    voicingType = d.voicingType;
    pairedComp = d.pianoOnly && d.pairs != null && d.pairs.length > 0;
    touchMs = d.touchMs;
    pianoExpression = d.pianoExpression;
    pianoSpace = d.pianoSpace;
    if (!(touchMs >= 0
        && touchMs <= 20
        && pianoExpression >= 0
        && pianoExpression <= 100
        && pianoSpace >= 0
        && pianoSpace <= 100)) throw new IllegalArgumentException("触键时间 0–20 ms，钢琴表情与留白 0–100%");
    if (pairedComp) {
      subChance = d.subChance;
      touchPercent = d.touchPercent;
      if (!(subChance >= 0 && subChance <= 100 && touchPercent >= 0 && touchPercent <= 20))
        throw new IllegalArgumentException("代理概率 0–100%，力度偏差 0–20%");
      for (int i = 0; i < d.pairs.length; i++) {
        var pair = d.pairs[i];
        if (pair == null || !(pair.weight >= 0 && pair.weight <= 10000))
          throw new IllegalArgumentException("两小节和弦权重无效");
        var p = new Pattern().withWeight(pair.weight).withBeats(8).withPaired(true);
        p.number = i;
        float gain = Intensity(pair.intensity);
        for (int half = 0; half < 2; half++) {
          String cells = half == 0 ? pair.first : pair.second;
          int last = -1;
          if (Json.empty(cells)) throw new IllegalArgumentException("每小节至少需要一个和弦起音");
          for (char cell : cells.toCharArray()) {
            int n = cell - '1';
            if (n <= last || n > 7) throw new IllegalArgumentException("和弦格号应为递增的 1–8");
            last = n;
            p.hits.add(
                new Hit()
                    .withAction("X")
                    .withAt(4 * half + n * .5)
                    .withLength(.5)
                    .withVolume(gain * (n % 2 == 0 ? .71f : .62f)));
          }
        }
        if (p.weight > 0) chords.add(p);
      }
      if (chords.size() == 0) throw new IllegalArgumentException("至少启用一组两小节和弦");
    } else Compile(d.piano, chords);
    splitKit = d.splitKit;
    if (!d.pianoOnly) Compile(d.bass, bass);
    if (splitKit) {
      if (!Json.empty(d.top) && !Objects.equals(d.top, "Ride") && !Objects.equals(d.top, "Brush"))
        throw new IllegalArgumentException("请选择 Ride 或 Brush");
      brushMode = Objects.equals(d.top, "Brush");
      CompilePart(d.ride, drums, "Ride_Cymbal_1");
      CompilePart(d.snare, snare, "Acoustic_Snare");
      hatGain = Intensity(d.hatIntensity);
      kickGain = Intensity(d.kickIntensity);
      kickChance = d.kickChance;
      fill4 = d.fill4;
      fill8 = d.fill8;
      fillGain = Intensity(d.fillIntensity);
      snareGhostGain = Intensity(d.snareGhostIntensity);
      snareGhostChance = d.snareGhostChance;
      if (snareGhostChance < 0 || snareGhostChance > 100)
        throw new IllegalArgumentException("军鼓鬼音概率范围 0–100%");
      shortFills = d.shortFills;
      longFills = d.longFills;
      responseGain = Intensity(d.responseIntensity);
      oneBeatResponses = d.oneBeatResponses;
      twoBeatResponses = d.twoBeatResponses;
      if (responseGain > 0) {
        CheckResponses(oneBeatResponses, 3);
        CheckResponses(twoBeatResponses, 6);
      }
      if (fill4 < 0 || fill4 > 100 || fill8 < 0 || fill8 > 100)
        throw new IllegalArgumentException("过门概率范围 0–100%");
      if (fill4 > 0) CheckFills(shortFills, 3);
      if (fill8 > 0) CheckFills(longFills, 6);
      if (!(kickChance >= 0 && kickChance <= 1)) throw new IllegalArgumentException("底鼓概率范围 0–1");
    } else if (!d.pianoOnly) Compile(d.drums, drums);
    if (bassLow > bassHigh || chordLow > chordHigh)
      throw new IllegalArgumentException(name + " 音域下限不能高于上限");
    if (!d.pianoOnly && bassHigh - bassLow < 11)
      throw new IllegalArgumentException(name + " 贝斯音域需容纳十二个音级");
    if (!Objects.equals(voicingType, "open") && !Objects.equals(voicingType, "closed"))
      throw new IllegalArgumentException("排列类型须为 open 或 closed");
  }

  static double Warp(double b, HashSet<Integer> swungBeats, double swing) {
    double beat = Math.floor(b), fraction = b - beat;
    if (!swungBeats.contains((int) beat)) return b;
    return beat
        + (fraction <= .5 ? fraction * 2 * swing : swing + (fraction - .5) * 2 * (1 - swing));
  }

  static class Event {
    public boolean lastInPhrase;
    public int rule;
    public Hit hit;
    public double at, end, push;

    Event withAt(double v) {
      this.at = v;
      return this;
    }

    Event withEnd(double v) {
      this.end = v;
      return this;
    }

    Event withHit(Hit v) {
      this.hit = v;
      return this;
    }

    Event withPush(double v) {
      this.push = v;
      return this;
    }

    Event withLastInPhrase(boolean v) {
      this.lastInPhrase = v;
      return this;
    }
  }

  static int BeatBlock(double beats) {
    if (beats >= 4 - .00001) return 4;
    if (beats >= 2 - .00001) return 2;
    if (beats >= 1 - .00001) return 1;
    return 0;
  }

  static int BeatGroup(Pattern p) {
    if (p.paired) return 8;
    int block = BeatBlock(p.beats);
    return Math.abs(p.beats - block) < .00001 ? block : 0;
  }

  static class DrumHistory {
    public int next = -1, mask;
  }

  Seq<Event> Sequence(
      Seq<Pattern> patterns, SeedRandom rng, double duration, int start, DrumHistory history) {
    var yielded = new Seq<Event>();
    {
      var events = new Seq<Event>();
      var swung = new HashSet<Integer>();
      double cursor = 0;
      while (cursor < duration - .00001) {
        int block = pairedComp && patterns == chords ? 8 : BeatBlock(duration - cursor);
        if (block == 0) throw new IllegalArgumentException("和弦时长须为整数拍");
        var candidates = patterns.FindAll(p -> BeatGroup(p) == block);
        if (candidates.size() == 0) {
          String part = patterns == bass ? "贝斯" : patterns == drums ? "鼓组" : "和弦";
          throw new IllegalArgumentException(part + "缺少 " + block + " 拍规则，请为该时长至少保留一条正权重规则");
        }
        int offset = start + (int) cursor;
        boolean fullBar = patterns == drums && history != null && block == 4 && offset % 4 == 0;
        if (fullBar
            && history.next == offset
            && rideContinuity > 0
            && rng.NextDouble() < rideContinuity) {
          var matching = candidates.FindAll(p -> p.rideMask == history.mask);
          if (matching.size() > 0) candidates = matching;
        }
        var pattern = Pick(candidates, rng, patterns);
        if (fullBar) {
          history.next = offset + 4;
          history.mask = pattern.rideMask;
        }
        if (patterns == chords || patterns == bass)
          Preview.PatternStarts.add(
              new Marker(
                  Math.max(0, start + cursor - pattern.push),
                  pattern.number + 1,
                  patterns == bass ? "bass" : "chords"));
        if (patterns == drums || patterns == snare)
          Preview.DrumRules.add(
              new Marker(
                  start + cursor,
                  pattern.number + 1,
                  patterns == snare ? "snare" : splitKit ? "ride" : "drums"));
        for (var h : pattern.hits) {
          double at = cursor + h.at, end = at + h.length;
          if (at >= duration - .00001) continue;
          if (Math.abs(at % 1 - .5) < .000001) swung.add((int) at);
          if (Math.abs(end % 1 - .5) < .000001) swung.add((int) end);
          var item =
              new Event()
                  .withHit(h)
                  .withAt(at)
                  .withEnd(end)
                  .withPush(pattern.push)
                  .withLastInPhrase(cursor + block >= duration - .00001);
          item.rule = pattern.number + 1;
          events.add(item);
        }
        cursor += block;
      }
      double ratio = patterns == bass ? swing : patterns == chords ? compSwing : drumSwing;
      for (var e : events) {
        var item = e;
        item.at = start + Warp(e.at, swung, ratio);
        item.end = start + Math.min(duration, Warp(e.end, swung, ratio));
        yielded.add(item);
      }
    }
    return yielded;
  }

  static void CheckResponses(String[] patterns, int size) {
    if (patterns == null
        || patterns.length == 0
        || Arr.Exists(
            patterns,
            s ->
                (s == null)
                    || s.length() != size
                    || !Regex.IsMatch(s, "^[gsShml-]+$")
                    || !Regex.IsMatch(s, "[sS]")
                    || s.contains("---")))
      throw new IllegalArgumentException("短和弦呼应需要 " + size + " 格，每拍有击打，整句含军鼓 s 或 S");
  }

  static void CheckFills(String[] patterns, int size) {
    if (patterns == null
        || patterns.length == 0
        || Arr.Exists(
            patterns,
            s ->
                (s == null)
                    || s.length() != size
                    || !Regex.IsMatch(s, "^[gsShml-]+$")
                    || s.replace("-", "").length() == 0))
      throw new IllegalArgumentException("过门需要 " + size + " 格三连音，使用 g s S h m l 或 -");
  }

  static Pattern Pick(Seq<Pattern> patterns, SeedRandom rng, Seq<Pattern> source) {
    double total = 0;
    for (var p : patterns) total += p.weight;
    if (total <= 0) throw new IllegalArgumentException("该声部至少需要一条正权重规则");
    double value = rng.NextDouble() * total;
    var picked = patterns.get(patterns.size() - 1);
    for (var p : patterns) {
      value -= p.weight;
      if (value < 0) {
        picked = p;
        break;
      }
    }
    Preview.Record((source != null ? source : patterns), total, picked);
    return picked;
  }
}
