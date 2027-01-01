package music.ninelives;

import static java.nio.charset.StandardCharsets.UTF_8;

import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

public class NineLives {
  final MusicService service;
  final String origin;
  final HttpServer server;
  final Set<String> pages =
      new HashSet<>(
          List.of(
              "NineLives.ico",
              "index.html",
              "patterns.html",
              "studio.css",
              "studio.js",
              "music.js",
              "audio.js",
              "vendor/abcjs-basic-min.js"));

  NineLives(Path root, boolean test) throws IOException {
    service = new MusicService(root, test);
    pages.addAll(
          List.of(
              "stage.js",
              "console.js",
              "club.css",
              "encoder.js",
              "vendor/lame.js",
              "CREDITS.md",
              "models/piano.glb",
              "models/bass.glb",
              "models/drums.glb",
              "models/guitar.glb"));
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 32);
    origin = "http://127.0.0.1:" + server.getAddress().getPort();
    server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
    server.createContext("/", this::handle);
  }

  public static void main(String[] args) throws Exception {
    var flags = List.of(args);
    boolean test = flags.contains("--test");
    Path base = Path.of("").toAbsolutePath();
    if (Files.isDirectory(base.resolve("app/Assets"))) base = base.resolve("app");
    var app = new NineLives(base, test);
    app.server.start();
    if (test) {
      System.out.println(
          "ninelives" + "  " + app.origin + "  |  Ctrl+C to stop");
      return;
    }
    try {
      AppWindow.run(app);
    } finally {
      app.server.stop(0);
    }
  }

  static void send(HttpExchange x, int status, String type, byte[] bytes) throws IOException {
    x.getResponseHeaders().set("Content-Type", type);
    x.sendResponseHeaders(status, bytes.length);
    x.getResponseBody().write(bytes);
  }

  static void json(HttpExchange x, Object value) throws IOException {
    send(x, 200, "application/json; charset=utf-8", Json.mapper.writeValueAsBytes(value));
  }

  static void file(HttpExchange x, Path path) throws IOException {
    if (path == null || !Files.isRegularFile(path)) {
      x.sendResponseHeaders(404, -1);
      return;
    }
    String name = path.getFileName().toString();
    String type =
        switch (name.substring(name.lastIndexOf('.') + 1)) {
          case "js" -> "text/javascript; charset=utf-8";
          case "html" -> "text/html; charset=utf-8";
          case "css" -> "text/css; charset=utf-8";
          case "json" -> "application/json";
          case "ico" -> "image/x-icon";
          case "wav" -> "audio/wav";
          case "glb" -> "model/gltf-binary";
          default -> "text/plain; charset=utf-8";
        };
    x.getResponseHeaders().set("Content-Type", type);
    x.sendResponseHeaders(200, Files.size(path));
    Files.copy(path, x.getResponseBody());
  }

  void get(HttpExchange x, String route) throws Exception {
    var s = service;
    if (route.equals("/files")) {
      json(x, s.catalog());
      return;
    }
    if (route.matches("/profile/[^/]+")) {
      json(x, s.profile(route.substring(9)));
      return;
    }
    String name = route.equals("/") ? "index.html" : route.substring(1);
    Path p = null;
    if (pages.contains(name)) p = s.root.resolve(name);
    if (name.matches("upright/sneaky/(map\\.json|[0-9]{2}-[12]\\.wav)"))
      p = s.root.resolve("Upright/sneaky").resolve(name.substring("upright/sneaky/".length()));
    if (name.startsWith("drums/")) {
      String id = name.substring(6);
      if (s.drums.contains(id)) p = s.kit.resolve(id + ".wav");
      if (id.matches("Brush(Sweep[1-4]|Tap[1-4]|Accent|Crash|Swell)"))
        p = s.assets.resolveSibling("BrushKit").resolve(id + ".wav");
    }
    file(x, p);
  }

  void route(HttpExchange x) throws Exception {
    var h = x.getRequestHeaders();
    x.getResponseHeaders().set("Cache-Control", "no-store");
    String path = x.getRequestURI().getPath();
    boolean post = x.getRequestMethod().equals("POST");
    String content = Objects.toString(h.getFirst("Content-Type"), "").split(";", 2)[0].trim();
    if (!origin.equals("http://" + h.getFirst("Host"))
        || post
            && (!origin.equals(h.getFirst("Origin"))
                || !content.equalsIgnoreCase(
                    "application/json"))) {
      x.sendResponseHeaders(403, -1);
      return;
    }
    if (x.getRequestMethod().equals("GET")) {
      get(x, path);
      return;
    }
    if (!post) {
      x.sendResponseHeaders(405, -1);
      return;
    }
    int max = 2000000;
    byte[] body = x.getRequestBody().readNBytes(max + 1);
    if (body.length > max) {
      x.sendResponseHeaders(413, -1);
      return;
    }
    var mapper = Json.mapper;
    if (path.equals("/keyboard")) {
      send(x, 200, "audio/wav", service.keyboard(mapper.readValue(body, MusicService.Take.class)));
      return;
    }
    Object response;
    try {
      if (path.equals("/preview"))
        response = service.preview(mapper.readValue(body, MusicService.Request.class));
      else if (path.equals("/walk-patterns"))
        response = service.patterns(mapper.readValue(body, MusicService.Edit.class));
      else {
        x.sendResponseHeaders(404, -1);
        return;
      }
    } catch (Exception ex) {
      response = Map.of("error", Objects.toString(ex.getMessage(), "无效请求"));
    }
    json(x, response);
  }

  void handle(HttpExchange x) {
    try (x) {
      try {
        route(x);
      } catch (Exception ex) {
        if (x.getResponseCode() < 0) {
          int code =
              ex instanceof IllegalArgumentException
                      || ex instanceof com.fasterxml.jackson.core.JsonProcessingException
                  ? 400
                  : 503;
          send(
              x,
              code,
              "text/plain; charset=utf-8",
              Objects.toString(ex.getMessage(), "请求失败").getBytes(UTF_8));
        }
      }
    } catch (IOException ignored) {
      /* Browser cancelled a request. */
    }
  }
}
