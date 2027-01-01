package music.ninelives;

import java.util.*;

class PedalTrack {
  static class Span {
    public double down, up;

    Span(double start, double end) {
      down = start;
      up = end;
    }
  }

  public Seq<Span> spans = new Seq<Span>();
  public Seq<Span> Spans = spans;

  PedalTrack Hold(double downBeat, double upBeat) {
    if (!(downBeat < upBeat)
        || Double.isInfinite(downBeat)
        || Double.isInfinite(upBeat)
        || (spans.size() > 0 && downBeat < spans.get(spans.size() - 1).up))
      throw new IllegalArgumentException("踏板拍点须按时间排列，抬起晚于踩下，区间不可重叠");
    spans.add(new Span(downBeat, upBeat));
    return this;
  }

  double Release(double keyUp) {
    for (var s : spans) {
      if (keyUp < s.down - 1e-7) break;
      if (keyUp < s.up - 1e-7) return s.up;
      if (Math.abs(keyUp - s.up) <= 1e-7) return keyUp;
    }
    return keyUp;
  }
}
