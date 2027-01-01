package music.ninelives;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.stream.*;

class MusicService {
  static final ObjectMapper json = Json.mapper;
  final Path root, assets, profiles, legacy, kit, backups;
  final Map<String, Path> paths = new TreeMap<>();
  final List<String> scores = new ArrayList<>();
  final Set<String> drums = new TreeSet<>();
  final Object renderLock = new Object();

  MusicService(Path root, boolean test) throws IOException {
    this.root = root;
    Preview.generator = true;
    assets = root.resolve("Assets/StreamingAssets/Accompaniment");
    Path data =
        Path.of(System.getenv().getOrDefault("LOCALAPPDATA", System.getProperty("user.home")));
    legacy = data.resolve("JazzCat");
    profiles = test ? root.resolve("Library/TestProfiles") : data.resolve("ninelives/Presets");
    backups = root.resolve("Library/RuleBackups");
    kit = Files.isDirectory(root.resolve("HQJazzKit"))
                ? root.resolve("HQJazzKit")
                : Files.isDirectory(data.resolve("ninelives/HQJazzKit"))
                    ? data.resolve("ninelives/HQJazzKit")
                    : legacy.resolve("HQJazzKit");
    if (Files.isDirectory(kit))
      try (var files = Files.list(kit)) {
        files
            .map(p -> p.getFileName().toString())
            .filter(
                n ->
                    n.matches(
                        "(Ride|Crash|HHClosed|HHOpen|HHPedal|Kick1|SnareHit|SnareSide|Tom[234])[257]\\.wav"))
            .forEach(n -> drums.add(n.substring(0, n.length() - 4)));
      }
    for (String folder : List.of("Styles", "Voicings"))
      try (var files = Files.newDirectoryStream(assets.resolve(folder), "*.json")) {
        for (var p : files) paths.put(p.getFileName().toString(), p);
      }
    for (String name :
        List.of("Bass/bossanova.json", "Drums/bossaDrums.json", "Performance.json")) {
      Path p = assets.resolve(name);
      paths.put(p.getFileName().toString(), p);
    }
    for (String name : List.of("Chart", "AllTheThings", "FlyMeToTheMoon", "Ipanema", "BlueBossa"))
      scores.add(Json.text(root.resolve("Assets/Resources/" + name + ".txt")));
    Arrangement.GuitarFolder = assets.toString();
    Arrangement.ValidateHarmony();
  }

  Chart chart(int song, int bpm) {
    if (song < 0 || song >= scores.size() || bpm != 0 && (bpm < 60 || bpm > 220))
      throw new IllegalArgumentException("曲目或速度无效");
    return new Chart(scores.get(song), bpm);
  }

  Map<String, String> files() {
    var result = new TreeMap<String, String>();
    paths.forEach((k, p) -> result.put(k, Json.text(p)));
    return result;
  }

  synchronized Object catalog() {
    var out = new LinkedHashMap<String, Object>();
    out.put("kitNames", drums);
    out.put("files", files());
    out.put("drumLabels", Arrangement.DrumLabels);
    out.put("bass", new String[] {"swing", null, "bossanova"});
    out.put("chords", new String[] {"swing", null, "bossaPairs"});
    out.put("drums", new String[] {"swing", null, "bossaDrums"});
    out.put("fv", Arrays.copyOf(Voicing.Files, 6));
    out.put("auto", Voicing.Auto);
    out.put("nylon", true);
    return out;
  }

  Path profilePath(String id, boolean walking) {
    return profiles.resolve(
        ("Felix".equals(id) ? "Felix" : "default") + (walking ? "-walking" : "") + ".json");
  }

  Path saved(String id, boolean walking) {
    Path p = profilePath(id, walking);
    if (!Files.exists(p) && profiles.endsWith("Presets"))
      p = legacy.resolve("Presets").resolve(p.getFileName());
    return p;
  }

  Path walkPath(String id) {
    var path = saved(id, true);
    return Files.isRegularFile(path) ? path : assets.resolve("Bass/walking.json");
  }

