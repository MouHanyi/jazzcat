package music.ninelives;

// Preserve the seeded subtractive sequence used by existing saved variations.
final class SeedRandom {
  private final int[] state = new int[56];
  private int left = 0, right = 21;

  SeedRandom(int seed) {
    int prev = 161803398 - (seed == Integer.MIN_VALUE ? Integer.MAX_VALUE : Math.abs(seed)),
        next = 1;
    state[55] = prev;
    for (int i = 1; i < 55; i++) {
      int j = (21 * i) % 55;
      state[j] = next;
      next = prev - next;
      if (next < 0) next += Integer.MAX_VALUE;
      prev = state[j];
    }
    for (int k = 0; k < 4; k++)
      for (int j = 1; j <= 55; j++) {
        state[j] -= state[1 + (j + 30) % 55];
        if (state[j] < 0) state[j] += Integer.MAX_VALUE;
      }
  }

  int Next() {
    if (++left == 56) left = 1;
    if (++right == 56) right = 1;
    int n = state[left] - state[right];
    if (n == Integer.MAX_VALUE) n--;
    if (n < 0) n += Integer.MAX_VALUE;
    return state[left] = n;
  }

  double NextDouble() {
    return Next() * (1.0 / Integer.MAX_VALUE);
  }

  int Next(int max) {
    return (int) (NextDouble() * max);
  }

  int Next(int min, int max) {
    return min + Next(max - min);
  }
}
