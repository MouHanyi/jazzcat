package music.ninelives;

import java.util.*;

class Chart {
  static class Note {
    public double time, lengthBeats;
    public int lane, pitch;
    public boolean gold, done;

    Note withTime(double v) {
      this.time = v;
      return this;
    }

    Note withPitch(int v) {
      this.pitch = v;
      return this;
    }

    Note withLane(int v) {
      this.lane = v;
      return this;
    }

    Note withGold(boolean v) {
      this.gold = v;
      return this;
    }

    Note withLengthBeats(double v) {
      this.lengthBeats = v;
      return this;
    }
  }

  public Seq<Note> notes = new Seq<Note>();
  public double beat;
  public double duration;
  public boolean writtenEnd;
  public int firstBeat = 8;
  public String[] bars;

  Chart(String text, int bpm) {
    String[] lines = text.trim().split("\n");
    String[] header = lines[0].trim().split(" ");
    beat = 60.0 / (bpm > 0 ? bpm : Integer.parseInt(header[0]));
    duration = beat * Integer.parseInt(header[1]);
    boolean hasForm = header.length > 2;
    writtenEnd = Arr.indexOf(header, "written-end") >= 0;
    if (hasForm) firstBeat = Integer.parseInt(header[2]);
    bars =
        (hasForm
                ? lines[1].trim()
                : "Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 Gm7 Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 Gm7"
                    + " Am7b5 D7 Gm7 Gm7 Cm7 F7 Bbmaj7 Bbmaj7 Am7b5 D7 Gm7/C7 Fm7/Bb7 Eb7"
                    + " Am7b5/D7 Gm7 Gm7")
            .split(" ");
    if (Integer.parseInt(header[1]) != firstBeat + 4 * bars.length + 1)
      throw new IllegalArgumentException("Chart length");
    for (int i = hasForm ? 2 : 1; i < lines.length; i++) {
      var p = lines[i].split(" ");
      notes.add(
          new Note()
              .withTime(Double.parseDouble(p[0]) * beat)
              .withLane(Integer.parseInt(p[1]))
              .withGold(Objects.equals(p[2], "1"))
              .withPitch(Integer.parseInt(p[3]))
              .withLengthBeats(Double.parseDouble(p[4])));
    }
  }

  Chart(double secondsPerBeat, int beats, Chart previous) {
    beat = secondsPerBeat;
    duration = beat * beats;
  }
}
