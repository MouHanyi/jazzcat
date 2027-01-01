package music.ninelives;

import java.util.*;
import java.util.stream.*;

class Walking extends Arrangement {
  Walking(Chart chart) {
    super(chart);
  }

  Walking(Arrangement arr) {
    super(arr.theme);
    sounds = arr.sounds;
  }

  static class 演奏限制参数 {
    public boolean 末尾和弦保持根音;
    public int 最低音;
    public int 最高音;
    public boolean 第二拍禁用降二级;
    public int 最大跳进;
    public int 衔接最大跳进;
    public int 片段最大跨度;
    public int 变化音解决上限;
  }

  static class 和声评分参数 {
    public double 组合频数对数;

    public int 衔接阈值;
    public double 超过衔接阈值;
    public double 第二拍三或五音;
    public double 第三拍三或五音;
    public double 第三拍七音;
    public double 第三拍其他;
    public double 第三拍音阶外附加;
    public double 上行趋近;
    public double 下行趋近;
  }

  static class 走向评分参数 {
    public double 方向概率对数;
    public double 全局平滑;
    public double 音区平滑;
    public int 中心音;
    public int 中心半径;
    public double 每半音超出;
    public double[] 跳进得分;
    public int 大跳起点;
    public double 大跳后同向或再跳;
    public double 原路返回;
    public double 重复音级型;
    public double 结尾低根音加分 = 6;
    public double 八拍多余转折 = -1.55;
    public double 八拍跳回折返 = -5.5;
    public double 八拍重走 = -4.0;
    public double 八拍平滑连接 = 1.15;
    public double 同和弦顺向加分;
    public double 重复小节;
  }

  static class 路径搜索参数 {
    public int 候选数;
    public double 变化幅度;
    public int 种子基数;
    public int 种子步长;
  }

  static class 发音参数 {
    public double 大跳前时值;
    public double 普通时值;
    public float 根音锚点力度;
    public float 其余强拍力度;
    public float 弱拍力度;
  }

  record HalfRule(int 编号, StyleFile.Step[] steps, double 权重) {}

  static class HalfSettings {

    public float 基础力度;
    public double 时值比例;
    public HalfRule[] 音型;
  }

  static class Vocabulary {
    public double Swing;
    public GhostSettings GhostNotes;
    public WaveSettings 整体波形;
    public HalfSettings 两拍和弦;
    public Map<String, Integer> intensity = new LinkedHashMap<>();

    public int Level(String key) {
      return intensity.getOrDefault(key, 100);
    }

    public HashSet<String> 停用音型 = new HashSet<>();
    public 演奏限制参数 演奏限制;
    public 和声评分参数 和声评分;
    public 走向评分参数 走向评分;
    public 路径搜索参数 路径搜索;
    public 发音参数 发音;
    public Map<String, Integer> patterns;
    public int[][] counts;
  }

  record GhostSettings(
      boolean 启用,
      double 每小节尝试概率,
      double[] 拍位权重,
      double[] 力度范围,
      double[] 时长毫秒,
      double 半音趋近权重倍率,
      boolean 允许连续小节) {}

  record Template(String 名称, String 来源, double[] 偏移) {}

  record WaveSettings(
      boolean 启用, int 规划小节数, double 轮廓强度, double 每半音偏离扣分, double 前瞻权重, Template[] 参考线) {}

  public record WavePlan(int bars, double[] targets, String[] labels) {}

  public record MutedHit(double at, double length, double gain) {}

  public WavePlan WalkWave;
  public List<MutedHit> WalkGhosts = new ArrayList<>();

  record Arc(
      int[] notes,
      int target,
      String shape,
      double prior,
      StyleFile.Pattern rule,
      StyleFile.Event[] rhythm) {
    Arc(int[] n, int t, String s, double p) {
      this(n, t, s, p, null, null);
    }

    int bridge() {
      return ((notes[0] * 128 + notes[1]) * 128 + notes[2]) * 128 + target;
    }
  }

  record PathState(
      int[] line, int root, String last, double score, PathState parent, Arc arc, int at) {}

  static String RuleKey(StyleFile.Pattern p) {
    return String.format(Locale.ROOT, "半句 %02d ", p.number + 1)
        + p.hits.stream()
            .map(
                h ->
                    h.action
                        + (h.length == 1
                            ? "4"
                            : h.length == .5 ? "8" : h.length == 1.5 ? "4." : "(" + h.length + ")"))
            .collect(Collectors.joining(" "));
  }

