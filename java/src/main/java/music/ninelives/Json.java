package music.ninelives;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.json.JsonMapper;
import java.util.*;

class Json {
  static final ObjectMapper mapper =
      JsonMapper.builder().disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();

  static <T> T read(String s, Class<T> t) {
    try {
      return Objects.requireNonNull(mapper.readValue(s, t));
    } catch (Exception e) {
      throw new IllegalArgumentException("无法读取 " + t.getSimpleName(), e);
    }
  }

  static boolean empty(String s) {
    return s == null || s.isEmpty();
  }

  static String text(java.nio.file.Path path) {
    try {
      return java.nio.file.Files.readString(path).replaceFirst("^\uFEFF", "");
    } catch (java.io.IOException e) {
      throw new java.io.UncheckedIOException(e);
    }
  }
}
