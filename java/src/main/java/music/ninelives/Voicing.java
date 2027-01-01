package music.ninelives;

import java.util.*;

class Voicing {
  public static final int Auto = 7;
  public static String[] Files = {
    "default", "Closed-High", "Closed-Low", "Open-Low", "Shell", "Quartal", "Rootless", "Auto"
  };

  static int Resolve(int id, StyleFile style) {
    if (id != Auto) return id;
    if (!Json.empty(style.voicingName) && !Objects.equals(style.voicingName, "auto")) {
      for (int i = 0; i < 6; i++) if (style.voicingName.equalsIgnoreCase(Files[i])) return i;
      throw new IllegalArgumentException("找不到排列文件 " + style.voicingName);
    }
    return Objects.equals(style.voicingType, "closed") ? 1 : 3;
  }

  public Dict<String, Integer> values = new Dict<String, Integer>();
  public int mode;
  public StyleFile style;
  public boolean rootless, all, invert;
  public Dict<Integer, Seq<Option>> cache = new Dict<Integer, Seq<Option>>();
  public int[] previous;

  int Get(String key, int fallback) {
    int v;
    return (values.containsKey(key) && Objects.nonNull(v = values.get(key))) ? v : fallback;
  }

  Voicing(int id, StyleFile style) {
    this.style = style;
    mode = id = Resolve(id, style);
    String file = Files[id == 6 ? 0 : id];
    String text = Preview.Files.get(file + ".json");
    var preset = Json.read(text, Preset.class);
    intensity = StyleFile.Intensity(preset.intensity);
    values.putAll(Parse(preset));
    rootless = id == 6 || Get("rootless", 0) == 1;
    all = Get("voice-all", 0) == 1;
    invert = Get("invert-9th", 0) == 1;
  }

  static class Setting {
    public String key;
    public int value;
  }

  static class Preset {
    public int intensity;
    public int version;
    public Setting[] settings;
  }

  public float intensity;

  static Dict<String, Integer> Parse(String text) {
    return Parse(Json.read(text, Preset.class));
  }

  static Dict<String, Integer> Parse(Preset preset) {
    StyleFile.Intensity(preset.intensity);
    if (preset.version != 2 || preset.settings == null)
      throw new IllegalArgumentException("钢琴排列格式无效");
    var result = new Dict<String, Integer>();
    for (var entry : preset.settings) {
      String key = entry.key;
      int max =
          key.endsWith("notes")
              ? 5
              : key.contains("limit")
                  ? 96
                  : key.endsWith("spread")
                      ? 24
                      : Objects.equals(key, "invert-9th")
                              || Objects.equals(key, "voice-all")
                              || Objects.equals(key, "rootless")
                          ? 1
                          : 127;
      if (entry.value < (Objects.equals(key, "pref-motion") ? -12 : 0) || entry.value > max)
        throw new IllegalArgumentException(key + " 超出范围");
      result.add(key, entry.value);
    }
    for (String hand : new String[] {"LH", "RH"})
      if (result.get(hand + "-min-notes") > result.get(hand + "-max-notes")
          || result.get(hand + "-lower-limit") < 24
          || result.get(hand + "-lower-limit") > result.get(hand + "-upper-limit"))
        throw new IllegalArgumentException(hand + " 音域或音数无效");
    if (result.get("LH-max-notes") + result.get("RH-max-notes") == 0)
      throw new IllegalArgumentException("至少一只手需要允许发音");
    return result;
  }

  static class Option {
    public int[] notes;
    public double cost;

    Option withNotes(int[] v) {
      this.notes = v;
      return this;
    }

    Option withCost(double v) {
      this.cost = v;
      return this;
    }
  }