  static int span(int[] notes) {
    var stats = Arrays.stream(notes).summaryStatistics();
    return stats.getMax() - stats.getMin();
  }

  static StyleFile TwoBeatStyle(Vocabulary model) {
    var h = model.两拍和弦;
    if (model.Swing < .5
        || model.Swing > .75
        || h.基础力度 < 0
        || h.基础力度 > 1
        || h.时值比例 <= 0
        || h.时值比例 > 1) throw new IllegalArgumentException("两拍和弦的 Swing、基础力度或时值比例无效");
    var style = new StyleFile(model.Swing);
    var ids = new HashSet<Integer>();
    for (var r : h.音型) {
      if (r.编号 < 1 || !ids.add(r.编号) || r.权重 < 0 || !Double.isFinite(r.权重))
        throw new IllegalArgumentException("两拍规则 " + r.编号 + " 的编号重复或权重无效");
      if (r.steps == null
          || Arrays.stream(r.steps)
              .anyMatch(
                  x ->
                      !Set.of("B", "C", "S", "A").contains(x.action)
                          || !Set.of("4", "4.", "8").contains(x.duration)))
        throw new IllegalArgumentException("两拍规则 " + r.编号 + " 的音符无效");
      var pattern = new StyleFile.Pattern();
      StyleFile.Track(pattern, "", r.steps, 1f);
      if (pattern == null
          || StyleFile.BeatGroup(pattern) != 2
          || !"B".equals(pattern.hits.getFirst().action)
          || pattern.hits.stream()
              .limit(pattern.hits.size() - 1)
              .anyMatch(x -> "A".equals(x.action)))
        throw new IllegalArgumentException("两拍规则 " + r.编号 + " 须从 B 起步，合计两拍，A 仅用于末音");
      pattern.number = r.编号 - 1;
      pattern.weight = r.权重;
      style.bass.add(pattern);
    }
    if (!style.bass.Exists(p -> p.weight > 0))
      throw new IllegalArgumentException("请保留至少一条正权重的两拍规则");
    return style;
  }

  static List<Arc> TwoBeatArcs(
      int at, int id, int next, StyleFile swing, int[] range, Vocabulary model) {
    var limits = model.演奏限制;
    var result = new ArrayList<Arc>();
    int root = chords[id][0];
    var picker = new BassPicker(swing, 0);
    // Use the original warp and hit volumes. Isolate the singleton draw from preview stats.
    var single = new StyleFile(swing.swing);
    for (var rule : swing.bass.FindAll(p -> p.weight > 0)) {
      String key = RuleKey(rule);
      if (model.停用音型.contains(key)) continue;
      single.bass.clear();
      single.bass.add(rule);
      var events =
          single.Sequence(single.bass, new SeedRandom(0), 2, at, null)
              .toArray(StyleFile.Event[]::new);
      if (events.length == 0 || events[0].at != at || !"B".equals(events[0].hit.action)) continue;
      var notes = new int[events.length];
      class Extender {
        void Extend(int i) {
          if (i == events.length) {
            if (span(notes) > limits.片段最大跨度) return;
            for (int target : range)
              if (target % 12 == next % 12) {
                int gap = Math.abs(target - notes[notes.length - 1]);
                if (gap == 0 || gap > limits.衔接最大跳进) continue;
                if ("A".equals(events[events.length - 1].hit.action) && gap != 1) continue;
                result.add(new Arc((int[]) notes.clone(), target, key, 0, rule, events));
              }
            return;
          }
          var e = events[i];
          int prev = notes[i - 1];
          var raw =
              picker.StudioCandidates(
                  new BassStep().withRhythm(e).withChordId(id).withTarget(next), prev);
          for (int p : range) {
            int gap = Math.abs(p - prev);
            if (gap == 0
                || gap > limits.最大跳进
                || !Arrays.stream(raw).anyMatch(v -> (p - v) % 12 == 0)) continue;
            if (limits.第二拍禁用降二级 && e.at % 4 >= 1 && e.at % 4 < 2 && (p - root + 120) % 12 == 1)
              continue;
            notes[i] = p;
            Extend(i + 1);
          }
        }
      }
      for (int start : range)
        if (start % 12 == root % 12) {
          notes[0] = start;
          new Extender().Extend(1);
        }
    }
    return result;
  }

