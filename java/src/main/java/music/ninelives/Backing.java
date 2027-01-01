package music.ninelives;

import java.util.*;

class Backing {
  public static String[] BassFiles = {"swing", "ballad", "bossanova"};
  public static String[] CompFiles = {
    "swing", "ballad", "bossaPairs", "swing-HoraceSilver", "swing-RedGarland", "funk", "bossaComp"
  };
  public static String[] DrumFiles = {
    "swing", "ballad", "bossaDrums", "rock-brushes", "funk", "two-beat"
  };
  public static final int BossaDrumIndex = 2;
  public static Voice[] Instruments = {
    Voice.Piano, Voice.Rhodes, Voice.Guitar, Voice.Organ, Voice.Bell
  };
  public int comp, drums, instrument, variation;
  public PedalTrack pianoPedal, vibesPedal;
  public int voicing = Voicing.Auto;

  static Backing For(Style style) {
    if (style == Style.Bossa)
      return new Backing().withComp(2).withDrums(BossaDrumIndex).withInstrument(2);
    if (style == Style.Cool) return new Backing().withComp(1).withDrums(1).withInstrument(1);
    return new Backing();
  }

  Backing withComp(int v) {
    this.comp = v;
    return this;
  }

  Backing withDrums(int v) {
    this.drums = v;
    return this;
  }

  Backing withInstrument(int v) {
    this.instrument = v;
    return this;
  }

  Backing withVoicing(int v) {
    this.voicing = v;
    return this;
  }

  Backing withPianoPedal(PedalTrack v) {
    this.pianoPedal = v;
    return this;
  }

  Backing withVibesPedal(PedalTrack v) {
    this.vibesPedal = v;
    return this;
  }

  Backing withVariation(int v) {
    this.variation = v;
    return this;
  }
}