  Seq<Option> Options(int id, int[] c) {
    Seq<Option> found;
    if ((cache.containsKey(id) && Objects.nonNull(found = cache.get(id)))) return found;
    int bass = c[0] % 12, root = Arrangement.UpperRoot(id);
    int third = (bass + Arrangement.Guide(id, 3)) % 12,
        seventh = (bass + Arrangement.Guide(id, 7)) % 12;
    int fifth = (bass + Arrangement.Guide(id, 5)) % 12;
    var pcs = new HashSet<>(List.of(third, seventh));
    if (mode != 4) {
      for (int i = 1; i < c.length; i++) pcs.add(c[i] % 12);
      pcs.add(root);
      pcs.add(fifth);
      if (rootless) pcs.remove(root);
    }
    if (style != null && style.pairedComp && Arrangement.PlainDiminished(id)) {
      pcs.clear();
      pcs.addAll(List.of(root, third, fifth, seventh));
    } else if (style != null && style.pairedComp) {
      pcs.remove(root);
      if (Arrangement.BossaFlatNine(id)) pcs.remove((root + 2) % 12);
      if (mode != 4) pcs.add(Arrangement.PianoColor(id));
    }
    int priority = Get("max-priority", 6);
    double priorityScale = Get("priority-multiplier", 6) * .025;
    int center = mode == 1 ? 62 : mode == 2 ? 57 : mode == 4 ? 63 : 59;
    boolean open = style != null ? Objects.equals(style.voicingType, "open") : mode == 3;
    var hands = List.of(new Seq<Option>(), new Seq<Option>());
    for (int hand = 0; hand < 2; hand++) {
      boolean lh = hand == 0;
      String prefix = lh ? "LH-" : "RH-";
      int lo = Math.max(Get(prefix + "lower-limit", 0), style == null ? 0 : style.chordLow);
      int hi = Math.min(Get(prefix + "upper-limit", 0), style == null ? 127 : style.chordHigh);
      int spread = Get(prefix + "spread", 0),
          minimum = Get(prefix + "min-notes", 0),
          maximum = Get(prefix + "max-notes", 0);
      int gap = Math.max(1, Get(lh ? "left-min-interval" : "right-min-interval", 0));
      int color = Get(prefix + "color-priority", 0);
      var notes = new int[maximum];
      var options = hands.get(hand);
      class Searcher {
        void Search(int start, int count, double cost) {
          if (count >= minimum) {
            int[] copy = new int[count];
            Arr.Copy(notes, copy, count);
            options.add(new Option().withNotes(copy).withCost(cost));
          }
          if (count == maximum) return;
          int limit = count == 0 ? hi : Math.min(hi, notes[0] + spread);
          for (int n = start; n <= limit; n++) {
            int pc = n % 12;
            if (!pcs.contains(pc)) continue;
            boolean guide = pc == third || pc == seventh;
            boolean extension = !guide && pc != root && pc != fifth;
            int rank = guide ? priority : extension ? color : Math.max(0, priority - 3);
            double extra = Math.abs(n - (center + (lh ? -4 : 4))) * .18 - rank * priorityScale;
            notes[count] = n;
            Search(n + gap, count + 1, cost + extra);
          }
        }
      }
      new Searcher().Search(lo, 0, 0);
      options.sortTake((x, y) -> Double.compare(x.cost, y.cost));
      int[] kept = new int[maximum + 1];
      options.RemoveAll(o -> ++kept[o.notes.length] > 32);
    }
    var result = new Seq<Option>();
    int desired = Math.max(Get("LH-min-notes", 0) + Get("RH-min-notes", 0), all ? pcs.size() : 4);
    double repeat = Get("repeat-multiplier", 0) * .35;
    double half = Get("half-step-reducer", 0) * .3, full = Get("full-step-reducer", 0) * .3;
    Runnable combine =
        () -> {
          for (var l : hands.get(0))
            for (var r : hands.get(1)) {
              int left = l.notes.length, count = left + r.notes.length;
              if (count == 0 || (left > 0 && r.notes.length > 0 && l.notes[left - 1] >= r.notes[0]))
                continue;
              int[] notes = new int[count];
              System.arraycopy(l.notes, 0, notes, 0, left);
              System.arraycopy(r.notes, 0, notes, left, r.notes.length);
              int mask = 0, unique = 0;
              double cost = l.cost + r.cost + Math.abs(count - desired) * 5;
              for (int i = 0; i < count; i++) {
                int n = notes[i], bit = 1 << (n % 12);
                if ((mask & bit) != 0) cost += repeat + 2;
                else unique++;
                mask |= bit;
                if (i == 0) continue;
                int gap = n - notes[i - 1];
                cost += Math.abs(gap - (open ? 6 : 3)) * .85;
                if (mode == 5) cost += Math.abs(gap - 5) * 3;
                if (gap == 1) cost += half;
                if (gap == 2) cost += full;
                if (invert) for (int j = 0; j < i; j++) if (n - notes[j] == 13) cost += 80;
              }
              if ((mask & (1 << third)) == 0) cost += 32;
              if ((mask & (1 << seventh)) == 0) cost += 32;
              if (all) cost += 100 * (pcs.size() - unique);
              result.add(new Option().withNotes(notes).withCost(cost));
            }
        };
    combine.run();
    if (result.size() == 0) {
      for (int h = 0; h < 2; h++) {
        String prefix = h == 0 ? "LH-" : "RH-";
        if (Get(prefix + "min-notes", 0) == 0) continue;
        hands.get(h).add(new Option().withNotes(new int[0]).withCost(15));
        int lo = Math.max(Get(prefix + "lower-limit", 0), style == null ? 0 : style.chordLow);
        int hi = Math.min(Get(prefix + "upper-limit", 0), style == null ? 127 : style.chordHigh);
        if (Get(prefix + "min-notes", 0) > 1)
          for (int n = lo; n <= hi; n++)
            if (pcs.contains(n % 12))
              hands
                  .get(h)
                  .add(
                      new Option()
                          .withNotes(new int[] {n})
                          .withCost(8 + Math.abs(n - center) * .2));
      }
      ;
      combine.run();
      Preview.Reduced = true;
    }
    if (result.size() == 0)
      throw new IllegalArgumentException(
          Files[mode]
              + " 与 "
              + (style == null ? "" : style.name)
              + " 音域交集无法演奏和弦 "
              + id
              + "，请调整音域或排列");
    result.sortTake((x, y) -> Double.compare(x.cost, y.cost));
    if (result.size() > 256) result.RemoveRange(256, result.size() - 256);
    return cache.assign(id, result);
  }