  int LowestFinalRoot(Vocabulary m) {
    int floor = m.演奏限制.最低音;
    return floor + (Chord(BarCount() - 1, 3)[0] % 12 - floor % 12 + 12) % 12;
  }

  int EndingBeat(Vocabulary model) {
    int end = 4 * BarCount();
    if (!model.演奏限制.末尾和弦保持根音) return end;
    var tonic = Chord(BarCount() - 1, 3);
    while (end > 0 && Chord((end - 1) / 4, (end - 1) % 4) == tonic) end--;
    return end;
  }

  final TreeMap<Integer, List<Arc>> choices = new TreeMap<>();
  final Map<Integer, int[]> directions = new HashMap<>();

  Vocabulary config;
  StyleFile swing;
  int[] walkRange;

  int NextBlock(int at) {
    return at + StyleFile.BeatBlock(Math.min(4 - at % 4, PhraseEnd(at) - at));
  }

  void plan(String json) {
    var model = config = Json.read(json, Vocabulary.class);
    swing = TwoBeatStyle(model);
    var limits = model.演奏限制;
    var h = model.和声评分;
    var w = model.走向评分;
    var search = model.路径搜索;
    var tone = model.发音;
    if (limits.最低音 < 0
        || limits.最高音 > 127
        || limits.最低音 > limits.最高音
        || limits.最大跳进 < 1
        || limits.衔接最大跳进 < 1
        || limits.片段最大跨度 < 1
        || limits.变化音解决上限 < 1
        || search.候选数 < 1
        || search.候选数 > 512
        || w.跳进得分.length < 2
        || w.全局平滑 <= 0
        || w.音区平滑 <= 0
        || w.中心半径 < 0
        || w.大跳起点 < 1
        || tone.大跳前时值 <= 0
        || tone.大跳前时值 > 1
        || tone.普通时值 <= 0
        || tone.普通时值 > 1
        || Arrays.stream(new double[] {tone.根音锚点力度, tone.其余强拍力度, tone.弱拍力度})
            .anyMatch(g -> g < 0 || g > 1))
      throw new IllegalArgumentException("walking.json 的音域、跳进、平滑、搜索或发音参数超出范围");

    walkRange = IntStream.rangeClosed(limits.最低音, limits.最高音).toArray();
    for (var row : model.counts) {
      if (row.length != 5 || Arrays.stream(row).anyMatch(v -> v < 0))
        throw new IllegalArgumentException("counts");
      directions.put(row[0] * 10 + row[1], Arrays.copyOfRange(row, 2, 5));
    }
    for (int i = 0; i < 7; i++)
      if (!directions.containsKey(i)) throw new IllegalArgumentException("缺少方向统计");
    model.patterns.forEach(
        (k, v) -> {
          if (v < 0 || !k.matches("^[♭♯]?[1-7] [♭♯]?[1-7] ([♭♯]?[1-7]|X)$"))
            throw new IllegalArgumentException("音级型无效");
        });
    int ending = EndingBeat(model);
    for (int i = 0; i < ending; i = NextBlock(i)) choices.put(i, Arcs(i));
    if (ending > 0 && ending < 4 * BarCount()) {
      int low = LowestFinalRoot(model);
      choices
          .lastEntry()
          .getValue()
          .replaceAll(
              x ->
                  x.target == low
                      ? new Arc(x.notes, x.target, x.shape, x.prior + w.结尾低根音加分, x.rule, x.rhythm)
                      : x);
    }
  }

  double Direction(int from, int previous, int delta) {
    var w = config.走向评分;
    int z = from <= 35 ? 1 : from <= 40 ? 2 : from <= 44 ? 3 : from <= 47 ? 4 : 5;
    int k =
        previous == 0
            ? 0
            : (previous > 0 ? 0 : 3)
                + (Math.abs(previous) <= 2 ? 1 : Math.abs(previous) <= 4 ? 2 : 3);
    int d = delta > 0 ? 0 : 1;
    var global = directions.get(k);
    double prior = (global[d] + w.全局平滑) / (Arrays.stream(global).sum() + global.length * w.全局平滑);
    var row = directions.get(z * 10 + k);
    if (row == null) return prior;
    return (row[d] + w.音区平滑 * prior) / (Arrays.stream(row).sum() + w.音区平滑);
  }