  Object profile(String id) throws IOException {
    Path p = saved(id, false);
    if (Files.exists(p)) return json.readTree(Json.text(p));
    if ("Felix".equals(id)) return json.readTree(Json.text(root.resolve("Felix.json")));
    ObjectNode perf = (ObjectNode) json.readTree(Json.text(paths.get("Performance.json")));
    perf.set(
        "drumLevels", json.valueToTree(Collections.nCopies(Arrangement.DrumLabels.length, 100)));
    perf.put("melodyGrace", 100).put("melodyGhost", 100);
    return Map.of("files", Map.of("Performance.json", perf.toString()), "state", Map.of());
  }

  static void write(Path path, String value, Path backup) throws IOException {
    Files.createDirectories(path.getParent());
    var temp = Files.createTempFile(path.getParent(), "ninelives-", ".tmp");
    try {
      Files.writeString(temp, value);
      if (backup != null && Files.exists(path)) {
        Files.createDirectories(backup.getParent());
        Files.copy(path, backup, StandardCopyOption.REPLACE_EXISTING);
      }
      Files.move(temp, path, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
    } finally {
      Files.deleteIfExists(temp);
    }
  }

  record Request(
      Map<String, String> files,
      Map<String, String> original,
      int bass,
      int comp,
      int drums,
      int fv,
      int variation,
      boolean save,
      boolean walking,
      int song,
      boolean nylon,
      boolean concert,
      boolean phrasing,
      int bpm,
      String profile,
      JsonNode state) {}

  void validate(String key, String old, String value) {
    switch (key) {
      case "bossaDrums.json" -> Arrangement.BossaKit.Parse(value);
      case "bossanova.json" -> Arrangement.BossaRules.Parse(value);
      case "Performance.json" -> Json.read(value, Arrangement.Performance.class);
      default -> {
        if (paths.get(key).getParent().endsWith("Voicings")) {
          if (!Voicing.Parse(old).keySet().equals(Voicing.Parse(value).keySet()))
            throw new IllegalArgumentException(key + " 排列参数不完整");
        } else {
          var style = new StyleFile(value);
          if (style.comments != null && style.comments.length() > 500
              || style.name != null && !style.name.matches("(?U)[\\w.\\-]{0,60}"))
            throw new IllegalArgumentException(key + " 名称或注释无效");
          Voicing.Resolve(Voicing.Auto, style);
        }
      }
    }
  }

  void save(Request r, Map<String, String> changed, Chart chart) throws IOException {
    for (int i = 0; i < 6; i++) check(new Voicing(i, null));
    for (int i = 0; i < Backing.CompFiles.length; i++) {
      if (i != 0 && i != 2) continue;
      var b = new Backing().withComp(i).withDrums(i % Backing.DrumFiles.length);
      new Arrangement(chart, Style.Swing, Style.values()[i % 3], b, null);
      check(new Voicing(Voicing.Auto, StyleFile.Get(Backing.CompFiles[i])));
    }
    if (r.profile != null) {
      var dest = profilePath(r.profile, false);
      var obj = json.createObjectNode();
      obj.set("files", json.valueToTree(changed));
      obj.set("state", r.state);
      write(dest, obj.toString(), dest.resolveSibling(dest.getFileName() + ".bak"));
    }
  }

  static void check(Voicing v) {
    for (int i = 0; i < Arrangement.chords.length; i++) v.Next(i, Arrangement.chords[i], 127);
  }

  record Event(
      double at,
      int guitarString,
      int fret,
      int finger,
      double touchOffset,
      double graceDelay,
      String ornament,
      Double gridAt,
      Double scoreAt,
      Double scoreLength,
      String earlyChord,
      String pianoChord,
      double length,
      double writtenLength,
      int pitch,
      float gain,
      int track,
      int rule,
      int tail,
      String drumSample,
      int drumPart,
      Voice voice) {}

  synchronized Object preview(Request r) throws Exception {
    if ((r.bass != 0 && r.bass != 2)
            || r.comp != r.bass
            || r.drums != r.bass
            || r.walking && r.bass != 0)
      throw new IllegalArgumentException("请选择 Swing Jazz 或 Bossa Nova");
    var theme = chart(r.song, r.bpm);
    if (!paths.keySet().equals(r.files.keySet()) || !paths.keySet().equals(r.original.keySet()))
      throw new IllegalArgumentException("规则文件不完整");
    var changed = new TreeMap<String, String>();
    for (var k : paths.keySet()) {
      String old = r.original.get(k), value = r.files.get(k);
      if (value.equals(old)) continue;
      if (!Json.text(paths.get(k)).equals(old))
        throw new IllegalArgumentException(k + " 已在外部改变，请刷新后重试");
      validate(k, old, value);
      changed.put(k, value);
    }
    var b =
        new Backing()
            .withComp(r.comp)
            .withDrums(r.drums)
            .withVariation(r.variation)
            .withVoicing(r.nylon ? Voicing.Auto : r.fv)
            .withInstrument(r.nylon ? 2 : 0);
    Preview.start(r.bass, b, r.files);
    int resolved = Voicing.Resolve(r.fv, StyleFile.Get(Backing.CompFiles[r.comp]));
    var a = new Arrangement(theme, Style.Swing, Style.values()[r.bass], b, null);
    if (r.save) {
      save(r, changed, theme);
      return Map.of("saved", true);
    }
    Walking walk = new Walking(a);
    Double swing = null;
    if (r.walking) {
      walk.plan(Json.text(walkPath(r.profile)));
      swing = walk.walk(r.variation);
    }
    a.BassTouch();
    if (r.concert) a.ConcertEnding();
    var events = new ArrayList<Event>();
    for (var s : a.sounds)
      if (s.voice != Voice.Click) {
        events.add(
            new Event(
                Math.rint((s.start / theme.beat - theme.firstBeat) * 1e6) / 1e6,
                s.guitarString,
                s.fret,
                s.finger,
                s.touchOffset,
                s.graceDelay,
                s.ornament,
                s.gridAt,
                s.scoreAt,
                s.scoreLength,
                s.earlyChord,
                s.pianoChord,
                s.length / theme.beat,
                (s.writtenLength > 0 ? s.writtenLength : s.length) / theme.beat,
                s.pitch,
                s.gain,
                r.nylon && s.voice == Voice.Piano && s.track == 2 ? 4 : s.track,
                s.rule,
                s.tail,
                s.drumSample,
                Arrangement.DrumPart(s),
                s.voice));
      }
    var out = new LinkedHashMap<String, Object>();
    var changes = new ArrayList<int[]>();
    var bars = new ArrayList<List<String>>();
    for (int[] ids : a.form) {
      var positions = IntStream.range(0, 4).filter(i -> i == 0 || ids[i] != ids[i - 1]).toArray();
      changes.add(positions);
      bars.add(Arrays.stream(positions).mapToObj(i -> Arrangement.symbols[ids[i]]).toList());
    }
    out.put("events", events);
    out.put("capo", a.GuitarCapo);
    out.put(
        "pedal",
        a.KeyboardPedal.spans.stream()
            .filter(p -> p.up > 0)
            .map(p -> Map.of("down", Math.max(0, p.down), "up", p.up))
            .toList());
    out.put("walking", r.walking);
    out.put("walkSwing", swing);
    out.put("ghosts", walk.WalkGhosts);
    out.put("wave", walk.WalkWave);
    out.put("bars", bars);
    out.put("changes", changes);
    out.put("beat", theme.beat);
    out.put("resolved", resolved);
    out.put("reduced", Preview.Reduced);
    out.put("stats", Preview.Stats);
    out.put("picks", Preview.Picks);
    out.put("groups", Preview.Groups);
    out.put("patternStarts", Preview.PatternStarts);
    out.put("drumRules", Preview.DrumRules);
    return out;
  }

  record Edit(
      String revision,
      List<String> disabled,
      boolean save,
      int song,
      Map<String, Integer> intensity,
      String profile) {}

  static String revision(String s) throws Exception {
    return HexFormat.of()
        .withUpperCase()
        .formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
  }

  synchronized Object patterns(Edit edit) throws Exception {
    var path = walkPath(edit.profile);
    String old = Json.text(path), value = old;
    var doc = (ObjectNode) json.readTree(old);
    if (edit.disabled != null) {
      if (!revision(old).equals(edit.revision))
        throw new IllegalArgumentException("配置已在其他窗口修改，请刷新后重试。");
      var model = Json.read(old, Walking.Vocabulary.class);
      var keys = new HashSet<String>();
      model.patterns.keySet().forEach(k -> keys.add("1 " + k));
      Walking.TwoBeatStyle(model).bass.forEach(p -> keys.add(Walking.RuleKey(p)));
      if (!keys.containsAll(edit.disabled)) throw new IllegalArgumentException("无效音型");
      if (edit.intensity != null) {
        keys.add("ending");
        edit.intensity.forEach(
            (k, v) -> {
              if (!keys.contains(k) || v < 0 || v > 150)
                throw new IllegalArgumentException("音型力度无效");
            });
        doc.set("intensity", json.valueToTree(edit.intensity));
      }
      doc.set("停用音型", json.valueToTree(new LinkedHashSet<>(edit.disabled)));
      value = doc.toPrettyString() + "\n";
    }
    Preview.start(0, new Backing(), files());
    var w = new Walking(chart(edit.song, 0));
    w.plan(value);
    var rows = w.inspect();
    if (edit.save && !old.equals(value)) {
      if (!Json.text(path).equals(old)) throw new IllegalArgumentException("配置已改变，请刷新后重试。");
      write(
          profilePath(edit.profile, true),
          value,
          backups.resolve("walking-" + UUID.randomUUID() + ".json"));
    }
    return Map.of(
        "rows",
        rows,
        "ending",
        doc.path("intensity").path("ending").asInt(100),
        "revision",
        revision(edit.save ? value : old));
  }

  record Key(int pitch, double at, double length, float gain, double touchOffset) {}

  record Take(
      List<Key> notes,
      int song,
      Integer reverb,
      double preroll,
      boolean nylon,
      boolean melody,
      double pickup,
      int bpm) {}

  byte[] keyboard(Take t) throws IOException {
    var theme = chart(t.song, t.bpm);
    int reverb = t.reverb == null ? 16 : t.reverb;
    if (t.preroll < 0
        || t.preroll > .15
        || reverb < 0
        || reverb > 100
        || t.pickup < 0
        || t.pickup > theme.firstBeat
        || t.melody && t.nylon
        || !t.melody && t.pickup != 0
        || t.notes == null
        || t.notes.isEmpty()
        || t.notes.size() > 4096) throw new IllegalArgumentException();
    int end = theme.bars.length * 4;
    var notes = new ArrayList<Arrangement.Sound>();
    for (var n : t.notes) {
      if (n == null
          || Math.abs(n.touchOffset) > .021
          || n.pitch < 0
          || n.pitch > 127
          || n.at < -t.pickup
          || n.at >= end
          || n.length <= 0
          || n.length > end + 1 + t.pickup
          || n.gain < 0
          || n.gain > 1
          || !Double.isFinite(n.at + n.length + n.gain + n.touchOffset + t.pickup + t.preroll))
        throw new IllegalArgumentException();
      var s =
          new Arrangement.Sound()
              .withTrack(t.melody ? 0 : 2)
              .withStart(t.preroll + (n.at + t.pickup) * theme.beat)
              .withLength(n.length * theme.beat)
              .withPitch(n.pitch)
              .withGain(n.gain);
      s.touchOffset = n.touchOffset;
      notes.add(s);
    }
    synchronized (renderLock) {
      try (var piano =
          new GrandPiano(
              assets.resolveSibling("Grand").resolve(t.nylon ? "Nylon.bytes" : "C5.bytes"),
              t.nylon)) {
        return piano.render(notes, reverb);
      }
    }
  }
}
