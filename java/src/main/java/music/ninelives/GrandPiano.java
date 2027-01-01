package music.ninelives;

import java.io.*;
import java.nio.*;
import java.nio.channels.*;
import java.nio.file.*;
import java.util.*;

// One minor third per key group, 16 velocities plus release samples.
class GrandPiano implements AutoCloseable {
  static final int Rate = 44100;
  static final float Gain = .125f;
  final FileChannel bank;
  final Map<Integer, Long> offsets = new HashMap<>();
  final boolean nylon;

  GrandPiano(Path path, boolean nylon) throws IOException {
    this.nylon = nylon;
    bank = FileChannel.open(path);
    try {
      int count = nylon ? 48 : 591;
      var h = read(12);
      if (h.getInt() != (nylon ? 2 : 1) || h.getInt() != Rate || h.getInt() != count)
        throw new IOException("Invalid piano header");
      for (int i = 0; i < count; i++) {
        var entry = read(8);
        int key = entry.getInt(), length = entry.getInt();
        if (length < 4
            || length > Rate * 16
            || length % (nylon ? 2 : 4) != 0
            || offsets.put(key, bank.position() - 4) != null)
          throw new IOException("Invalid sample");
        bank.position(bank.position() + length);
      }
      if (bank.position() != bank.size()) throw new IOException("Invalid bank size");
    } catch (Exception ex) {
      bank.close();
      throw ex;
    }
  }

  ByteBuffer read(int size) throws IOException {
    var b = ByteBuffer.allocate(size).order(ByteOrder.LITTLE_ENDIAN);
    while (b.hasRemaining()) if (bank.read(b) < 0) throw new EOFException();
    return b.flip();
  }

  public void close() throws IOException {
    bank.close();
  }

  short[] Sample(int key, int frames) {
    try {
      bank.position(offsets.get(key));
      int size = Math.min(read(4).getInt(), frames * 4);
      var data = new short[size / 2];
      read(size).asShortBuffer().get(data);
      return data;
    } catch (IOException e) {
      throw new UncheckedIOException(e);
    }
  }

  public static int Velocity(Arrangement.Sound s) {
    // V127 maps to a medium jazz touch. Preserve the two-note compensation.
    return Math.max(0, Math.min(127, (int) Math.rint(s.gain * 78 / .062)));
  }

  public static long Key(Arrangement.Sound s) {
    return ((long) Math.rint(s.length * Rate) << 16) | ((long) s.pitch << 8) | (long) Velocity(s);
  }

  static void Mix(
      float[] output, short[] input, int start, int release, double step, float gain, float decay) {
    double position = 0;
    for (int f = start; f < output.length / 2; f++, position += step) {
      int a = (int) position * 2;
      if (a + 3 >= input.length) break;
      float frac = (float) (position - (a >> 1));
      if (f >= release) gain *= decay;
      float level = gain;
      if (start > 0 && f - start < 96) level *= (f - start) / 96f;
      if (input.length - a < 384) level *= (input.length - a - 2) / 382f;
      output[2 * f] += level * (input[a] + frac * (input[a + 2] - input[a]));
      output[2 * f + 1] += level * (input[a + 1] + frac * (input[a + 3] - input[a + 1]));
    }
  }

  // FreePats nylon: one mono pluck per sampled key. Missing semitones
  // use the higher neighbour, as in the source SFZ.
  float[] Pluck(Arrangement.Sound s) {
    int root = Math.max(31, Math.min(84, s.pitch));
    while (!offsets.containsKey(root)) root++;
    double step = Math.pow(2, (s.pitch - root) / 12.0);
    int release = (int) Math.rint(Math.min(1.85, s.length) * Rate);
    int frames = release + Rate / 7;
    var pcm = Sample(root, (int) (frames * step / 2) + 2);
    var output = new float[frames * 2];
    double level = Velocity(s) * .062 / 78 * 17 / 32768.0;
    double decay = Math.exp(-1.0 / (Rate * .026));
    for (int i = 0; i < frames; i++) {
      double pos = i * step;
      int j = (int) pos;
      if (j + 1 >= pcm.length) break;
      if (i >= release) level *= decay;
      double value = level * (pcm[j] + (pcm[j + 1] - pcm[j]) * (pos - j));
      output[i * 2] = output[i * 2 + 1] = (float) (value * Math.min(1, (frames - i) / 128.0));
    }
    return output;
  }

  public float[] Note(Arrangement.Sound s) {
    if (nylon) return Pluck(s);
    int pitch = Math.max(21, Math.min(108, s.pitch));
    int root = ((pitch + 1) / 3) * 3;
    double step = Math.pow(2, (pitch - root) / 12.0);
    int v = Velocity(s), layer = 1 + v / 8;
    // The strike bank ends by 3.6 seconds. Never allocate a song-length
    // cache entry or trigger a detached release after the sample has faded.
    int off = (int) Math.rint(Math.min(4, s.length) * Rate);
    int frames = off + Rate / 2;
    var samples = new float[frames * 2];
    if (v == 0) return samples;
    var strike = Sample(root * 100 + layer, (int) (frames * step) + 2);
    // Smooth differences between microphones' hot spots without flattening dynamics.
    double energy = 0;
    int window = Math.min(strike.length, Rate / 2);
    for (int i = 0; i < window; i++) energy += (double) strike[i] * strike[i];
    double rms = Math.sqrt(energy / window) / 32768;
    double target = .12 * Math.pow(v / 78.0, 1.2);
    float trim = (float) Math.min(1.7, Math.pow(target / Math.max(.0001, rms), .65));
    float decay =
        (float)
            Math.exp(
                -1 / (Rate * (pitch >= 89 ? .26 : .058 + .043 * Math.max(0, 66 - pitch) / 45)));
    Mix(samples, strike, 0, off, step, trim / 32768, decay);
    if (pitch < 89 && off * step * 2 < strike.length) {
      // On key-up damp the speaking string and add real release resonances.
      float strength = (float) (Math.sqrt(v / 78.0) * Math.exp(-.55 * s.length)) / 32768;
      Mix(samples, Sample(root * 100 + 17, Rate * 2), off, frames, step, strength * .48f, 1);
      Mix(samples, Sample(pitch * 100, Rate), off, frames, 1, strength * .022f, 1);
    }
    for (int i = 0; i < 256; i++) {
      samples[2 * i] *= i / 256f;
      samples[2 * i + 1] *= i / 256f;
    }
    for (int i = 0; i < 4410; i++) {
      int end = samples.length - 2 - 2 * i;
      samples[end] *= i / 4410f;
      samples[end + 1] *= i / 4410f;
    }
    return samples;
  }