  List<Arc> Arcs(int at) {
    var model = config;
    var h = model.和声评分;
    var limits = model.演奏限制;
    int id = Arr.indexOf(chords, Chord(at / 4, at % 4));
    int end = NextBlock(at);
    int root = chords[id][0], next = end == 4 * BarCount() ? root : Chord(end / 4, end % 4)[0];
    var scale = bassHarmony[id].scale;
    var output = new ArrayList<Arc>();
    if (end - at == 1) {
      for (int p : walkRange)
        if (p % 12 == root % 12)
          for (int q : walkRange)
            if (q % 12 == next % 12 && Math.abs(q - p) <= limits.衔接最大跳进)
              output.add(new Arc(new int[] {p}, q, "root", 0));
      return output;
    }
    if (end - at == 2) return TwoBeatArcs(at, id, next, swing, walkRange, model);
    var patterns = model.patterns;
    for (var pair : patterns.entrySet()) {
      var shape = pair.getKey();
      int freq = pair.getValue();
      if (freq == 0 || model.停用音型.contains("1 " + shape)) continue;
      var tokens = shape.split(" ");
      boolean approach = tokens[tokens.length - 1].equals("X");
      for (int target : walkRange)
        if (target % 12 == next % 12)
          for (int start : walkRange)
            if (start % 12 == root % 12) {
              var notes = new int[end - at];
              notes[0] = start;
              class Extender {
                void Extend(int i) {
                  if (i == notes.length) {
                    int gap = Math.abs(target - notes[notes.length - 1]);
                    boolean closing = end == 4 * BarCount();
                    if ((closing ? gap != 0 : gap == 0 || gap > limits.衔接最大跳进)
                        || span(notes) > limits.片段最大跨度) return;

                    double prior = h.组合频数对数 * Math.log(freq) + (gap > h.衔接阈值 ? h.超过衔接阈值 : 0);
                    {
                      int third = (notes[2] - root + 120) % 12;
                      prior +=
                          (Arr.indexOf(bassHarmony[id].triad, third) >= 0)
                              ? h.第三拍三或五音
                              : third == Guide(id, 7) ? h.第三拍七音 : h.第三拍其他;
                      if (Arr.indexOf(scale, third) < 0) prior += h.第三拍音阶外附加;
                      if ((Arr.indexOf(bassHarmony[id].triad, (notes[1] - root + 120) % 12) >= 0))
                        prior += h.第二拍三或五音;
                    }
                    if (approach) prior += target > notes[notes.length - 1] ? h.上行趋近 : h.下行趋近;
                    output.add(new Arc((int[]) notes.clone(), target, shape, prior));
                    return;
                  }
                  String token = tokens[i - 1];
                  for (int p : walkRange) {
                    int jump = Math.abs(p - notes[i - 1]);
                    if (jump == 0 || jump > limits.最大跳进) continue;
                    // Exclude b2 by sounding pitch on bar beat 2, including X approaches.
                    if (limits.第二拍禁用降二级 && (at + i) % 4 == 1 && (p - root + 120) % 12 == 1)
                      continue;
                    if (token.equals("X")) {
                      if (Math.abs(p - target) != 1) continue;
                    } else {
                      int pc =
                          root
                              + bassHarmony[id].degrees[token.charAt(token.length() - 1) - '1']
                              + (token.charAt(0) == '♭' ? -1 : token.charAt(0) == '♯' ? 1 : 0);
                      if ((p - pc) % 12 != 0) continue;
                      // Outside-scale notes must resolve by step.
                      if (token.length() > 1
                          && i == notes.length - 1
                          && Math.abs(p - target) > limits.变化音解决上限) continue;
                    }
                    if (i > 1 && tokens[i - 2].length() > 1 && jump > limits.变化音解决上限) continue;
                    notes[i] = p;
                    Extend(i + 1);
                  }
                }
              }
              new Extender().Extend(1);
            }
    }
    // When beat 3 and the next root are a whole step apart, prefer
    // two half steps : the same direction. Only compare enabled arcs
    // with identical first three pitches and target octave. Ghosts are
    // added later and never count as a beat here.

    var bridges = new HashSet<Integer>();
    for (var x : output)
      if (Math.abs(x.target - x.notes[2]) == 2 && 2 * x.notes[3] == x.notes[2] + x.target)
        bridges.add(x.bridge());
    output.removeIf(x -> 2 * x.notes[3] != x.notes[2] + x.target && bridges.contains(x.bridge()));
    return output;
  }

