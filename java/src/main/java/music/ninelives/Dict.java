package music.ninelives;

import java.util.*;

class Dict<K, V> extends LinkedHashMap<K, V> {
  void add(K key, V v) {
    if (putIfAbsent(key, v) != null) throw new IllegalArgumentException("重复键 " + key);
  }

  V assign(K key, V v) {
    put(key, v);
    return v;
  }
}
