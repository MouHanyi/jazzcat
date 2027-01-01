package music.ninelives;

import java.util.*;
import java.util.function.*;

class Seq<T> extends ArrayList<T> {
  // Legacy previews use an unstable median-of-three partition. Tie ordering
  // matters because later expression passes consume draws in event order.
  void sortTake(Comparator<T> c) {
    partition(0, size(), 2 * (32 - Integer.numberOfLeadingZeros(size())), c);
  }

  private void order(int a, int b, Comparator<T> c) {
    if (c.compare(get(a), get(b)) > 0) Collections.swap(this, a, b);
  }

  private void partition(int lo, int end, int depth, Comparator<T> c) {
    while (end - lo > 16) {
      if (depth-- <= 0) {
        subList(lo, end).sort(c);
        return;
      }
      int hi = end - 1, mid = (lo + hi) >>> 1;
      order(lo, mid, c);
      order(lo, hi, c);
      order(mid, hi, c);
      T pivot = get(mid);
      Collections.swap(this, mid, hi - 1);
      int i = lo, j = hi - 1;
      while (i < j) {
        while (c.compare(get(++i), pivot) < 0) {}
        while (c.compare(pivot, get(--j)) < 0) {}
        if (i < j) Collections.swap(this, i, j);
      }
      Collections.swap(this, i, hi - 1);
      partition(i + 1, end, depth, c);
      end = i;
    }
    if (end - lo == 3) {
      order(lo, lo + 1, c);
      order(lo, lo + 2, c);
      order(lo + 1, lo + 2, c);
    } else
      for (int i = lo + 1; i < end; i++) {
        T v = get(i);
        int j = i;
        while (j > lo && c.compare(v, get(j - 1)) < 0) {
          set(j, get(j - 1));
          j--;
        }
        set(j, v);
      }
  }

  Seq() {}

  Seq(Collection<T> xs) {
    super(xs);
  }

  boolean Exists(Predicate<T> f) {
    return stream().anyMatch(f);
  }

  Seq<T> FindAll(Predicate<T> f) {
    return new Seq<>(stream().filter(f).toList());
  }

  int FindLastIndex(Predicate<T> f) {
    for (int i = size() - 1; i >= 0; i--) if (f.test(get(i))) return i;
    return -1;
  }

  T FindLast(Predicate<T> f) {
    return get(FindLastIndex(f));
  }

  void RemoveAll(Predicate<T> f) {
    removeIf(f);
  }

  void RemoveRange(int i, int count) {
    removeRange(i, i + count);
  }

  Seq<T> plus(T value) {
    add(value);
    return this;
  }
}