  double PairScore(int[] a, int[] b) {
    var w = config.走向评分;
    int[] d = new int[7];
    for (int i = 0; i < 3; i++) {
      d[i] = a[i + 1] - a[i];
      d[i + 4] = b[i + 1] - b[i];
    }
    d[3] = b[0] - a[3];
    int turns = 0;
    for (int i = 1; i < 7; i++) if (d[i] * d[i - 1] < 0) turns++;
    double score = w.八拍多余转折 * Math.max(0, turns - 2);
    if (Math.abs(d[3]) >= 4 && d[2] * d[3] < 0 && d[3] * d[4] < 0) score += w.八拍跳回折返;
    if (a[0] == b[0] && d[0] * d[4] > 0 && d[1] * d[5] > 0 && Math.abs(a[2] - b[2]) <= 2)
      score += w.八拍重走;
    if (Math.abs(d[3]) <= 2 && Math.abs(d[2]) <= 3 && Math.abs(d[4]) <= 3) score += w.八拍平滑连接;
    return score;
  }

  PathState Run(int variation) {
    var model = config;
    var search = model.路径搜索;
    var w = model.走向评分;
    var wave = MakeWave(model, variation);
    var horizon = wave == null ? null : FutureCosts(choices, wave, model.整体波形);
    var rng = new SeedRandom(search.种子基数 + variation * search.种子步长);
    var draw = new SeedRandom(9001 + variation * 73);

    var beam = new ArrayList<PathState>();
    for (int v : walkRange)
      if (v % 12 == Chord(0, 0)[0] % 12)
        beam.add(new PathState(new int[0], v, "", 0, null, null, 0));
    for (var entry : choices.entrySet()) {
      int at = entry.getKey();
      var arcs = entry.getValue();
      var eligible = new Seq<StyleFile.Pattern>();
      for (var arc : arcs)
        if (arc.rule != null
            && !eligible.contains(arc.rule)
            && beam.stream().anyMatch(x -> x.root == arc.notes[0])) eligible.add(arc.rule);
      var chosen = eligible.isEmpty() ? null : StyleFile.Pick(eligible, draw, null);
      // Reward continuity on both sides of the repeated chord's downbeat.
      boolean fromSame = at > 0 && at % 4 == 0 && Chord(at / 4 - 1, 3) == Chord(at / 4, 0);
      boolean toSame = at / 4 + 1 < BarCount() && Chord(at / 4, 3) == Chord(at / 4 + 1, 0);
      var expanded = new ArrayList<PathState>();
      for (var path : beam)
        for (var arc : arcs) {
          if (arc.rule != chosen || path.root != arc.notes[0]) continue;
          double score = path.score + arc.prior;
          if (fromSame
              && path.arc != null
              && path.arc.rule == null
              && path.arc.notes.length == 4
              && arc.rule == null
              && arc.notes.length == 4) score += PairScore(path.arc.notes, arc.notes);
          if (wave != null) score -= WaveCost(arc, at, wave, model.整体波形);
          if (Objects.equals(path.last, arc.shape)) score += w.重复音级型;
          int prev = at == 0 ? 0 : path.root - path.line[path.line.length - 1];
          for (int j = 0; j < arc.notes.length; j++) {
            if (at + j == 4 * BarCount() - 1) break; // No phantom transition past the final tonic.
            int p = arc.notes[j], to = j + 1 == arc.notes.length ? arc.target : arc.notes[j + 1];
            int delta = to - p, gap = Math.abs(delta);
            score += w.方向概率对数 * Math.log(Direction(p, prev, delta));
            score += w.每半音超出 * Math.max(0, Math.abs(p - w.中心音) - w.中心半径);
            score += w.跳进得分[Math.min(gap, w.跳进得分.length - 1)];
            if (Math.abs(prev) >= w.大跳起点 && (gap >= w.大跳起点 || prev * delta > 0))
              score += w.大跳后同向或再跳;
            boolean seam =
                (j == 0 && fromSame)
                    || (j == arc.notes.length - 1 && toSame && (arc.rule == null || at % 4 == 2));
            if (seam && prev * delta > 0 && Math.abs(prev) < w.大跳起点 && gap < w.大跳起点)
              score += w.同和弦顺向加分;
            if (prev == -delta) score += w.原路返回;
            prev = delta;
          }
          if (path.arc != null
              && path.arc.rule == null
              && arc.rule == null
              && path.arc != null
              && Arrays.equals(path.arc.notes, arc.notes)) score += w.重复小节;
          // Seeded variation ranks complete voicings, never individual random pitches.
          score += search.变化幅度 * rng.NextDouble();

          expanded.add(new PathState(arc.notes, arc.target, arc.shape, score, path, arc, at));
        }
      boolean pair = toSame && at % 4 == 0 && hasFull(arcs) && hasFull(choices.get(at + 4));
      expanded.sort(
          Comparator.<PathState>comparingDouble(
                  x ->
                      x.score
                          - (pair || horizon == null
                              ? 0
                              : model.整体波形.前瞻权重 * horizon.get(at).getOrDefault(x.root, 1e6)))
              .reversed());
      beam.clear();
      var seen = new HashSet<String>();
      for (var x : expanded) {
        String key =
            x.root
                + ":"
                + x.last
                + ":"
                + (pair ? Arrays.toString(x.line) : x.line[x.line.length - 1]);
        if (seen.add(key)) beam.add(x);
        if (!pair && beam.size() >= search.候选数) break;
      }
      if (beam.isEmpty()) throw new IllegalArgumentException("第 " + (at / 4 + 1) + " 小节没有连贯的贝斯路径");
    }
    return beam.get(0);
  }

