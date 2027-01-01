package music.ninelives;

import java.util.*;
import java.util.function.*;

class Arr {
  static <T> int indexOf(T[] a, T v) {
    return Arrays.asList(a).indexOf(v);
  }

  static int indexOf(int[] a, int v) {
    for (int i = 0; i < a.length; i++) if (a[i] == v) return i;
    return -1;
  }

  static <T> boolean Exists(T[] a, Predicate<T> pred) {
    return Arrays.stream(a).anyMatch(pred);
  }

  static boolean Exists(int[] a, IntPredicate pred) {
    return Arrays.stream(a).anyMatch(pred);
  }

  static void Copy(int[] a, int[] b, int n) {
    System.arraycopy(a, 0, b, 0, n);
  }
}
