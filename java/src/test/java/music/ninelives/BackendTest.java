package music.ninelives;

import static org.junit.jupiter.api.Assertions.*;

import java.net.URI;
import java.net.http.*;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class BackendTest {
  private static Path root() {
    return Path.of("..").toAbsolutePath().normalize();
  }

  @Test
  void variationsUseTheOriginalSeedSequence() {
    var rng = new SeedRandom(0);
    assertEquals(1559595546, rng.Next());
    assertEquals(1755192844, rng.Next());
  }

  @Test
  void generatorCanRenderAllCharts() throws Exception {
    {
      var service = new MusicService(root(), true);
      var files = service.files();
      for (int song = 0; song < 5; song++)
        for (int style : new int[] {0, 2}) {
          var req =
              new MusicService.Request(
                  files,
                  files,
                  style,
                  style,
                  style,
                  7,
                  13,
                  false,
                  style == 0,
                  song,
                  style == 2,
                  true,
                  false,
                  0,
                  null,
                  null);
          var result = Json.mapper.valueToTree(service.preview(req));
          assertEquals(service.chart(song, 0).bars.length, result.path("bars").size());
          assertTrue(result.path("events").size() > 100);
          assertEquals(style == 0, result.path("walking").asBoolean());
          if (song == 0) assertEquals(result, Json.mapper.valueToTree(service.preview(req)));
        }
    }
  }

  @Test
  void keyboardRendersStereoAudio() throws Exception {
    var service = new MusicService(root(), true);
    for (boolean nylon : new boolean[] {false, true}) {
      byte[] wav =
          service.keyboard(
              new MusicService.Take(
                  List.of(new MusicService.Key(60, 0, 1, .06f, 0)), 0, 16, 0, nylon, false, 0, 0));
      assertEquals("RIFF", new String(wav, 0, 4, java.nio.charset.StandardCharsets.US_ASCII));
      assertEquals(2, wav[22]);
      assertTrue(java.util.stream.IntStream.range(44, wav.length).anyMatch(i -> wav[i] != 0));
    }
    assertThrows(IllegalArgumentException.class, () -> service.chart(0, 221));
  }

  @Test
  void rejectsForeignPostsAndUnknownFiles() throws Exception {
    var app = new NineLives(root(), true);
    app.server.start();
    try {
      var client = HttpClient.newHttpClient();
      var post =
          HttpRequest.newBuilder(URI.create(app.origin + "/preview"))
              .header("Origin", "https://example.org")
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString("{}"))
              .build();
      assertEquals(403, client.send(post, HttpResponse.BodyHandlers.discarding()).statusCode());
      for (String path :
          List.of("/", "/files", "/models/drums.glb", "/upright/sneaky/map.json", "/unknown")) {
        var get = HttpRequest.newBuilder(URI.create(app.origin + path)).build();
        assertEquals(
            path.equals("/unknown") ? 404 : 200,
            client.send(get, HttpResponse.BodyHandlers.discarding()).statusCode());
      }
    } finally {
      app.server.stop(0);
    }
  }

  @Test
  void saveUsesIsolatedData(@TempDir Path sandbox) throws Exception {
    var src = root();
    for (String folder : List.of("Assets/Resources", "Assets/StreamingAssets/Accompaniment")) {
      try (var stream = Files.walk(src.resolve(folder))) {
        for (var f : stream.toList()) {
          var dest = sandbox.resolve(src.relativize(f));
          if (Files.isDirectory(f)) Files.createDirectories(dest);
          else Files.copy(f, dest);
        }
      }
    }
    var generator = new MusicService(sandbox, true);
    var changed = new TreeMap<>(generator.files());
    changed.compute("Performance.json", (key, value) -> value + " ");
    generator.preview(
        new MusicService.Request(
            changed,
            new TreeMap<>(generator.files()),
            0,
            0,
            0,
            7,
            0,
            true,
            false,
            0,
            false,
            false,
            false,
            0,
            "default",
            Json.mapper.createObjectNode().put("mix", 6)));
    assertEquals(6, Json.mapper.valueToTree(generator.profile("default")).at("/state/mix").asInt());
    assertEquals(changed.get("Performance.json"),
        Json.mapper.valueToTree(generator.profile("default")).at("/files/Performance.json").asText());
    var source = generator.walkPath("default");
    String original = Json.text(source);
    var edit =
        new MusicService.Edit(
            MusicService.revision(original), List.of(), true, 0, Map.of("ending", 95), "default");
    var result = Json.mapper.valueToTree(generator.patterns(edit));
    assertEquals(95, result.path("ending").asInt());
    assertFalse(result.path("rows").isEmpty());
    assertEquals(original, Json.text(source));
    assertNotEquals(source, generator.walkPath("default"));
    assertThrows(IllegalArgumentException.class, () -> generator.patterns(edit));
  }
}