  static boolean hasFull(List<Arc> arcs) {
    return arcs != null && arcs.stream().anyMatch(x -> x.rule == null && x.notes.length == 4);
  }

  List<String> labels() {
    List<String> keys = new ArrayList<>();
    for (String k : config.patterns.keySet()) keys.add("1 " + k);
    for (var p : swing.bass) keys.add(RuleKey(p));
    return keys;
  }

  record Hit(int varNo, int at, int[] notes) {}

  record Row(
      String key,
      int intensity,
      int beats,
      boolean disabled,
      int positions,
      int count,
      long variants,
      String example,
      int[] notes) {}

  List<Row> inspect() {
    var uses = new LinkedHashMap<String, List<Hit>>();
    for (var key : labels()) uses.put(key, new ArrayList<>());
    for (int v = 0; v < 100; v++)
      for (var p = Run(v); p.parent != null; p = p.parent)
        if (!p.last.equals("root"))
          uses.get(p.arc.rule == null ? "1 " + p.last : p.last).add(new Hit(v, p.at, p.arc.notes));
    var rows = new ArrayList<Row>();
    uses.forEach(
        (key, hits) -> {
          boolean half = key.startsWith("半句 ");
          String shape = half ? key : key.substring(2);
          int positions = 0, at = hits.isEmpty() ? -1 : hits.getFirst().at;
          int[] notes = hits.isEmpty() ? new int[0] : hits.getFirst().notes;
          for (var entry : choices.entrySet())
            for (var x : entry.getValue())
              if (shape.equals(x.shape)) {
                positions++;
                if (at < 0) {
                  at = entry.getKey();
                  notes = x.notes;
                }
                break;
              }
          String example =
              at < 0
                  ? ""
                  : (hits.isEmpty() ? "" : String.format("VAR %02d · ", hits.getFirst().varNo))
                      + "第 "
                      + (at / 4 + 1)
                      + " 小节第 "
                      + (at % 4 + 1)
                      + " 拍 · "
                      + symbols[form[at / 4][at % 4]];
          rows.add(
              new Row(
                  key,
                  config.Level(key),
                  half ? 2 : 4,
                  config.停用音型.contains(key),
                  positions,
                  hits.size(),
                  hits.stream().map(Hit::varNo).distinct().count(),
                  example,
                  notes));
        });
    return rows;
  }