  // Stereo linked 4:1 compressor. A 6 dB knee and a smoothed gain
  // preserve the waveform, including the decay of quieter chords.
  public static void Compress(float[] mix) {
    double attack = Math.exp(-1.0 / (Rate * .003)), release = Math.exp(-1.0 / (Rate * .105));
    double gain = 1, limit = 1, recovery = Math.exp(-1.0 / (Rate * .065));
    for (int i = 0; i < mix.length; i += 2) {
      double peak = Math.max(Math.abs(mix[i]), Math.abs(mix[i + 1]));
      double target = 1;
      if (peak > .085) {
        double over = 20 * Math.log10(peak / .12);
        double reduction = over >= 3 ? over : .083333333333 * (over + 3) * (over + 3);
        target = Math.pow(10, -.75 * reduction / 20);
      }
      gain = target + (gain - target) * (target < gain ? attack : release);
      double cap = .42 / Math.max(.42, peak * gain);
      limit = Math.min(cap, 1 - (1 - limit) * recovery);
      float scale = (float) (gain * limit);
      mix[i] *= scale;
      mix[i + 1] *= scale;
    }
  }

  // Stereo room send. Four mutually mixed delay lines with damped feedback.
  // Each line loses 60 dB in about 1.15 s, faster in the treble.
  static void PianoRoom(float[] mix, float send) {
    if (send <= 0) return;
    var a = new float[1327];
    var b = new float[1663];
    var c = new float[1999];
    var d = new float[2281];
    int ia = 0, ib = 0, ic = 0, id = 0;
    float la = 0, lb = 0, lc = 0, ld = 0, low = 0;
    for (int i = 0; i < mix.length; i += 2) {
      float left = mix[i], right = mix[i + 1];
      low += .016f * ((left + right) * .5f - low);
      float x = (left - low) * .5f, y = (right - low) * .5f;
      la += .52f * (a[ia] - la);
      lb += .52f * (b[ib] - lb);
      lc += .52f * (c[ic] - lc);
      ld += .52f * (d[id] - ld);
      float sum = la + lb, diff = la - lb, tail = lc + ld, side = lc - ld;
      a[ia] = x + .417f * (sum + tail);
      b[ib] = y + .399f * (diff + side);
      c[ic] = y + .381f * (sum - tail);
      d[id] = -x + .367f * (diff - side);
      mix[i] += send * (diff + tail);
      mix[i + 1] += send * (sum - side);
      if (++ia == a.length) ia = 0;
      if (++ib == b.length) ib = 0;
      if (++ic == c.length) ic = 0;
      if (++id == d.length) id = 0;
    }
  }

  // Locate the first substantial transient on the actual pitched, velocity-
  // layered strike. Measure before compression and reverb, in stereo frames.
  static int AttackFrame(float[] samples) {
    int limit = Math.min(samples.length, Rate / 10 * 2);
    float peak = 0;
    for (int i = 0; i < limit; i++) peak = Math.max(peak, Math.abs(samples[i]));
    for (int i = 0; i < limit; i++) if (Math.abs(samples[i]) >= peak * .10f) return i / 2;
    return 0;
  }

  byte[] render(List<Arrangement.Sound> notes, int reverb) {
    double end = 0;
    for (var n : notes) end = Math.max(end, n.start + n.length);
    var mix = new float[((int) Math.ceil(end * Rate) + (reverb > 0 ? Rate * 2 : Rate) + 2) * 2];
    var cache = new HashMap<Long, float[]>();
    for (var s : notes) {
      s.length = Math.min(4, s.length);
      long key = Key(s);
      float[] x = cache.get(key);
      if (x == null) {
        if (cache.size() >= 32) cache.clear();
        x = Note(s);
        cache.put(key, x);
      }
      int offset = ((int) Math.rint((s.start + s.touchOffset) * Rate) - AttackFrame(x)) * 2;
      // Bring the single line forward without forcing brighter strike layers.
      float gain = s.track == 0 ? Gain * 1.8f : Gain;
      for (int i = Math.max(0, -offset); i < x.length && offset + i < mix.length; i++)
        mix[offset + i] += gain * x[i];
    }

    PianoRoom(mix, reverb * .01f);
    Compress(mix);
    int size = mix.length * 2;
    var out = ByteBuffer.allocate(size + 44).order(ByteOrder.LITTLE_ENDIAN);
    for (int v :
        new int[] {
          0x46464952,
          36 + size,
          0x45564157,
          0x20746d66,
          16,
          0x20001,
          Rate,
          Rate * 4,
          0x100004,
          0x61746164,
          size
        }) out.putInt(v);
    for (float x : mix) out.putShort((short) (Math.max(-1f, Math.min(1f, x)) * 32767));
    return out.array();
  }
}