  int[] Next(int id, int[] c, int ceiling) {
    double lowest = Double.MAX_VALUE;
    int[] best = null;
    int motion = Get("pref-motion", 0), range = Get("pref-motion-range", 0);
    double same = Get("prev-voicing-multiplier", 0) * .035;
    double half = Get("half-step-multiplier", 0) * .035,
        full = Get("full-step-multiplier", 0) * .035;
    for (var option : Options(id, c)) {
      double score = option.cost;
      var notes = option.notes;
      for (int pitch : notes) if (pitch > ceiling) score += 45 + 2 * (pitch - ceiling);
      if (previous != null) {
        for (int i = 0; i < notes.length; i++) {
          int j =
              notes.length == 1
                  ? 0
                  : (int) Math.rint(i * (previous.length - 1.0) / (notes.length - 1));
          int delta = notes[i] - previous[j], d = Math.abs(delta);
          score += d * .85 + Math.max(0, Math.abs(delta - motion) - range) * 1.8;
          if (d <= 2) score -= d == 0 ? same : d == 1 ? half : full;
        }
      }
      if (score < lowest) {
        lowest = score;
        best = notes;
      }
    }
    if (best[best.length - 1] > ceiling) {
      int low = Math.max(43, Math.min(Get("LH-lower-limit", 0), Get("RH-lower-limit", 0)));
      int third = (c[0] + Arrangement.Guide(id, 3)) % 12;
      int seventh = (c[0] + Arrangement.Guide(id, 7)) % 12;
      int upper = Math.min(ceiling, style == null ? 127 : style.chordHigh);
      int a = upper - (upper - third + 12) % 12, b = upper - (upper - seventh + 12) % 12;
      if (a != b && Math.min(a, b) >= low && (best.length < 3 || best[2] > ceiling))
        best = new int[] {Math.min(a, b), Math.max(a, b)};
    }
    return previous = best;
  }
}