  double walk(int variation) {
    var model = config;
    var w = model.走向评分;
    var tone = model.发音;
    var result = Run(variation);
    sounds.RemoveAll(s -> s.track == 1);
    // The preceding arc already resolved to this exact octave. Sustain it once.
    int ending = EndingBeat(model);
    if (ending < 4 * BarCount()) {
      if (result.root % 12 != Chord(ending / 4, ending % 4)[0] % 12)
        throw new IllegalArgumentException("末尾根音校验失败");
      sounds.add(
          new Sound()
              .withTrack(1)
              .withVoice(Voice.Bass)
              .withPitch(result.root)
              .withStart((FirstBeat() + ending) * theme.beat)
              .withLength((4 * BarCount() - ending) * theme.beat)
              .withGain(tone.根音锚点力度 * StyleFile.Intensity(model.Level("ending"))));
    }
    for (var part = result; part.arc != null; part = part.parent) {
      var arc = part.arc;
      float level =
          StyleFile.Intensity(model.Level(arc.rule == null ? "1 " + arc.shape : arc.shape));
      if (arc.notes[0] % 12 != Chord(part.at / 4, part.at % 4)[0] % 12)
        throw new IllegalArgumentException("根音校验失败");
      for (int i = 0; i < arc.notes.length; i++) {
        int p = arc.notes[i];
        if (arc.rhythm != null) {
          var e = arc.rhythm[i];
          sounds.add(
              new Sound()
                  .withTrack(1)
                  .withVoice(Voice.Bass)
                  .withPitch(p)
                  .withRule(e.rule)
                  .withStart((FirstBeat() + e.at) * theme.beat)
                  .withLength((e.end - e.at) * model.两拍和弦.时值比例 * theme.beat)
                  .withGain(model.两拍和弦.基础力度 * e.hit.volume * level));
        } else {
          int next = i + 1 < arc.notes.length ? arc.notes[i + 1] : arc.target;
          boolean leap = Math.abs(next - p) >= w.大跳起点;
          sounds.add(
              new Sound()
                  .withTrack(1)
                  .withVoice(Voice.Bass)
                  .withPitch(p)
                  .withStart((FirstBeat() + part.at + i) * theme.beat)
                  .withLength(theme.beat * (leap ? tone.大跳前时值 : tone.普通时值))
                  .withGain(level * (i == 0 ? tone.根音锚点力度 : i == 2 ? tone.其余强拍力度 : tone.弱拍力度)));
        }
      }
    }
    WalkWave = MakeWave(model, variation);
    AddGhosts(model, variation);
    // Preserve piano/drum ordering at simultaneous attacks.

    sounds.sort(Comparator.comparingDouble(n -> n.start));
    return swing.swing;
  }

  WavePlan MakeWave(Vocabulary m, int variation) {
    var w = m.整体波形;
    if (!w.启用) return null;
    int n = w.规划小节数;
    if (n < 2
        || n > 8
        || w.参考线 == null
        || w.参考线.length == 0
        || Arrays.stream(w.参考线).anyMatch(x -> x.偏移.length != 4)
        || w.轮廓强度 < 0
        || w.每半音偏离扣分 < 0
        || w.前瞻权重 < 0) throw new IllegalArgumentException("整体波形需要 2–8 小节及至少一条含 4 个偏移的参考线");
    var rng = new SeedRandom(317 + variation * 3571);
    var target = new double[BarCount()];
    var labels = new ArrayList<String>();
    Template last = null;
    for (int start = 0; start < BarCount(); start += n) {
      int size = Math.min(n, BarCount() - start);

      java.util.function.DoubleUnaryOperator pitch =
          offset -> Math.clamp(m.走向评分.中心音 + offset * w.轮廓强度, m.演奏限制.最低音, m.演奏限制.最高音);
      Template t = null;
      double best = Double.POSITIVE_INFINITY;
      for (var x : w.参考线) {
        double score =
            rng.NextDouble() * 5
                + (x == last ? 4 : 0)
                + (start == 0 ? 0 : Math.abs(pitch.applyAsDouble(x.偏移[0]) - target[start - 1]));
        if (score < best) {
          best = score;
          t = x;
        }
      }
      labels.add(t.名称);
      last = t;
      for (int j = 0; j < size; j++) {
        double pos = size == 1 ? 1.5 : 3.0 * j / (size - 1);
        int a = Math.min(2, (int) pos);
        target[start + j] = pitch.applyAsDouble(t.偏移[a] + (pos - a) * (t.偏移[a + 1] - t.偏移[a]));
      }
    }
    // Ease the last walking bars down before the sustained tonic.
    int ending = EndingBeat(m);
    if (ending < 4 * BarCount() && m.走向评分.结尾低根音加分 > 0) {
      int low = LowestFinalRoot(m);
      double strength = Math.min(1, m.走向评分.结尾低根音加分 / 6);
      for (int i = Math.max(0, ending / 4 - 3); i < BarCount(); i++) {
        double weight = Math.clamp(1 - (ending - i * 4) / 16.0, 0, 1) * strength;
        target[i] += weight * (low - target[i]);
      }
    }
    return new WavePlan(n, target, labels.toArray(String[]::new));
  }

