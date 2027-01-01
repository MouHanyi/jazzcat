package music.ninelives;

import java.util.*;

// One backend per JVM. MusicService serializes preview and pattern requests.
class Preview {
  static boolean generator, Reduced;
  static Map<String, String> Files;
  static List<Marker> DrumRules, PatternStarts;
  static Dict<String, Dict<Integer, Double>> Stats;
  static Dict<String, Dict<Integer, Integer>> Groups;
  static Map<String, Integer> Picks;
  static Map<Seq<StyleFile.Pattern>, String> tracks;

  static void start(int bass, Backing b, Map<String, String> files) {
    Files = files;
    StyleFile.Reset();
    Reduced = false;
    DrumRules = new ArrayList<>();
    PatternStarts = new ArrayList<>();
    Stats = new Dict<>();
    Groups = new Dict<>();
    Picks = new HashMap<>();
    tracks = new IdentityHashMap<>();
    tracks.put(StyleFile.Get(Backing.CompFiles[b.comp]).chords, "chords");
    if (bass != 2) tracks.put(StyleFile.Get(Backing.BassFiles[bass]).bass, "bass");
    if (b.drums != 2) {
      var kit = StyleFile.Get(Backing.DrumFiles[b.drums]);
      tracks.put(kit.drums, kit.splitKit ? "ride" : "drums");
      tracks.put(kit.snare, "snare");
    }
  }

  static void Record(Seq<StyleFile.Pattern> list, double total, StyleFile.Pattern picked) {
    String key = tracks.get(list);
    if (key == null || Stats.containsKey(key)) return;
    Picks.put(key, picked.number);
    var groups = Groups.assign(key, new Dict<>());
    var stats = Stats.assign(key, new Dict<>());
    var totals = new HashMap<Integer, Double>();
    for (var p : list) {
      int g = StyleFile.BeatGroup(p);
      groups.put(p.number, g);
      totals.merge(g, p.weight, Double::sum);
    }
    for (var p : list) {
      int g = groups.get(p.number);
      stats.put(p.number, g == 0 ? 0 : p.weight / totals.get(g));
    }
  }
}
