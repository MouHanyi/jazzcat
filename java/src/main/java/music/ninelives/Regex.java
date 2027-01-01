package music.ninelives;

class Regex {
  java.util.regex.Pattern pattern;

  Regex(String re) {
    pattern = java.util.regex.Pattern.compile(re);
  }

  boolean IsMatch(String value) {
    return pattern.matcher(value).find();
  }

  static boolean IsMatch(String value, String re) {
    return new Regex(re).IsMatch(value);
  }

  static java.util.regex.Matcher Match(String value, String re) {
    return new Regex(re).pattern.matcher(value);
  }
}