  static double WaveCost(Arc arc, int at, WavePlan wave, WaveSettings w) {
    // Duration weighting prevents an eighth-note pickup counting as a full beat.

    double mean = 0;
    for (int i = 0; i < arc.notes.length; i++)
      mean +=
          arc.notes[i]
              * (arc.rhythm == null
                  ? 1.0 / arc.notes.length
                  : (arc.rhythm[i].end - arc.rhythm[i].at) / 2);
    return Math.abs(mean - wave.targets[at / 4]) * w.每半音偏离扣分 * (arc.rule == null ? 1 : .5);
  }

  static Map<Integer, Map<Integer, Double>> FutureCosts(
      TreeMap<Integer, List<Arc>> choices, WavePlan wave, WaveSettings w) {
    var result = new HashMap<Integer, Map<Integer, Double>>();
    for (int start : choices.keySet()) {
      int end = (start / 4 + wave.bars) * 4;
      Map<Integer, Double> next = null;
      for (var e : choices.subMap(start, false, end, false).descendingMap().entrySet()) {
        var current = new HashMap<Integer, Double>();
        for (var x : e.getValue()) {
          double cost =
              WaveCost(x, e.getKey(), wave, w)
                  + (next == null ? 0 : next.getOrDefault(x.target, 1e6));
          current.merge(x.notes[0], cost, Math::min);
        }
        next = current;
      }
      if (next == null) {
        next = new HashMap<>();
        for (var x : choices.get(start)) next.put(x.target, 0d);
      }
      result.put(start, next);
    }
    return result;
  }

  void AddGhosts(Vocabulary m, int variation) {
    var g = m.GhostNotes;
    if (!g.启用) return;
    if (g.每小节尝试概率 < 0
        || g.每小节尝试概率 > 1
        || g.拍位权重.length != 4
        || Arrays.stream(g.拍位权重).anyMatch(x -> x < 0)
        || g.力度范围.length != 2
        || g.时长毫秒.length != 2
        || g.力度范围[0] < 0
        || g.力度范围[1] > 1
        || g.力度范围[0] > g.力度范围[1]
        || g.时长毫秒[0] <= 0
        || g.时长毫秒[0] > g.时长毫秒[1]
        || g.半音趋近权重倍率 < 0
        || g.半音趋近权重倍率 > 1) throw new IllegalArgumentException("请检查 GhostNotes 的概率、四拍权重和上下限");
    var rng = new SeedRandom(1703 + variation * 1091);

    java.util.function.ToDoubleFunction<double[]> range =
        v -> v[0] + rng.NextDouble() * (v[1] - v[0]);
    var bass =
        sounds.stream()
            .filter(n -> n.track == 1)
            .sorted(Comparator.comparingDouble(n -> n.start))
            .toList();
    record Option(Sound s, int beat, double weight) {}
    int last = -2;
    for (int bar = 0; bar < BarCount(); bar++) {
      if (!g.允许连续小节 && last == bar - 1 || rng.NextDouble() >= g.每小节尝试概率) continue;
      var options = new ArrayList<Option>();
      for (int i = 0; i < bass.size() - 1; i++) {
        var n = bass.get(i);
        var next = bass.get(i + 1);
        double pos = n.start / theme.beat - FirstBeat();
        int beat = (int) Math.rint(pos);
        if (beat / 4 != bar
            || Math.abs(pos - beat) > 1e-5
            || Math.abs(next.start / theme.beat - FirstBeat() - beat - 1) > 1e-5) continue;
        boolean approach =
            (beat % 4 == 3 || Chord(bar, beat % 4) != Chord(bar, beat % 4 + 1))
                && Math.abs(n.pitch - next.pitch) == 1;
        double weight = g.拍位权重[beat % 4] * (approach ? g.半音趋近权重倍率 : 1);
        if (weight > 0) options.add(new Option(n, beat, weight));
      }
      double pick = rng.NextDouble() * options.stream().mapToDouble(Option::weight).sum();
      for (var o : options) {
        pick -= o.weight;
        if (pick >= 0) continue;
        var s = o.s;
        s.length = Math.min(s.length, Math.max(.01, m.Swing * theme.beat - .038));
        double duration =
            Math.min(range.applyAsDouble(g.时长毫秒) / 1000 / theme.beat, (1 - m.Swing) * .85);
        WalkGhosts.add(
            new MutedHit(o.beat + m.Swing, duration, s.gain * range.applyAsDouble(g.力度范围)));
        last = bar;
        break;
      }
    }
  }
}
